const sendError = (res, message) => {
  res.json({
    code: "error",
    message,
  });
};

const isStrictNonNegativeInt = (raw) => {
  if (raw === undefined || raw === null || raw.toString().trim() === "") {
    return true;
  }
  return /^\d+$/.test(raw.toString().trim());
};

const validatePromotionBody = (req, res, next) => {
  const body = req.body || {};

  const promotionName = (body.promotionName || "").toString().trim();
  if (!promotionName) {
    return sendError(res, "Vui lòng nhập tên chiến dịch ưu đãi!");
  }

  const status = (body.status || "").toString().trim();
  if (status !== "active" && status !== "inactive") {
    return sendError(res, "Vui lòng chọn trạng thái hợp lệ!");
  }

  const timeStartRaw = (body.timeStart || "").toString().trim();
  const timeStart = new Date(timeStartRaw);
  if (!timeStartRaw || Number.isNaN(timeStart.getTime())) {
    return sendError(res, "Vui lòng chọn thời gian bắt đầu!");
  }

  const timeEndRaw = (body.timeEnd || "").toString().trim();
  const timeEnd = new Date(timeEndRaw);
  if (!timeEndRaw || Number.isNaN(timeEnd.getTime())) {
    return sendError(res, "Vui lòng chọn thời gian kết thúc!");
  }

  if (timeEnd <= timeStart) {
    return sendError(res, "Thời gian kết thúc phải lớn hơn thời gian bắt đầu!");
  }

  const discountUpToRaw = (body.discountUpTo ?? "").toString().trim();
  if (!discountUpToRaw) {
    return sendError(res, "Vui lòng nhập số tiền giảm tối đa!");
  }
  if (!/^\d+$/.test(discountUpToRaw)) {
    return sendError(res, "Số tiền giảm tối đa phải là số nguyên không âm!");
  }

  const rawTourIds = Array.isArray(body.tourId)
    ? body.tourId
    : (body.tourId ? [body.tourId] : []);
  const tourIds = rawTourIds.map((id) => (id || "").toString().trim()).filter(Boolean);
  if (tourIds.length === 0) {
    return sendError(res, "Vui lòng chọn ít nhất 1 tour ưu đãi!");
  }

  const specialPricesAdult = Array.isArray(body.specialPriceAdult)
    ? body.specialPriceAdult
    : [body.specialPriceAdult];
  const specialPricesChildren = Array.isArray(body.specialPriceChildren)
    ? body.specialPriceChildren
    : [body.specialPriceChildren];
  const stockLimits = Array.isArray(body.stockLimit)
    ? body.stockLimit
    : [body.stockLimit];

  for (let i = 0; i < tourIds.length; i++) {
    const priceAdultRaw = (specialPricesAdult[i] ?? "").toString().trim();
    const priceChildrenRaw = (specialPricesChildren[i] ?? "").toString().trim();
    if (!priceAdultRaw || !priceChildrenRaw) {
      return sendError(res, "Vui lòng nhập đầy đủ giá ưu đãi cho các tour đã chọn!");
    }
    if (!/^\d+$/.test(priceAdultRaw) || !/^\d+$/.test(priceChildrenRaw)) {
      return sendError(res, "Giá ưu đãi phải là số nguyên không âm!");
    }
    if (!isStrictNonNegativeInt(stockLimits[i])) {
      return sendError(res, "Số vé ưu đãi phải là số nguyên không âm!");
    }
  }

  next();
};

module.exports.promotionCreatePost = validatePromotionBody;
module.exports.promotionEditPatch = validatePromotionBody;
