// Khởi tạo giỏ hàng
let loggedIn = document.body.dataset.loggedIn === "1";

const cartStore = {
  getLocal() {
    try {
      return JSON.parse(localStorage.getItem('cart')) || [];
    } catch (e) {
      return [];
    }
  },
  setLocal(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
  },
  // Gọi API; nếu 401 thì chuyển sang chế độ localStorage
  async callApi(url, method, body) {
    const res = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401) {
      loggedIn = false;
      notyf.error("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!");
      return null;
    }
    return res.json();
  },
  // Thêm mới hoặc cập nhật một phần item
  async upsert(item) {
    if (loggedIn) {
      const data = await this.callApi('/cart/add', 'POST', item);
      if (data) return data;
    }
    const cart = this.getLocal();
    const existItem = cart.find(i => i.tourId === item.tourId);
    if (existItem) {
      Object.assign(existItem, item);
    } else {
      cart.unshift({ checked: true, ...item });
    }
    this.setLocal(cart);
    return { code: "success", existed: !!existItem };
  },
  async remove(tourId) {
    if (loggedIn) {
      const data = await this.callApi(`/cart/item/${tourId}`, 'DELETE');
      if (data) return data;
    }
    this.setLocal(this.getLocal().filter(i => i.tourId !== tourId));
    return { code: "success" };
  },
  async count() {
    if (loggedIn) {
      const data = await this.callApi('/cart/count', 'GET');
      if (data && data.code === "success") return data.count;
    }
    return this.getLocal().length;
  },
};

// Gộp giỏ hàng localStorage vào DB khi đã đăng nhập (idempotent, chạy mỗi lần tải trang)
const mergeLocalCart = async () => {
  if (!loggedIn) return;
  const local = cartStore.getLocal();
  if (local.length === 0) return;
  const data = await cartStore.callApi('/cart/merge', 'POST', local);
  if (data && data.code === "success") {
    cartStore.setLocal([]);
  }
};
// end Khởi tạo giỏ hàng

// Khởi tạo AOS\
AOS.init();
// Hết khởi tạo AOS

// Button menu
const buttonMenu = document.querySelector('.header .inner-button-menu');

if (buttonMenu) {
  const menu = document.querySelector('.header .inner-menu');
  const menuOverlay = document.querySelector('.header .inner-menu-overlay');
  buttonMenu.addEventListener('click', () => {
    menu.classList.add('show');
    menuOverlay.classList.add('show');
  });
  menuOverlay.addEventListener('click', () => {
    menu.classList.remove('show');
    menuOverlay.classList.remove('show');
  });
  const listLi = document.querySelectorAll('.header .inner-menu>ul>li');
  listLi.forEach((li) => {
    const buttonDown = li.querySelector('i');
    if (buttonDown) {
      buttonDown.addEventListener('click', () => {
        if (li.classList.contains('show')) {
          li.classList.remove('show');
          buttonDown.classList.remove('fa-caret-up');
          buttonDown.classList.add('fa-caret-down');
        } else {
          li.classList.add('show');
          buttonDown.classList.remove('fa-caret-down');
          buttonDown.classList.add('fa-caret-up');
        }
      });
    }
  });
}
// End button menu

// Email Form
const emailForm = document.querySelector('#emailForm');
if (emailForm) {
  const validator = new JustValidate('#emailForm');
  validator
    .addField("#email", [
      {
        rule: 'required',
        errorMessage: 'Email không được để trống',
      },
      {
        rule: 'email',
        errorMessage: 'Email không hợp lệ',
      },
    ])
    .onSuccess((event) => {
      const email = event.target.elements.email.value;
      const dataFinal = {
        email: email,
      }
      fetch('/contact/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataFinal),
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
          }
        })
    })
}
// End Email Form

// Hiển thị mini cart
const drawMiniCart = async () => {
  const miniCart = document.querySelector("[miniCart]");
  if (miniCart) {
    const count = await cartStore.count();
    miniCart.innerHTML = count > 0 ? count : "0";
  }
}
// end Hiển thị mini cart

// Khởi tạo: gộp giỏ hàng localStorage vào DB (nếu đã đăng nhập) rồi vẽ mini cart; trang giỏ hàng vẽ tiếp trong pages/cart.js
const cartReady = mergeLocalCart().then(drawMiniCart);

// Button delete (dùng chung: thêm thuộc tính button-delete, data-api, tuỳ chọn data-confirm và data-method)
const listBtnDelete = document.querySelectorAll('[button-delete]');
if (listBtnDelete.length > 0) {
  listBtnDelete.forEach((button) => {
    button.addEventListener('click', () => {
      const message = button.getAttribute('data-confirm') || 'Vui lòng xác nhận xóa!';
      if (!confirm(message)) {
        return;
      }
      const dataApi = button.getAttribute('data-api');
      const method = button.getAttribute('data-method') || 'PATCH';
      button.disabled = true;
      fetch(dataApi, {
        method: method,
      })
        .then(res => res.json())
        .then(data => {
          if (data.code === 'error') {
            button.disabled = false;
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            drawNotyf(data.code, data.message); // In ra thông báo thành công khi bị load lại trang
            window.location.reload();
          }
        })
        .catch(() => {
          button.disabled = false;
          notyf.error('Có lỗi xảy ra, vui lòng thử lại!');
        });
    });
  });
}
// End button delete

