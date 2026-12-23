const Order = require('../models/order.model');
const { releaseOrderStock } = require('./order.helper');

const PAYMENT_TIMEOUT = 15 * 60 * 1000; // 15 phút

// Hủy đơn thanh toán online quá 15 phút chưa trả tiền và trả lại chỗ
const cancelUnpaidOrders = async () => {
  try {
    const orders = await Order.find({
      status: "initial",
      paymentMethod: { $in: ["zalopay", "vnpay"] },
      createdAt: { $lt: new Date(Date.now() - PAYMENT_TIMEOUT) },
      deleted: false,
    });

    for (const order of orders) {
      // kiểm tra lại status khi cập nhật: khách có thể vừa thanh toán xong
      const cancelled = await Order.updateOne({ _id: order.id, status: "initial" }, { status: "cancel" });
      if (cancelled.modifiedCount) await releaseOrderStock(order);
    }
  } catch (error) {
    console.log(error);
  }
};

module.exports = { cancelUnpaidOrders };
