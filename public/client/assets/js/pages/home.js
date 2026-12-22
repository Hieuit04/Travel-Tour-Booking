// Location
const boxLocationSection1 = document.querySelector('.section-1 .inner-location');
if (boxLocationSection1) {
  const boxInput = boxLocationSection1.querySelector('.inner-input-group ');
  const boxSuggest = boxLocationSection1.querySelector('.inner-suggest');
  const listItem = boxSuggest.querySelectorAll('.inner-item');
  const input = boxInput.querySelector('input');
  boxInput.addEventListener('click', () => {
    boxSuggest.classList.add('show');
  });
  listItem.forEach(item => {
    item.addEventListener('click', () => {
      const title = item.querySelector('.inner-name').innerHTML.trim();
      input.value = title;
      boxSuggest.classList.remove('show');
    });
  });
  document.addEventListener('click', (enent) => {
    if (!event.target.closest(".inner-location")) {
      boxSuggest.classList.remove('show');
    }
  });
}

// End Location

// Quantity
const boxQuantitySection1 = document.querySelector('.section-1 .inner-quantity');
if (boxQuantitySection1) {
  const boxInput = boxQuantitySection1.querySelector('.inner-input-group ');
  const boxListQuantity = boxQuantitySection1.querySelector('.inner-list-quantity');
  boxInput.addEventListener('click', () => {
    boxListQuantity.classList.add('show');
  })
  document.addEventListener('click', (enent) => {
    if (!event.target.closest(".inner-quantity")) {
      boxListQuantity.classList.remove('show');
    }
  })
  const listItem = boxListQuantity.querySelectorAll('.inner-item');
  listItem.forEach(item => {
    const buttonUp = item.querySelector('.inner-up');
    const buttonDown = item.querySelector('.inner-down');
    const input = item.querySelector('input');
    buttonDown.addEventListener('click', () => {
      if (input.value > 0) {
        const currentValue = parseInt(input.value);
        input.value = currentValue - 1;
      }
    })
    buttonUp.addEventListener('click', () => {
      const currentValue = parseInt(input.value);
      input.value = currentValue + 1;
    });
  });

}
// end Quantity

// Clock Expire
const clockExpire = document.querySelector('[clock-expire]');
if (clockExpire) {
  const timeClockExpire = clockExpire.getAttribute('clock-expire');
  const expireTime = new Date(timeClockExpire);
  const clockItemList = document.querySelectorAll('.section-2 .inner-clock-item .inner-number')
  const clockInterval = setInterval(() => {
    const currentTime = new Date();
    const remainingTime = expireTime - currentTime;
    if (remainingTime > 0) {
      const days = Math.floor(remainingTime / (1000 * 60 * 60 * 24));
      const hours = Math.floor(remainingTime / (1000 * 60 * 60) % 24);
      const minutes = Math.floor(remainingTime / (1000 * 60) % 60)
      const seconds = Math.floor((remainingTime / 1000) % 60);
      clockItemList[0].innerHTML = days < 10 ? `0${days}` : days;
      clockItemList[1].innerHTML = hours < 10 ? `0${hours}` : hours;
      clockItemList[2].innerHTML = minutes < 10 ? `0${minutes}` : minutes;
      clockItemList[3].innerHTML = seconds < 10 ? `0${seconds}` : seconds;
    } else {
      clearInterval(clockInterval);
    }
  }, 1000)
}
// End Clock Expire

// Swiper Section2
const swiperSection2 = document.querySelector('.swiperSection2')
if (swiperSection2) {
  new Swiper('.swiperSection2', {
    slidesPerView: 1,
    spaceBetween: 20,
    breakpoints: {
      992: {
        slidesPerView: 2,
      },
      1200: {
        slidesPerView: 3,
      },
    },
    autoplay: {
      delay: 2500,
      disableOnInteraction: true,
    },
  });
}
// End Swiper Section2

// Swiper Section3
const swiperSection3 = document.querySelector('.swiperSection3')
if (swiperSection3) {
  new Swiper('.swiperSection3', {
    slidesPerView: 1,
    spaceBetween: 20,
    pagination: {
      el: '.swiper-pagination',
      clickable: true,
    },
    breakpoints: {
      576: {
        slidesPerView: 2,
      },
      992: {
        slidesPerView: 3,
      },
    },
    autoplay: {
      delay: 2500,
      disableOnInteraction: true,
    },
  });
}
// End Swiper Section3

// Form serch 
const formSearch = document.querySelector('[formSearch]');
if (formSearch) {
  const url = new URL(`${window.location.origin}/search`);
  const filterList = [
    "locationTo",
    "departureDate",
    "stockAdult",
    "stockChildren",
    "stockBaby",
  ]
  formSearch.addEventListener('submit', (e) => {
    e.preventDefault();
    for (const filter of filterList) {
      const input = formSearch.querySelector(`[name="${filter}"]`);
      if (input) {
        const value = input.value;
        if (value && value !== "0") {
          url.searchParams.set(filter, value);
        } else {
          url.searchParams.delete(filter);
        }
      }
    }
    window.location.href = url.toString();
  })
}
// end Form serch
