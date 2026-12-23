// Chạy: node helpers/order.test.js
const assert = require('assert');
const { validQuantities, itemAmount, syncOrderStock } = require('./order.helper');

const item = (quantityAdult, quantityChildren = 0) => ({ quantityAdult, quantityChildren });
assert.ok(validQuantities(item(1)));
assert.ok(validQuantities(item(2, 1)));
assert.ok(!validQuantities(item(0, 2)));
assert.ok(!validQuantities(item(1, -1)));
assert.ok(!validQuantities(item(1.5)));
assert.ok(!validQuantities(item("2")));
assert.ok(!validQuantities({}));

const tour = { newPriceAdult: 100, newPriceChildren: 50 };
assert.strictEqual(itemAmount(item(2, 1), tour), 250);

// Đơn đã hủy không được đổi sang trạng thái khác (trả về trước khi chạm DB)
(async () => {
  assert.strictEqual(await syncOrderStock({ status: "cancel" }, "confirmed"), false);
  assert.strictEqual(await syncOrderStock({ status: "cancel" }, "cancel"), true);
  console.log("ok");
})();
