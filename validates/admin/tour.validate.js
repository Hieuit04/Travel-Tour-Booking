const sendError = (res, message) => {
  res.json({
    code: "error",
    message,
  });
};

const parseStrictNonNegativeInt = (raw) => {
  const str = (raw ?? "").toString().trim();
  if (!/^\d+$/.test(str)) {
    return null;
  }
  return Number(str);
};

const validateTourBody = (req, res, next, { isCreate }) => {
  const body = req.body || {};

  const tourName = (body.tourName || "").toString().trim();
  if (!tourName) {
    return sendError(res, "Vui lòng nhập tên tour!");
  }

  const category = (body.category || "").toString().trim();
  if (!category) {
    return sendError(res, "Vui lòng chọn danh mục!");
  }

  if (body.position !== undefined && body.position.toString().trim() !== "") {
    const position = parseStrictNonNegativeInt(body.position);
    if (position === null || position < 1) {
      return sendError(res, "Vị trí phải là số nguyên (>= 1)!");
    }
  }

  const status = (body.status || "").toString().trim();
  if (status !== "active" && status !== "inactive") {
    return sendError(res, "Vui lòng chọn trạng thái hợp lệ!");
  }

  const newPriceAdult = parseStrictNonNegativeInt(body.newPriceAdult);
  if (newPriceAdult === null || newPriceAdult <= 0) {
    return sendError(res, "Vui lòng nhập giá mới người lớn (> 0)!");
  }

  const stockAdult = parseStrictNonNegativeInt(body.stockAdult);
  if (stockAdult === null || stockAdult < 1) {
    return sendError(res, "Vui lòng nhập số chỗ người lớn (>= 1)!");
  }

  const optionalNumericFields = [
    ["priceAdult", "Giá cũ người lớn"],
    ["priceChildren", "Giá cũ trẻ em"],
    ["newPriceChildren", "Giá mới trẻ em"],
    ["stockChildren", "Số chỗ trẻ em"],
  ];

  for (const [field, label] of optionalNumericFields) {
    if (body[field] !== undefined && body[field].toString().trim() !== "") {
      if (parseStrictNonNegativeInt(body[field]) === null) {
        return sendError(res, `${label} phải là số nguyên không âm!`);
      }
    }
  }

  const departureDateRaw = (body.departureDate || "").toString().trim();
  if (!departureDateRaw || Number.isNaN(new Date(departureDateRaw).getTime())) {
    return sendError(res, "Vui lòng chọn ngày khởi hành!");
  }

  let locations = [];
  try {
    locations = typeof body.location === "string" ? JSON.parse(body.location) : body.location;
  } catch (e) {
    locations = [];
  }
  if (!Array.isArray(locations) || locations.length === 0) {
    return sendError(res, "Vui lòng chọn ít nhất 1 nơi khởi hành!");
  }

  const time = (body.time || "").toString().trim();
  if (!time) {
    return sendError(res, "Vui lòng nhập thời gian tour!");
  }

  const vehicle = (body.vihicle ?? body.vehicle ?? "").toString().trim();
  if (!vehicle) {
    return sendError(res, "Vui lòng nhập phương tiện!");
  }

  const hasNewAvatar = Boolean(req.files && req.files.avatar && req.files.avatar.length > 0);
  if (status === "active") {
    if (isCreate && !hasNewAvatar) {
      return sendError(res, "Vui lòng chọn ảnh đại diện!");
    }
    if (!isCreate && !hasNewAvatar && body.removeAvatar === "true") {
      return sendError(res, "Vui lòng chọn ảnh đại diện!");
    }
  }

  next();
};

module.exports.tourCreatePost = (req, res, next) => {
  validateTourBody(req, res, next, { isCreate: true });
};

module.exports.tourEditPatch = (req, res, next) => {
  validateTourBody(req, res, next, { isCreate: false });
};
