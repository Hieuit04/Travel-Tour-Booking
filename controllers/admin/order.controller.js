const Order = require('../../models/order.model');
const AccountAdmin = require('../../models/accounts-admin.model');
const moment = require('moment');
const variableConfig = require('../../configs/variable.config');
const { checkPermission } = require('../../helpers/permission.helper');
const { syncOrderStock, isBlockedOnlineConfirm } = require('../../helpers/order.helper');




module.exports.list = async (req, res) => {
  const find = {
    deleted: false,
  };

  // Lọc theo trạng thái đơn hàng
  if (req.query.status) {
    find.status = req.query.status;
  }

  // Lọc theo phương thức thanh toán
  if (req.query.paymentMethod) {
    find.paymentMethod = req.query.paymentMethod;
  }

  // Lọc theo ngày tạo
  if (req.query.startDate) {
    find.createdAt = {
      $gte: new Date(req.query.startDate),
    };
  }
  if (req.query.endDate) {
    const endDate = new Date(req.query.endDate);
    find.createdAt = {
      ...find.createdAt,
      $lte: new Date(endDate.setUTCHours(23, 59, 59, 999)),
    };
  }

  // Tìm kiếm theo mã đơn hàng hoặc SĐT
  if (req.query.keyword) {
    const regex = new RegExp(req.query.keyword, "i");
    find.$or = [
      { code: regex },
      { fullName: regex }
    ];
  }

  // Phân trang
  const limit = 10;
  let page = 1;
  if (req.query.page && parseInt(req.query.page) > 0) {
    page = parseInt(req.query.page);
  }
  const skip = (page - 1) * limit;
  const totalRecord = await Order.countDocuments(find);
  const totalPages = Math.ceil(totalRecord / limit);
  const pagination = {
    totalPages: totalPages,
    totalRecord: totalRecord,
    skip: skip,
  };

  const orderList = await Order
    .find(find)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: "desc" });

  res.render('admin/pages/order-list', {
    pageTitle: 'Danh sách đơn hàng',
    orderList: orderList,
    pagination: pagination,
    moment: moment,
    orderStatusList: variableConfig.orderStatusList,
    paymentMethodList: variableConfig.paymentMethodList,
  });
};

module.exports.edit = async (req, res) => {
  try {
    const id = req.params.id;
    const orderDetail = await Order.findOne({ _id: id, deleted: false });
    if (!orderDetail) {
      res.redirect(`/${variableConfig.pathAdmin}/order/list`);
      return;
    }

    res.render('admin/pages/order-edit', {
      pageTitle: `Đơn hàng: ${orderDetail.code}`,
      orderDetail: orderDetail,
      moment: moment,
      orderStatusList: variableConfig.orderStatusList,
      paymentMethodList: variableConfig.paymentMethodList,
    });
  } catch (error) {
    console.log(error);
    res.redirect(`/${variableConfig.pathAdmin}/order/list`);
  }
};

const allowedNextMap = {
  initial: ["initial", "confirmed", "paid", "cancel"],
  confirmed: ["confirmed", "paid", "cancel"],
  paid: ["paid", "done"],
  done: ["done"],
  cancel: ["cancel"],
};

module.exports.editPatch = async (req, res) => {
  try {
    const id = req.params.id;
    let adminId = "";
    if (res.locals.account) {
      adminId = res.locals.account.id;
    }

    const order = await Order.findOne({ _id: id, deleted: false });
    if (!order) {
      return res.json({
        code: "error",
        message: "Đơn hàng không tồn tại",
      });
    }
    if (order.status === "cancel") {
      return res.json({
        code: "error",
        message: "Đơn hàng đã hủy, không thể chỉnh sửa",
      });
    }
    if (order.status === "done") {
      return res.json({
        code: "error",
        message: "Đơn hàng đã hoàn thành, không thể chỉnh sửa",
      });
    }
    if (req.body.paymentMethod && !variableConfig.paymentMethodList.some(item => item.value === req.body.paymentMethod)) {
      return res.json({
        code: "error",
        message: "Phương thức thanh toán không hợp lệ!",
      });
    }
    if (order.status !== "initial" && req.body.paymentMethod && req.body.paymentMethod !== order.paymentMethod) {
      return res.json({
        code: "error",
        message: "Chỉ có thể thay đổi phương thức thanh toán khi đơn ở trạng thái Khởi tạo!",
      });
    }
    const allowedNext = allowedNextMap[order.status] || [];
    if (isBlockedOnlineConfirm(order, req.body.status, req.body.paymentMethod)) {
      return res.json({
        code: "error",
        message: "Đơn thanh toán online chưa thanh toán, không thể chuyển sang Xác nhận!",
      });
    }
    if (req.body.status && !allowedNext.includes(req.body.status)) {
      return res.json({
        code: "error",
        message: order.status === "paid"
          ? "Đơn đã thanh toán chỉ có thể chuyển sang Hoàn thành!"
          : "Không thể chuyển trạng thái đơn hàng theo hướng này!",
      });
    }
    await syncOrderStock(order, req.body.status);

    const updateData = { updatedBy: adminId };
    if (req.body.paymentMethod !== undefined) updateData.paymentMethod = req.body.paymentMethod;
    if (req.body.status !== undefined) updateData.status = req.body.status;

    await Order.findByIdAndUpdate(id, updateData);
    if (req.body.status === "paid") {
      await Order.updateOne({ _id: id, paidAt: null }, { paidAt: new Date() });
    }

    res.json({
      code: "success",
      message: "Cập nhật đơn hàng thành công",
    });
  } catch (error) {
    console.log(error);
    res.json({
      code: "error",
      message: "Cập nhật thất bại",
    });
  }
};

module.exports.deletePatch = async (req, res) => {
  try {
    if (!checkPermission(res, "order-delete")) return;
    const id = req.params.id;
    let adminId = "";
    if (res.locals.account) {
      adminId = res.locals.account.id;
    }

    const order = await Order.findOne({ _id: id, deleted: false });
    if (!order) {
      return res.json({
        code: "error",
        message: "Đơn hàng không tồn tại",
      });
    }
    if (order.status !== "cancel") {
      return res.json({
        code: "error",
        message: "Chỉ có thể xóa đơn hàng đã hủy!",
      });
    }

    await Order.updateOne(
      { _id: id, deleted: false },
      {
        deleted: true,
        deletedBy: adminId,
        deletedAt: new Date(),
      }
    );

    res.json({
      code: "success",
      message: "Đã xóa đơn hàng",
    });
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ",
    });
  }
};

module.exports.changeMultiPatch = async (req, res) => {
  try {
    let adminId = "";
    if (res.locals.account) {
      adminId = res.locals.account.id;
    }
    const { listId, option } = req.body;

    const isValidStatus = variableConfig.orderStatusList.some(item => item.value === option);

    if (isValidStatus) {
      if (!checkPermission(res, "order-edit")) return;
      const updatedIds = [];
      const orders = await Order.find({ _id: { $in: listId }, deleted: false });
      for (const order of orders) {
        const allowedNext = allowedNextMap[order.status] || [];
        if (!allowedNext.includes(option)) continue;
        if (isBlockedOnlineConfirm(order, option)) continue;
        if (await syncOrderStock(order, option)) updatedIds.push(order.id);
      }
      if (updatedIds.length === 0) {
        return res.json({
          code: "error",
          message: "Không thể cập nhật đơn hàng nào do trạng thái không hợp lệ!",
        });
      }
      await Order.updateMany(
        { _id: { $in: updatedIds } },
        {
          status: option,
          updatedBy: adminId,
        }
      );
      if (option === "paid") {
        await Order.updateMany({ _id: { $in: updatedIds }, paidAt: null }, { paidAt: new Date() });
      }
      if (updatedIds.length < orders.length) {
        return res.json({
          code: "error",
          message: `Đã cập nhật ${updatedIds.length}/${orders.length} đơn, các đơn còn lại không hợp lệ để chuyển sang trạng thái này!`,
        });
      }
      res.json({
        code: "success",
        message: "Cập nhật trạng thái thành công",
      });
    } else if (option === "delete") {
      if (!checkPermission(res, "order-delete")) return;
      const orders = await Order.find({
        _id: { $in: listId },
        deleted: false,
        status: "cancel",
      });
      const deletableIds = orders.map(order => order.id);

      if (deletableIds.length === 0) {
        return res.json({
          code: "error",
          message: "Chỉ có thể xóa các đơn hàng đã hủy!",
        });
      }

      await Order.updateMany(
        { _id: { $in: deletableIds }, deleted: false },
        {
          deleted: true,
          deletedBy: adminId,
          deletedAt: new Date(),
        }
      );

      if (deletableIds.length < listId.length) {
        return res.json({
          code: "error",
          message: `Đã xóa ${deletableIds.length}/${listId.length} đơn, các đơn còn lại chưa hủy nên không thể xóa!`,
        });
      }

      res.json({
        code: "success",
        message: "Đã xóa các đơn hàng đã chọn",
      });
    } else {
      res.json({
        code: "error",
        message: "Hành động không hợp lệ",
      });
    }
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ",
    });
  }
};
