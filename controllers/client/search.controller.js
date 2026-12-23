const Tour = require('../../models/tour.model');
const City = require('../../models/city.model');
const { formatTourItem, tourSort } = require('../../helpers/tour.helper');
const slugify = require('slugify');

// "Hà   Nội" -> "ha-noi" (tự đổi "đ" thành "d" vì slugify biến "đ" thành "dj")
const toSlug = (text) => slugify(String(text || "").replace(/đ/gi, "d"), { lower: true, strict: true });

module.exports.list = async (req, res) => {
  const find = {
    status: "active",
    deleted: false,
  }
  // Từ khóa (tìm trong tên tour, không phân biệt dấu, hoa thường và khoảng trắng thừa)
  if (req.query.keyword) {
    const keyword = toSlug(req.query.keyword);
    // shortcut: đọc tên tất cả tour rồi so sánh, khi có hàng nghìn tour thì lưu sẵn tên không dấu trong DB
    const tours = await Tour.find(find).select("tourName");
    find._id = { $in: tours.filter(tour => toSlug(tour.tourName).includes(keyword)).map(tour => tour.id) };
  }
  // end Từ khóa

  // Điểm đi
  if (req.query.locationFrom) {
    find.location = { $in: [req.query.locationFrom] };
  }
  // end Điểm đi

  // Điểm đến
  if (req.query.locationTo) {
    const keywordRegex = new RegExp(req.query.locationTo, 'i');
    find.tourName = keywordRegex;
  }
  // end Điểm đến

  // Ngày khởi hành (Trong phạm vi ngày được chọn)
  if (req.query.departureDate) {
    const startDate = new Date(req.query.departureDate);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
    find.departureDate = { $gte: startDate, $lt: endDate };
  }

  // Số lượng hành khách (Số chỗ còn trống phải >= số lượng cần đặt)
  if (req.query.stockAdult && parseInt(req.query.stockAdult) > 0) {
    find.stockAdult = { $gte: parseInt(req.query.stockAdult) };
  }
  if (req.query.stockChildren && parseInt(req.query.stockChildren) > 0) {
    find.stockChildren = { $gte: parseInt(req.query.stockChildren) };
  }

  // Mức giá (So sánh dựa vào giá người lớn đã giảm)
  if (req.query.price) {
    const [min, max] = req.query.price.split('-');
    if (min && max) {
      find.newPriceAdult = { $gte: parseInt(min), $lte: parseInt(max) };
    }
  }

  // Phân trang
  const pagination = {
    currentPage: Math.max(1, parseInt(req.query.page) || 1),
    limitItems: 9
  };
  pagination.skip = (pagination.currentPage - 1) * pagination.limitItems;
  pagination.totalItems = await Tour.countDocuments(find);
  pagination.totalPage = Math.ceil(pagination.totalItems / pagination.limitItems);
  // end Phân trang

  const tourList = await Tour.find(find)
    .sort(tourSort(req.query.sort))
    .skip(pagination.skip)
    .limit(pagination.limitItems);
  for (const item of tourList) {
    formatTourItem(item)
  }
  // Danh sách tỉnh thành
  const cityList = await City.find({})
  const cityListVN = cityList.filter((c) => c.country === "vietnam");
  // end Danh sách tỉnh thành
  res.render('client/pages/search', {
    pageTitle: 'Kết quả tìm kiếm',
    tourList: tourList,
    cityList: cityList,
    cityListVN: cityListVN,
    pagination: pagination,
  });
}