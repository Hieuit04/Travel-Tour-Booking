const Order = require('../models/order.model');
const Tour = require('../models/tour.model');
const variableConfig = require('../configs/variable.config');

const seats = (item) => [
  ["stockAdult", item.quantityAdult],
  ["stockChildren", item.quantityChildren],
].filter(([, quantity]) => quantity > 0);

const releaseStock = (items) => Promise.all(items.map(item => Tour.updateOne(
  { _id: item.tourId },
  { $inc: Object.fromEntries(seats(item)) }
)));

// Trừ chỗ có điều kiện để hai đơn đồng thời không vượt tồn kho; trả về item không đủ chỗ
const reserveStock = async (items) => {
  const done = [];
  for (const item of items) {
    const list = seats(item);
    const result = await Tour.updateOne({
      _id: item.tourId,
      status: "active",
      deleted: false,
      ...Object.fromEntries(list.map(([field, quantity]) => [field, { $gte: quantity }])),
    }, {
      $inc: Object.fromEntries(list.map(([field, quantity]) => [field, -quantity])),
    });
    if (!result.modifiedCount) {
      await releaseStock(done);
      return item;
    }
    done.push(item);
  }
  return null;
};

// stockReserved: đơn cũ chưa từng trừ chỗ thì không trả lại; cờ cũng chặn trả chỗ hai lần
const releaseOrderStock = async (order) => {
  const result = await Order.updateOne({ _id: order._id, stockReserved: true }, { stockReserved: false });
  if (result.modifiedCount) await releaseStock(order.items);
};

// Trả về false nếu đơn đã hủy: đơn hủy là trạng thái cuối, không được đổi lại
const syncOrderStock = async (order, status) => {
  if (!status || status === order.status) return true;
  if (order.status === "cancel" || order.status === "done") return false;
  if (status === "cancel") {
    if (order.status === "paid") return false;
    await releaseOrderStock(order);
  }
  return true;
};

const ONLINE_PAYMENT_VALUES = new Set(["zalopay", "vnpay"]);
const onlinePaymentMethods = new Set(
  (variableConfig.paymentMethodList || [])
    .map((m) => m.value)
    .filter((v) => ONLINE_PAYMENT_VALUES.has(v))
);

const isOnlinePayment = (paymentMethod) => {
  return onlinePaymentMethods.has(paymentMethod);
};

const isBlockedOnlineConfirm = (order, nextStatus, nextPaymentMethod) => {
  const method = nextPaymentMethod ?? order.paymentMethod;
  return (
    order.status === "initial" &&
    nextStatus === "confirmed" &&
    onlinePaymentMethods.has(method)
  );
};


const isCount = (value) => Number.isInteger(value) && value >= 0;
const validQuantities = (item) => Number.isInteger(item.quantityAdult) && item.quantityAdult >= 1
  && isCount(item.quantityChildren);

const itemAmount = (item, tour) => (tour.newPriceAdult * item.quantityAdult)
  + (tour.newPriceChildren * item.quantityChildren);

module.exports = {
  reserveStock,
  releaseStock,
  releaseOrderStock,
  syncOrderStock,
  validQuantities,
  itemAmount,
  isOnlinePayment,
  isBlockedOnlineConfirm,
};
