// Boxn Tour Info
const boxnTourInfo = document.querySelector('.box-tour-info');
if (boxnTourInfo) {
  const boxTourContent = boxnTourInfo.querySelector('.box-tour-info .inner-content');
  const buttonShowAll = boxnTourInfo.querySelector('.box-tour-info .button-outline')
  buttonShowAll.addEventListener('click', () => {
    if (boxTourContent.classList.contains('show')) {
      boxTourContent.classList.remove('show');
      buttonShowAll.innerHTML = 'Thu gọn';
    }
    else {
      boxTourContent.classList.add('show');
      buttonShowAll.innerHTML = 'Xem tất cả';
    }
  })
  new Viewer(boxTourContent)
}
// End Boxn Tour Info

// Swiper Main Section 10
const swiperMainSection10 = document.querySelector('.swiperMainSection10');
if (swiperMainSection10) {
  const swiperThumbSection10 = new Swiper('.swiperThumbSection10', {
    spaceBetween: 4,
    slidesPerView: 4,
    freeMode: true,
    watchSlidesProgress: true,
    breakpoints: {
      576: {
        spaceBetween: 10,
      },
    },
  });
  const swiperMainSection10 = new Swiper('.swiperMainSection10', {
    spaceBetween: 10,
    navigation: {
      nextEl: '.swiper-button-next',
      prevEl: '.swiper-button-prev',
    },
    thumbs: {
      swiper: swiperThumbSection10,
    },
  });
}

// End Swiper Main Section 10

// Box Image
const boxImageMain = document.querySelector('.box-images .inner-image-main');
if (boxImageMain) {
  new Viewer(boxImageMain)
}
// End Box Image

// Box Tour Schedule 
const boxTourSchedule = document.querySelector('.box-tour-schedule')
if (boxTourSchedule) {
  new Viewer(boxTourSchedule)
}
// End Box Tour Schedule

// box tour detail
const boxTourDetail = document.querySelector(".box-tour-detail")
if (boxTourDetail) {
  const listInputQuantity = boxTourDetail.querySelectorAll("[inputQuantity]")
  listInputQuantity.forEach(input => {
    input.addEventListener("input", () => {
      const name = input.name
      let value = parseInt(input.value) || 0
      const min = parseInt(input.min) || 0
      const stock = parseInt(input.max)
      const max = isNaN(stock) ? 8 : Math.min(8, stock)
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
      boxTourDetail.querySelector(`[stockLabel=${name}]`).innerHTML = value
      let total = 0
      listInputQuantity.forEach(item => {
        total += parseInt(item.value) * parseInt(item.getAttribute("price"))
      })
      boxTourDetail.querySelector("[total]").innerHTML = total.toLocaleString("vi-VN")
    })
  })
  // Thêm vào giỏ hàng
  const buttonAddToCart = boxTourDetail.querySelector("[button-add-cart]")
  buttonAddToCart.addEventListener("click", async () => {
    const tourId = buttonAddToCart.getAttribute("tour-id")
    const locationForm = document.querySelector(`[name="locationForm"]`).value
    const quantityAdult = parseInt(document.querySelector(`[name="stockAdult"]`).value)
    const quantityChildren = parseInt(document.querySelector(`[name="stockChildren"]`).value)
    const quantityBaby = parseInt(document.querySelector(`[name="stockBaby"]`).value)
    if (quantityAdult < 1) {
      notyf.error("Vui lòng chọn ít nhất 1 người lớn");
      return;
    }
    const result = await cartStore.upsert({
      tourId: tourId,
      locationForm: locationForm,
      quantityAdult: quantityAdult,
      quantityChildren: quantityChildren,
      quantityBaby: quantityBaby,
      checked: true
    });
    if (result.code === "error") {
      notyf.error(result.message);
      return;
    }
    notyf.success(result.existed ? "Đã cập nhật giỏ hàng" : "Đã thêm vào giỏ hàng");
    drawMiniCart();
  })
  // Thêm vào giỏ hàng
}
//  end box tour detail
