const moment = require("moment")

module.exports.formatTourItem = (item) => {
  item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");
  item.discount = item.priceAdult > 0 ? Math.ceil((item.priceAdult - item.newPriceAdult) / item.priceAdult * 100) : 0;
}

// ?sort=price-asc | price-desc; mặc định theo vị trí. _id để tour cùng giá không đổi chỗ giữa các trang
module.exports.tourSort = (sort) => {
  if (sort === "price-asc") return { newPriceAdult: 1, _id: 1 };
  if (sort === "price-desc") return { newPriceAdult: -1, _id: 1 };
  return { position: -1, _id: 1 };
}
