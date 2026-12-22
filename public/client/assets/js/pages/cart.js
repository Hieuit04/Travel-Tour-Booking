// Coupon Form
let appliedCoupon = "";
const couponForm = document.querySelector('#couponForm');
if (couponForm) {
  const validator = new JustValidate('#couponForm');
  validator
    .addField("#coupon", [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập mã giảm giá!',
      }
    ])
    .onSuccess((event) => {
      appliedCoupon = event.target.elements.coupon.value.trim();
      drawCart();
    })
}
// End Coupon Form

// Order Form
const orderForm = document.querySelector('#orderForm');
if (orderForm) {
  const validator = new JustValidate('#orderForm');
  validator
    .addField("#fullname", [
      {
        rule: 'required',
        errorMessage: 'Vui lòng điền tên!',
      },
      {
        rule: 'minLength',
        value: 5,
        errorMessage: 'Tên tối thiểu 5 kí tự!',
      },
      {
        rule: 'maxLength',
        value: 50,
        errorMessage: 'Họ và tên không được quá 50 ký tự!',
      },
    ])
    .addField("#phone", [
      {
        rule: 'required',
        errorMessage: 'Vui lòng điền số điện thoại!',
      },
      {
        rule: 'customRegexp',
        value: /^(0|\+?84)[35789]\d{8}$/,
        errorMessage: 'Số điện thoại chưa đúng định dạng Việt Nam!',
      },
    ])
    .onSuccess((event) => {
      const fullName =  event.target.fullname.value
      const phone = event.target.phone.value
      const note = event.target.note.value
      const paymentMethod = event.target.paymentMethod.value

      // Đã đăng nhập: server tự lấy các tour được chọn từ giỏ hàng trong DB
      let cart = [];
      if (!loggedIn) {
        cart = cartStore.getLocal().filter(item => item.checked);
        if (cart.length == 0) {
          notyf.error("Vui lòng chọn ít nhất 1 tour!");
          return;
        }
      }
      const dataFinal = {
        fullName: fullName,
        phone: phone,
        note: note,
        paymentMethod: paymentMethod,
        items: cart,
        coupon: appliedCoupon,
      }
      fetch('/order/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataFinal),
        })
        .then((res) => res.json())
        .then((data) => {
          if (data.code === 'error') {
            if (data.redirect) {
              drawNotyf('error', data.message);
              window.location.href = data.redirect;
              return;
            }
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            // Cập nhật lại gior hàng
            if (!loggedIn) {
              cartStore.setLocal(cartStore.getLocal().filter(item => item.checked == false));
            }
            
            switch (paymentMethod) {
              case "money":
              case "bank":
                drawNotyf('success', data.message);
                window.location.href = `/order/success?orderCode=${data.orderCode}&phone=${phone}`;
                break;
              case "zalopay": {
                // ZaloPay mở tab mới: trang kết quả của ZaloPay đôi khi kẹt không chuyển về,
                // nên tab này chờ ở trang đơn hàng và tự cập nhật khi server nhận callback
                const payUrl = `/order/payment-zalopay?orderCode=${data.orderCode}&phone=${phone}`;
                const tab = window.open(payUrl, '_blank');
                window.location.href = tab ? `/order/success?orderCode=${data.orderCode}&phone=${phone}` : payUrl;
                break;
              }
              case "vnpay":
                window.location.href = `/order/payment-vnpay?orderCode=${data.orderCode}&phone=${phone}`;
                break;
              default:
                notyf.error("Vui lòng chọn phương thức thanh toán!");
                window.location.href = `/`;
                break;
            }
            
          }
        })
    })

  // Bank info section12
  const bankInfo = orderForm.querySelector('.inner-bank ');
  const paymentMethods = orderForm.querySelectorAll('input[name="paymentMethod"]');
  if (bankInfo && paymentMethods.length > 0) {
    paymentMethods.forEach((input) => {
      input.addEventListener('change', () => {
        if (input.id === 'paymentMethodBank' && input.checked) {
          bankInfo.classList.add('show');
        } else {
          bankInfo.classList.remove('show');
        }
      })
    })
  }
  // End Bank info section12

}
// End Order Form

// Trang giỏ hàng
const eventInputQuantity = () => {
  const listInputQuantity = document.querySelectorAll("[inputQuantity]");
  listInputQuantity.forEach(input => {
    input.addEventListener("change", async () => {
      const name = input.name
      let value = parseInt(input.value) || 0
      const min = parseInt(input.min) || 0
      const max = parseInt(input.max)

      if (value < min) {
        value = min;
        input.value = min
        notyf.error(`Số lượng tối thiểu là ${min}`)
      }
      if (value > max) {
        value = max;
        input.value = max
        notyf.error(`Số lượng tối đa là ${max}`)
      }
      const tourId = input.getAttribute("tourId")
      await cartStore.upsert({ tourId: tourId, [name]: value });
      drawCart();
    })
  })
}

const eventRemove = () => {
  const listButtonRemove = document.querySelectorAll("[button-remove")
  listButtonRemove.forEach(button => {
    button.addEventListener("click", async () => {
      const tourId = button.getAttribute("tourId")
      await cartStore.remove(tourId);
      drawCart();
      drawMiniCart();
      notyf.success("Đã xoá!");
    })
  })
}

const eventCheck = () => {
  const listInputCheck = document.querySelectorAll("[inputCheck]")
  listInputCheck.forEach(input => {
    input.addEventListener("change", async () => {
      const tourId = input.getAttribute("tourId")
      await cartStore.upsert({ tourId: tourId, checked: input.checked });
      drawCart();
    })
  })
}
const drawCart = () => {
  // Đã đăng nhập: server tự lấy giỏ hàng từ DB, không cần gửi dữ liệu
  const cartItems = loggedIn ? "[]" : JSON.stringify(cartStore.getLocal());
  fetch("/cart/detail", {
    method: 'POST',   
    headers: {
      'Content-Type': 'application/json',
    },
    body: cartItems,
  })
    .then(res => res.json())
    .then(data => {
      if (data.code === 'error') {
        if (!loggedIn) {
          cartStore.setLocal([]);
        }
        drawMiniCart();
        notyf.error(data.message);
      }
      if (data.code === 'success') {
        // Cờ đăng nhập ở client lệch với server => đồng bộ lại rồi vẽ lại
        if (data.loggedIn !== loggedIn) {
          loggedIn = data.loggedIn;
          drawCart();
          return;
        }
        let subTotal = 0;
        const htmlArray = data.cartDetail.map(item => {
          const { detail } = item;
          if(item.checked){
            subTotal += parseInt(detail.newPriceAdult) * parseInt(item.quantityAdult);
            subTotal += parseInt(detail.newPriceChildren) * parseInt(item.quantityChildren);
            subTotal += parseInt(detail.newPriceBaby) * parseInt(item.quantityBaby);
          }
          return `
          <div class="inner-tour-item">
            <div class="inner-actions"><span class="inner-remove" button-remove tourId="${item.tourId}"><i class="fa-solid fa-xmark"></i></span>
              <input class="inner-check" inputCheck tourId="${item.tourId}" type="checkbox" ${item.checked ? "checked" : ""}/>
            </div>
            <div class="inner-product"><a class="inner-image" href="/tour/detail/${detail.slug}"><img alt="${detail.tourName}" src="${detail.avatar}" onerror="this.src='https://placehold.co/140x100?text=No+Image'"/></a>
              <div class="inner-content">
                <h3 class="inner-title">
                  <a href="/tour/detail/${detail.slug}">${detail.tourName}</a>
                </h3>
                <div class="inner-desc">
                  <div>Ngày Khởi Hành: <b>${detail.departureDate}</b></div>
                  <div>Khởi Hành Tại: <b>${detail.cityName}</b></div>
                </div>
              </div>
            </div>
            <div class="inner-quantity">
              <div class="inner-label">Số Lượng Hành Khách</div>
              <div class="inner-list">
                <div class="inner-item">
                  <label for="">Người lớn:</label>
                  <div style="position:relative; display:flex; flex-direction:column; align-items:center;">
                    <input
                      value="${item.quantityAdult}" 
                      name="quantityAdult"
                      tourId="${item.tourId}" 
                      type="number"
                      min = "1"
                      max = "${detail.stockAdult}"
                      inputQuantity
                    />
                    ${detail.stockAdult < item.quantityAdult ? `<span class="inner-error" style="position:absolute; top: 100%; white-space: nowrap;"> Còn lại ${detail.stockAdult}</span>` : ""}
                  </div>
                  <span>${item.quantityAdult} x<span class="text-main">${detail.newPriceAdult.toLocaleString("vi-VN")}</span></span>
                </div>
                <div class="inner-item">
                  <label for="">Trẻ em:</label>
                  <div style="position:relative; display:flex; flex-direction:column; align-items:center;">
                    <input
                      value="${item.quantityChildren}" 
                      name="quantityChildren" 
                      tourId="${item.tourId}"
                      type="number"
                      min = "0"
                      max = "${detail.stockChildren}" 
                      inputQuantity
                    />
                    ${detail.stockChildren < item.quantityChildren ? `<span class="inner-error" style="position:absolute; top: 100%; white-space: nowrap;"> Còn lại ${detail.stockChildren}</span>` : ""}
                  </div>
                  <span>${item.quantityChildren} x<span class="text-main">${detail.newPriceChildren.toLocaleString("vi-VN")}</span></span>
                </div>
                <div class="inner-item">
                  <label for="">Em bé:</label>
                  <div style="position:relative; display:flex; flex-direction:column; align-items:center;">
                    <input
                      value="${item.quantityBaby}" 
                      name="quantityBaby"
                      tourId="${item.tourId}"
                      type="number"
                      min = "0"
                      max = "${detail.stockBaby}"
                      inputQuantity
                    />
                    ${detail.stockBaby < item.quantityBaby ? `<span class="inner-error" style="position:absolute; top: 100%; white-space: nowrap;"> Còn lại ${detail.stockBaby}</span>` : ""}
                  </div>
                  <span>${item.quantityBaby} x<span class="text-main">${detail.newPriceBaby.toLocaleString("vi-VN")}</span></span>
                </div>
              </div>
            </div>
          </div>
          `
        })
        const elementCartList = document.querySelector("[cart-list]");
        elementCartList.innerHTML = htmlArray.join('');
        const elementSubTotal = pageCart.querySelector("[sub-total]");
        elementSubTotal.innerHTML = subTotal.toLocaleString("vi-VN");
        const drawDiscount = (discount) => {
          pageCart.querySelector("[discount]").innerHTML = discount.toLocaleString("vi-VN");
          pageCart.querySelector("[total]").innerHTML = (subTotal - discount).toLocaleString("vi-VN");
        };
        drawDiscount(0);
        if (appliedCoupon) {
          fetch("/cart/coupon", {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              coupon: appliedCoupon,
              items: data.cartDetail.filter(item => item.checked),
            }),
          })
            .then(res => res.json())
            .then(result => {
              if (result.code === 'error') {
                appliedCoupon = "";
                notyf.error(result.message);
              }
              if (result.code === 'success') drawDiscount(result.discount);
            })
        }
        eventInputQuantity();
        eventRemove();
        eventCheck();
      }
    })
}

const pageCart = document.querySelector("[page-cart]")

if (pageCart) {
  cartReady.then(drawCart);
}
// end Trang giỏ hàng
