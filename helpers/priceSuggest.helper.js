// Gợi ý giá người lớn từ giá tour đối thủ (collection competitor_prices)
// Các bước: lọc tour cùng địa điểm -> bỏ tour bay -> chọn nhóm thời lượng gần nhất -> quy đổi theo số ngày -> lấy trung vị

const STALE_MS = 7 * 24 * 60 * 60 * 1000;  // giá cũ hơn 7 ngày vẫn hiện nhưng kèm cảnh báo
const MIN_TOURS = 3;  // nhóm ít hơn 3 tour thì chưa đủ tin cậy, xét nhóm rộng hơn
const EXTRA_CITY_RATE = 0.1;  // mỗi địa điểm thêm +10%: giá/ngày tour nội địa tăng khoảng 7-9% mỗi điểm dừng trên dữ liệu cào được

// shortcut: chỉ liệt kê điểm đến có trong DB và điểm phổ biến, thêm vào đây khi có địa điểm mới ở miền Trung/Nam
const SOUTH = ["ho chi minh", "can tho", "vung tau", "da lat", "lam dong", "phu quoc", "an giang", "nha trang"];
const CENTRAL = ["hue", "da nang", "hoi an", "quang binh", "quang tri"];

const normalize = (text) => (text || "")
  .replace(/đ/g, "d").replace(/Đ/g, "D")
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const roundTo = (number, step) => Math.round(number / step) * step;

// "3 ngày 2 đêm", "3N2Đ", "3 ngày" -> { days, nights }
const parseDuration = (text) => {
  const match = normalize(text).match(/(\d+)\s*(?:ngay|n)\s*(\d+)\s*(?:dem|d)\b/) || normalize(text).match(/(\d+)\s*ngay/);
  if (!match) return { days: null, nights: null };
  return { days: +match[1], nights: match[2] !== undefined ? +match[2] : null };
};

const tourText = (tour) => ` ${normalize(`${tour.tour_name} ${tour.destination || ""}`)} `;
const countPhrase = (text, phrase) => text.split(` ${phrase} `).length - 1;

// "từ Hà Nội" là nơi khởi hành, không phải điểm đến
const goesTo = (tour, city) => countPhrase(tourText(tour), city) > countPhrase(tourText(tour), `tu ${city}`);

// Khởi hành xa điểm đến -> giá thường gồm vé máy bay, đắt gấp 2-3 lần giá tour đường bộ
const isFlightTour = (tour, city) => {
  const departure = normalize(tour.departure_city) || tourText(tour).match(/ tu (tp hcm|ho chi minh|ha noi) /)?.[1] || "";
  if (/ho chi minh|hcm/.test(departure)) return !SOUTH.includes(city);
  if (/ha noi/.test(departure)) return SOUTH.includes(city) || CENTRAL.includes(city);
  return false;
};

const isSameDuration = (tour, target) => target.days !== null && tour.duration_days === target.days
  && (target.nights === null || tour.duration_nights == null || tour.duration_nights === target.nights);

// Nhóm hẹp nhất có đủ MIN_TOURS tour; không nhóm nào đủ thì lấy nhóm đầu tiên có tour
const pickGroup = (tours, target) => {
  if (target.days === null) return { basisText: "cùng địa điểm, mọi thời lượng", tours };
  const withDays = tours.filter(tour => tour.duration_days);
  const groups = [
    { basisText: "cùng địa điểm và cùng thời lượng", tours: tours.filter(tour => isSameDuration(tour, target)) },
    { basisText: "thời lượng chênh tối đa 1 ngày, đã quy đổi theo số ngày", tours: withDays.filter(tour => Math.abs(tour.duration_days - target.days) <= 1) },
    { basisText: "cùng địa điểm, thời lượng khác, đã quy đổi theo số ngày", tours: withDays },
  ];
  return groups.find(group => group.tours.length >= MIN_TOURS) || groups.find(group => group.tours.length) || groups[2];
};

// Quy về đúng số ngày cần tính để tour dài/ngắn hơn không làm lệch giá
const priceForDuration = (tour, target) => target.days !== null && tour.duration_days
  ? roundTo(tour.price_adult * target.days / tour.duration_days, 1000)
  : tour.price_adult;

const percentile = (sorted, ratio) => {
  const position = (sorted.length - 1) * ratio;
  const low = sorted[Math.floor(position)];
  const high = sorted[Math.ceil(position)];
  return roundTo(low + (high - low) * (position % 1), 1000);
};

// Giá thị trường của một địa điểm; null nếu chưa có dữ liệu
const priceForCity = (allTours, cityName, target, now) => {
  const city = normalize(cityName);
  const cityTours = allTours.filter(tour => goesTo(tour, city));
  const landTours = cityTours.filter(tour => !isFlightTour(tour, city));
  const group = pickGroup(landTours.length ? landTours : cityTours, target);  // chỉ có tour bay thì vẫn dùng
  if (!group.tours.length) return null;

  return {
    cityName,
    basisText: group.basisText,
    prices: group.tours.map(tour => priceForDuration(tour, target)).sort((a, b) => a - b),
    staleCount: group.tours.filter(tour => now - new Date(tour.scraped_at) > STALE_MS).length,
    flownCount: cityTours.length - landTours.length,
    allFlown: !landTours.length,
  };
};

// Bảng tour đối thủ: khớp nhiều địa điểm nhất, rồi cùng thời lượng, rồi giá rẻ
const listTours = (allTours, cityNames, target) => allTours
  .map(tour => ({
    ...tour,
    matchedCities: cityNames.filter(name => goesTo(tour, normalize(name))).length,
    sameDuration: isSameDuration(tour, target),
  }))
  .filter(tour => tour.matchedCities)
  .sort((a, b) => (b.matchedCities - a.matchedCities) || (b.sameDuration - a.sameDuration) || (a.price_adult - b.price_adult))
  .slice(0, 30);

// Nhiều địa điểm: lấy nơi giá cao nhất rồi cộng phí điểm thêm, nên tick thêm địa điểm thì giá luôn tăng
module.exports = (allTours, cityNames, time, now = new Date()) => {
  const target = parseDuration(time);
  const result = { duration: target, tours: listTours(allTours, cityNames, target) };

  const medianPrice = ({ prices }) => roundTo(percentile(prices, 0.5), 10000);
  const [highest] = cityNames.map(name => priceForCity(allTours, name, target, now))
    .filter(Boolean)
    .sort((a, b) => medianPrice(b) - medianPrice(a));
  if (!highest) return { ...result, stats: null, suggestedPrice: null };

  const { cityName, basisText, prices, ...warnings } = highest;
  const extraCities = cityNames.length - 1;
  const extraRate = EXTRA_CITY_RATE * extraCities;
  const addExtra = (price) => extraCities ? roundTo(price * (1 + extraRate), 1000) : price;
  const stats = {
    count: prices.length,
    min: addExtra(prices[0]),
    p25: addExtra(percentile(prices, 0.25)),
    median: addExtra(percentile(prices, 0.5)),
    p75: addExtra(percentile(prices, 0.75)),
    max: addExtra(prices[prices.length - 1]),
  };
  const extraText = extraCities ? `, theo ${cityName} (giá cao nhất), cộng ${Math.round(extraRate * 100)}% cho ${extraCities} điểm thêm` : "";
  return { ...result, ...warnings, basisText: basisText + extraText, stats, suggestedPrice: roundTo(stats.median, 10000) };
};

module.exports.normalize = normalize;
module.exports.parseDuration = parseDuration;
