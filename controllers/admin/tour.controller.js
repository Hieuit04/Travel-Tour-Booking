const mongoose = require('mongoose');
const Category = require('../../models/category.model');
const City = require('../../models/city.model');
const Tour = require('../../models/tour.model');
const AccountAdmin = require('../../models/accounts-admin.model');
const CompetitorPrice = require('../../models/competitor-price.model');
const priceSuggest = require('../../helpers/priceSuggest.helper');
const moment = require('moment');
const buildCategoryTree = require('../../helpers/categoryTree.helper');
const categoryFilter = require('../../helpers/categoryFilter.helper');
const slugify = require('slugify')
const {checkPermission} = require('../../helpers/permission.helper');
const { sendToQueue } = require('../../configs/queue.config');


module.exports.list = async (req, res) => {
  const find = {
    deleted: false,
  }
  // Lọc theo trạng thái
  if (req.query.status) {
    find.status = req.query.status;
  }
  // End Lọc theo trạng thái
  // Lọc theo người tạo
  if (req.query.createdBy) {
    find.createdBy = req.query.createdBy;
  }
  // End Lọc theo người tạo
  // Lọc theo ngày tạo
  if (req.query.startDate) {
    find.createdAt = {
      $gte: new Date(req.query.startDate),
    }
  }
  if (req.query.endDate) {
    const endDate = new Date(req.query.endDate); // Ngày kết thúc
    find.createdAt = {
      ...find.createdAt,
      $lte: new Date(endDate.setUTCHours(23, 59, 59, 999)),
    }
  }
  // End Lọc theo ngày tạo
  // Lọc theo danh mục
  const categoryList = await Category.find({
    deleted: false,
  });
  if (req.query.category) {
    find.category = {
      $in: categoryFilter (categoryList, req.query.category)
    };
  }
  // End Lọc theo danh mục
  // Lọc theo mức giá người lớn
  if (req.query.price) {
    const [minStr, maxStr] = req.query.price.split("-");
    const minPrice = parseInt(minStr);

    if (maxStr === "max") {
      // Trường hợp 'Trên 10tr': newPriceAdult >= minPrice
      find.newPriceAdult = {
        $gte: minPrice,
      };
    } else {
      // Trường hợp khoảng giá: minPrice <= newPriceAdult <= maxPrice
      const maxPrice = parseInt(maxStr);
      find.newPriceAdult = {
        $gte: minPrice,
        $lte: maxPrice,
      };
    }
  }
  // End Lọc theo mức giá người lớn

  // Tìm kiếm
  if (req.query.keyword) {
    const slug = slugify(req.query.keyword, {
      lower: true,
    });
    const regex = new RegExp(slug, "i");
    find.slug = regex;
  }
  // End Tìm kiếm
  // Phân trang 
  const limit = 5;
  let page = 1;
  if (req.query.page && parseInt(req.query.page) > 0) {
    page = parseInt(req.query.page);
  }
  const skip = (page - 1) * limit
  const totalRecord = await Tour.countDocuments(find);
  const totalPages = Math.ceil(totalRecord / limit);
  const pagination = {
    totalPages: totalPages,
    totalRecord: totalRecord,
    skip: skip,
  }
  // End Phân trang 
  const tourList = await Tour
    .find(find)
    .skip(skip)
    .limit(limit)
    .sort({
      position: "asc"
    });

  for (const item of tourList) {
    if (item.createdBy) {
      const createdBy = await AccountAdmin.findById(item.createdBy);
      item.createdByName = createdBy.fullName;
      item.createdAtFormat = moment(item.createdAt).format('HH:mm - DD/MM/YYYY');
    }
    if (item.updatedBy) {
      const updatedBy = await AccountAdmin.findById(item.updatedBy);
      item.updatedByName = updatedBy.fullName;
      item.updatedAtFormat = moment(item.updatedAt).format('HH:mm - DD/MM/YYYY');
    }
  }
  const accountList = await AccountAdmin.find({});
  const categoryTree = buildCategoryTree(categoryList, "");
  res.render('admin/pages/tour-list', {
    pageTitle: 'Danh sách tour',
    tourList: tourList,
    accountList: accountList,
    categoryList: categoryList,
    categoryTree: categoryTree,
    pagination: pagination,
  });
};

module.exports.create = async (req, res) => {
  const categoryList = await Category.find({
    deleted: false,
  });
  const categoryTree = buildCategoryTree(categoryList, "");
  const cityList = await City.find({})
  res.render('admin/pages/tour-create', {
    pageTitle: 'Tạo mới tour',
    categoryTree: categoryTree,
    cityList: cityList,
  });
};

module.exports.trash = async (req, res) => {
  const find = {
    deleted: true,
  }
  // Tìm kiếm
  if (req.query.keyword) {
    const slug = slugify(req.query.keyword, {
      lower: true,
    });
    const regex = new RegExp(slug, "i");
    find.slug = regex;  
  }
  // End Tìm kiếm
  // Phân trang 
  const limit = 10;
  let page = 1;
  if (req.query.page && parseInt(req.query.page) > 0) {
    page = parseInt(req.query.page);
  }
  const skip = (page - 1) * limit
  const totalRecord = await Tour.countDocuments(find);
  const totalPages = Math.ceil(totalRecord / limit);
  const pagination = {
    totalPages: totalPages,
    totalRecord: totalRecord,
    skip: skip,
  }
  // End Phân trang
  const tourList = await Tour
    .find(find)
    .skip(skip)
    .limit(limit)
    .sort({
      deletedAt: "desc"
    });
  for (const item of tourList) {
    if (item.createdBy) {
      const createdBy = await AccountAdmin.findById(item.createdBy);
      item.createdByName = createdBy.fullName;
      item.createdAtFormat = moment(item.createdAt).format('HH:mm - DD/MM/YYYY');
    }
    if (item.updatedBy) {
      const deletedBy = await AccountAdmin.findById(item.deletedBy);
      item.deletedByName = deletedBy.fullName;
      item.deletedAtFormat = moment(item.deletedAt).format('HH:mm - DD/MM/YYYY');
    }
  }

  res.render('admin/pages/tour-trash', {
    pageTitle: 'Thùng rác tour',
    tourList: tourList,
    pagination: pagination,
  });
};

module.exports.createPost = async (req, res) => {
  try {
    const nextPosition = await getNextTourPosition();
    if (req.body.position) {
      const parsedPosition = parseInt(req.body.position);
      if (Number.isInteger(parsedPosition) && parsedPosition >= 1) {
        if (parsedPosition > nextPosition) {
          res.json({
            code: "error",
            message: `Vị trí tối đa cho phép là ${nextPosition}!`,
          });
          return;
        }
        req.body.position = parsedPosition;
      } else {
        req.body.position = 1;
      }
    } else {
      req.body.position = 1;
    }

    const existPosition = await Tour.exists({
      deleted: false,
      position: req.body.position,
    });
    if (existPosition) {
      await Tour.updateMany(
        {
          deleted: false,
          position: { $gte: req.body.position },
        },
        {
          $inc: { position: 1 },
        }
      );
    }
    // 1. Lấy id ảnh đã được Multer ghi thẳng vào GridFS
    const avatarPath = (req.files && req.files.avatar && req.files.avatar.length > 0) 
      ? req.files.avatar[0].id 
      : null;

    const imagePaths = (req.files && req.files.images && req.files.images.length > 0) 
      ? req.files.images.map(file => file.id) 
      : [];

    // 2. Tạm thời để trống ảnh trên DB; nếu có ảnh cần upload thì đặt status = 'processing'
    const desiredStatus = req.body.status === "inactive" ? "inactive" : "active";
    req.body.avatar = "";
    req.body.images = [];
    if (avatarPath || imagePaths.length > 0) {
      req.body.status = "processing";
    }
    req.body.createdBy = res.locals.account.id;
    req.body.priceAdult = req.body.priceAdult ? parseInt(req.body.priceAdult) : 0;
    req.body.priceChildren = req.body.priceChildren ? parseInt(req.body.priceChildren) : 0;
    req.body.newPriceAdult = req.body.newPriceAdult ? parseInt(req.body.newPriceAdult) : 0;
    req.body.newPriceChildren = req.body.newPriceChildren ? parseInt(req.body.newPriceChildren) : 0;
    req.body.stockAdult = req.body.stockAdult ? parseInt(req.body.stockAdult) : 0;
    req.body.stockChildren = req.body.stockChildren ? parseInt(req.body.stockChildren) : 0;
    req.body.location = req.body.location ? JSON.parse(req.body.location) : [];
    req.body.departureDate = req.body.departureDate ? new Date(req.body.departureDate) : null;
    req.body.schedule = req.body.schedule ? JSON.parse(req.body.schedule) : [];

    const newRecord = new Tour(req.body);
    await newRecord.save();

    // 3. Nếu có ảnh, thêm job vào hàng đợi để media_worker xử lý upload ngầm
    if (avatarPath || imagePaths.length > 0) {
      const mediaFiles = [];
      if (avatarPath) {
        mediaFiles.push({
          field: "avatar",
          fileId: avatarPath,
          folder: "tours/avatar",
          isArray: false,
        });
      }
      if (imagePaths && imagePaths.length > 0) {
        mediaFiles.push({
          field: "images",
          fileIds: imagePaths,
          folder: "tours/gallery",
          isArray: true,
        });
      }

      await sendToQueue("media_upload_queue", {
        model: "Tour",
        id: newRecord.id,
        files: mediaFiles,
        statusSuccess: desiredStatus,
        statusFail: "upload_failed",
      });
    }

    res.json({
      code: "success",
      message: (avatarPath || imagePaths.length > 0)
        ? "Tour đã được tạo thành công! Hình ảnh đang được tải lên máy chủ ngầm."
        : "Tour đã được tạo thành công!",
    })
  } catch (error) {
    console.log("===> LỖI CREATE POST:", error);
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

module.exports.edit = async (req, res) => {
  try {
    const id = req.params.id;
    const tourDetail = await Tour.findOne({ _id: id, deleted: false });
    if (!tourDetail) {
      res.redirect(`/${pathAdmin}/tour/list`);
      return;
    }
    const categoryList = await Category.find({
      deleted: false,
    });
    tourDetail.departureDateFormat = moment(tourDetail.departureDate).format('YYYY-MM-DD');

    const categoryTree = buildCategoryTree(categoryList, "");
    const cityList = await City.find({});
    res.render('admin/pages/tour-edit', {
      pageTitle: 'Sửa thông tin tour',
      categoryTree: categoryTree,
      tourDetail: tourDetail,
      cityList: cityList,
    });
  } catch (error) {
    console.log(error)
    res.redirect(`/${pathAdmin}/tour/list`);
  }
}

module.exports.editPatch = async (req, res) => {
  try {
    const id = req.params.id;
    const tourDetail = await Tour.findOne({ _id: id, deleted: false });
    if (!tourDetail) {
      res.json({
        code: "error",
        message: "Tour không tồn tại!"
      })
      return;
    }
    const oldPos = tourDetail.position;
    const recordPositionMax = await Tour
      .findOne({
        _id: { $ne: id },
        deleted: false,
      })
      .sort({
        position: "desc"
      });
    const maxOtherPos = (recordPositionMax && typeof recordPositionMax.position === "number")
      ? recordPositionMax.position
      : 0;
    const maxAllowedPos = typeof oldPos === "number"
      ? Math.max(oldPos, maxOtherPos)
      : maxOtherPos + 1;

    const fallbackPos = typeof oldPos === "number" ? oldPos : 1;
    if (req.body.position) {
      const parsedPosition = parseInt(req.body.position);
      if (Number.isInteger(parsedPosition) && parsedPosition >= 1) {
        if (parsedPosition > maxAllowedPos) {
          res.json({
            code: "error",
            message: `Vị trí tối đa cho phép là ${maxAllowedPos}!`,
          });
          return;
        }
        req.body.position = parsedPosition;
      } else {
        req.body.position = fallbackPos;
      }
    }
    else {
      req.body.position = fallbackPos;
    }

    const newPos = req.body.position;
    const existPosition = await Tour.exists({
      _id: { $ne: id },
      deleted: false,
      position: newPos,
    });

    if (existPosition) {
      if (typeof oldPos === "number" && newPos < oldPos) {
        await Tour.updateMany(
          {
            _id: { $ne: id },
            deleted: false,
            position: { $gte: newPos, $lt: oldPos },
          },
          {
            $inc: { position: 1 },
          }
        );
      } else if (typeof oldPos === "number" && newPos > oldPos) {
        await Tour.updateMany(
          {
            _id: { $ne: id },
            deleted: false,
            position: { $gt: oldPos, $lte: newPos },
          },
          {
            $inc: { position: -1 },
          }
        );
      } else {
        await Tour.updateMany(
          {
            _id: { $ne: id },
            deleted: false,
            position: { $gte: newPos },
          },
          {
            $inc: { position: 1 },
          }
        );
      }
    }
    // 1. Lấy id ảnh đã được Multer ghi thẳng vào GridFS
    const avatarPath = (req.files && req.files.avatar && req.files.avatar.length > 0) 
      ? req.files.avatar[0].id 
      : null;

    const imagePaths = (req.files && req.files.images && req.files.images.length > 0) 
      ? req.files.images.map(file => file.id) 
      : [];

    const shouldRemoveAvatar = !avatarPath && req.body.removeAvatar === "true";
    const shouldRemoveImages = imagePaths.length === 0 && req.body.removeImages === "true";
    delete req.body.removeAvatar;
    delete req.body.removeImages;

    // Nếu không upload avatar mới thì giữ nguyên avatar cũ (trừ khi người dùng xóa ảnh)
    delete req.body.avatar;
    if (shouldRemoveAvatar) {
      req.body.avatar = "";
    }

    // Nếu không upload images mới thì giữ nguyên images cũ (trừ khi người dùng xóa hết ảnh)
    delete req.body.images;
    if (shouldRemoveImages) {
      req.body.images = [];
    }
    delete req.body.createdBy;
    req.body.priceAdult = req.body.priceAdult ? parseInt(req.body.priceAdult) : 0;
    req.body.priceChildren = req.body.priceChildren ? parseInt(req.body.priceChildren) : 0;
    req.body.newPriceAdult = req.body.newPriceAdult ? parseInt(req.body.newPriceAdult) : 0;
    req.body.newPriceChildren = req.body.newPriceChildren ? parseInt(req.body.newPriceChildren) : 0;
    req.body.stockAdult = req.body.stockAdult ? parseInt(req.body.stockAdult) : 0;
    req.body.stockChildren = req.body.stockChildren ? parseInt(req.body.stockChildren) : 0;
    req.body.location = req.body.location ? JSON.parse(req.body.location) : [];
    req.body.departureDate = req.body.departureDate ? new Date(req.body.departureDate) : null;
    req.body.schedule = req.body.schedule ? JSON.parse(req.body.schedule) : [];
    req.body.updatedBy = res.locals.account.id;

    await Tour.findByIdAndUpdate(id, req.body);

    // Thêm job vào hàng đợi nếu có ảnh mới
    if (avatarPath || imagePaths.length > 0) {
      const mediaFiles = [];
      if (avatarPath) {
        mediaFiles.push({
          field: "avatar",
          fileId: avatarPath,
          folder: "tours/avatar",
          isArray: false,
        });
      }
      if (imagePaths && imagePaths.length > 0) {
        mediaFiles.push({
          field: "images",
          fileIds: imagePaths,
          folder: "tours/gallery",
          isArray: true,
        });
      }

      await sendToQueue("media_upload_queue", {
        model: "Tour",
        id: id,
        files: mediaFiles,
      });
    }

    res.json({
      code: "success",
      message: (avatarPath || imagePaths.length > 0)
        ? "Tour đã được cập nhật thành công! Hình ảnh đang được tải lên máy chủ ngầm."
        : "Tour đã được cập nhật thành công",
    })
  } catch (error) {
    console.log(error)
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    });
  }
}

async function shiftPositionsAfterRemove(tourDetail) {
  if (!tourDetail.deleted && typeof tourDetail.position === "number") {
    await Tour.updateMany(
      {
        deleted: false,
        position: { $gt: tourDetail.position },
      },
      {
        $inc: { position: -1 },
      }
    );
  }
}

async function reindexTourPositions() {
  const tours = await Tour
    .find({ deleted: false })
    .sort({ position: "asc", createdAt: "asc" })
    .select("_id position");

  const bulkOps = [];
  tours.forEach((tour, index) => {
    const expectedPosition = index + 1;
    if (tour.position !== expectedPosition) {
      bulkOps.push({
        updateOne: {
          filter: { _id: tour._id },
          update: { $set: { position: expectedPosition } },
        },
      });
    }
  });

  if (bulkOps.length > 0) {
    await Tour.bulkWrite(bulkOps);
  }
}

async function getNextTourPosition() {
  const recordPositionMax = await Tour
    .findOne({ deleted: false })
    .sort({ position: "desc" });
  return (recordPositionMax && typeof recordPositionMax.position === "number")
    ? recordPositionMax.position + 1
    : 1;
}

module.exports.deletePatch = async (req, res) => {
  try {
    const id = req.params.id;
    const tourDetail = await Tour.findById(id);
    if (!tourDetail) {
      res.json({
        code: "error",
        message: "Tour không tồn tại!",
      })
      return;
    }

    await Tour.updateOne({
      _id: id
    }, {
      deleted: true,
      deletedBy: res.locals.account.id,
      deletedAt: new Date()
    })
    await shiftPositionsAfterRemove(tourDetail);
    res.json({
      code: "success",
      message: "Đã xoá tour!",
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

module.exports.deleteDestroyPatch = async (req, res) => {
  try {
    const id = req.params.id;
    const tourDetail = await Tour.findById(id);
    if (!tourDetail) {
      res.json({
        code: "error",
        message: "Tour không tồn tại!",
      })
      return;
    }

    await Tour.deleteOne({
      _id: id
    })
    await shiftPositionsAfterRemove(tourDetail);
    res.json({
      code: "success",
      message: "Đã xoá tour!",
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}


module.exports.changeMultiPatch = async (req, res) => {
  try {
    const adminId = res.locals.account.id;
    const { listId, option } = req.body;
    switch (option) {
      case "active":
      case "inactive":
        if(!checkPermission(res,"tour-edit")) return;
        await Tour.updateMany({
          _id: {
            $in: listId
          }
        }, {
          status: option,
          updatedBy: adminId,
        })
        res.json({
          code: 'success',
          message: 'Cập nhật tour thành công!'
        })
        break;
      case "delete":
        if(!checkPermission(res,"tour-delete")) return;
        await Tour.updateMany({
          _id: {
            $in: listId
          }
        }, {
          deleted: true,
          deletedBy: adminId,
          deletedAt: Date.now(),
        })
        await reindexTourPositions();
        res.json({
          code: 'success',
          message: 'Xoá tour thành công!'
        })
        break;
      case "restore":
        if(!checkPermission(res,"tour-trash-restore")) return;
        const toursToRestore = await Tour
          .find({
            _id: { $in: listId },
            deleted: true,
          })
          .sort({ position: "asc", createdAt: "asc" })
          .select("_id");

        if (toursToRestore.length > 0) {
          let nextPosition = await getNextTourPosition();
          const restoreOps = toursToRestore.map((tour) => ({
            updateOne: {
              filter: { _id: tour._id },
              update: {
                $set: {
                  deleted: false,
                  position: nextPosition++,
                },
              },
            },
          }));
          await Tour.bulkWrite(restoreOps);
        }
        res.json({
          code: 'success',
          message: 'Khôi phục tour thành công!'
        })
        break;
      case "delete-destroy":
        if(!checkPermission(res,"tour-trash-delete")) return;
        const hasActiveTour = await Tour.exists({
          _id: { $in: listId },
          deleted: false,
        });
        await Tour.deleteMany({
          _id: {
            $in: listId
          }
        });
        if (hasActiveTour) {
          await reindexTourPositions();
        }
        res.json({
          code: 'success',
          message: 'Xoá tour thành công!'
        })
        break;
      default:
        res.json({
          code: 'error',
          message: 'Hành động không hợp lệ!'
        })
        break;
    }

  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

module.exports.restorePatch = async (req, res) => {
  try {
    const id = req.params.id;
    const tourDetail = await Tour.findById(id);
    if (!tourDetail) {
      res.json({
        code: "error",
        message: "Tour không tồn tại!",
      })
      return;
    }

    if (tourDetail.deleted) {
      const nextPosition = await getNextTourPosition();
      await Tour.updateOne({
        _id: id
      }, {
        deleted: false,
        position: nextPosition,
      })
    }
    res.json({
      code: "success",
      message: "Đã khôi phục tour!",
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

// Gợi ý giá từ giá tour đối thủ: ?locations=id1,id2&time=3 ngày 2 đêm
module.exports.priceSuggest = async (req, res) => {
  try {
    if (!res.locals.pers.includes("tour-create") && !res.locals.pers.includes("tour-edit")) {
      res.json({ code: "error", message: "Không có quyền truy cập!" });
      return;
    }
    const ids = String(req.query.locations || "").split(",").filter(id => mongoose.isValidObjectId(id));
    const cities = await City.find({ _id: { $in: ids } });
    const since = moment().subtract(30, "days").toDate();  // bỏ giá cũ hơn 30 ngày
    const rows = cities.length
      ? await CompetitorPrice.find({ scraped_at: { $gte: since }, price_adult: { $gt: 0 } }).lean()
      : [];
    res.json({ code: "success", ...priceSuggest(rows, cities.map(c => c.name), String(req.query.time || "")) });
  } catch (error) {
    console.log(error);
    res.json({ code: "error", message: "Không lấy được gợi ý giá!" });
  }
}
