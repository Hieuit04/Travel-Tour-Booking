// Init Tiny MCE 
const initTinyMCE = (selector) => {
  if (typeof tinymce === 'undefined') return;
  const targetSelector = selector || '[textarea-mce]';
  if (document.querySelector(targetSelector)) {
    tinymce.init({
      selector: selector || '[textarea-mce]',
      plugins: ['charmap', 'codesample', 'emoticons', 'image', 'insertdatetime', 'link', 'media', 'fullscreen', 'preview', 'quickbars', 'searchreplace', 'wordcount', 'anchor', 'link', 'lists', 'advlist', 'table'],
      toolbar: 'undo redo | styles | table| bold italic underline strikethrough | alignleft aligncenter alignright alignjustify | bullist numlist | outdent indent | link image | searchreplace | fullscreen preview  ',
      quickbars_selection_toolbar: 'bold italic underline | blocks | bullist numlist | blockquote quicklink',
    })
  }
}
initTinyMCE()
// End Init Tiny MCE 

// Hàm cuộn lên đầu trang Admin (layout admin có thanh cuộn nằm trong .content)
const scrollToTopAdmin = () => {
  const content = document.querySelector('.content');
  if (content) {
    content.scrollTo({ top: 0, behavior: 'smooth' });
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
}; 

// Sider
const sider = document.querySelector('.sider')
if (sider) {
  // Đóng mở
  const buttonMenu = document.querySelector('.header .inner-button-menu')
  buttonMenu.addEventListener('click', () => {
    sider.classList.toggle('show')
  })
  // Active menu
  const listTagA = sider.querySelectorAll('a')
  const pathname = window.location.pathname;
  const pathNameSplit = pathname.split('/')
  listTagA.forEach((tagA) => {
    const href = tagA.getAttribute('href');
    const hrefSplit = href.split('/')
    if (hrefSplit[2] === pathNameSplit[2]) {
      tagA.classList.add('active')
    }
  })
}
// End Sider

// File Pond 
const listFilepondImage = document.querySelectorAll('[filepondImage]');
let filePond = {};
if (listFilepondImage.length > 0) {
  FilePond.registerPlugin(FilePondPluginImagePreview);
  // FilePond.registerPlugin(FilePondPluginImageCrop);`
  FilePond.registerPlugin(FilePondPluginFileValidateType);

  listFilepondImage.forEach((filepondImage) => {
    const file = []
    const imageDefault = filepondImage.getAttribute('image-default')
    if (imageDefault) {
      file.push(imageDefault);
    }
    const imageMultiDefault = filepondImage.getAttribute('image-multi-default')
    if (imageMultiDefault) {
      const images = JSON.parse(imageMultiDefault);
      if (Array.isArray(images)) {
        file.push(...images);
      }
    }
    filePond[filepondImage.name] = FilePond.create(filepondImage, {
      labelIdle: '+',
      files: file,
      // allowImageCrop: true,
      // imageCropAspectRatio: '1:1',
    });
  })
}
// End File Pond

// Button delete
const listBtnDelete = document.querySelectorAll('[button-delete]');
if (listBtnDelete.length > 0) {
  listBtnDelete.forEach((button) => {
    button.addEventListener('click', async (e) => {
      const isConfirm = confirm('Vui lòng xác nhận xóa!');
      if (!isConfirm) {
        return;
      }
      const dataApi = button.getAttribute('data-api');
      fetch(dataApi, {
        method: 'PATCH',

      })
        .then(res => res.json())
        .then(data => {
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            drawNotyf(data.code, data.message);
            window.location.reload();
          }
        })
        .catch(err => {
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    })
  })
}
// End button delete

// Button restore
const listBtnRestore = document.querySelectorAll('[button-restore]');
if (listBtnRestore.length > 0) {
  listBtnRestore.forEach((button) => {
    button.addEventListener('click', async (e) => {
      const isConfirm = confirm('Bạn có chắc chắn muốn khôi phục bản ghi này không?');
      if (!isConfirm) {
        return;
      }
      const dataApi = button.getAttribute('data-api');
      fetch(dataApi, {
        method: 'PATCH',
      })
        .then(res => res.json())
        .then(data => {
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            drawNotyf(data.code, data.message);
            window.location.reload();
          }
        })
        .catch(err => {
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    })
  })
}
// End button restore

// Filter
const listFilter = document.querySelectorAll('[filter]');
if (listFilter.length > 0) {
  const url = new URL(window.location.href)
  const listName = []
  listFilter.forEach((filter) => {
    listName.push(filter.name);
    filter.addEventListener('change', () => {
      const name = filter.name;
      const value = filter.value;
      if (value) {
        url.searchParams.set(name, value);
      }
      else {
        url.searchParams.delete(filter.name);
      }
      window.location.href = url.href;
    })
    // Hiển thị lựa chọn mặc định
    const valueCurent = url.searchParams.get(filter.name);
    if (valueCurent) {
      filter.value = valueCurent;
    }
  })
  // Button reset filter 
  const btnResetFilter = document.querySelector('[button-reset-filter]');
  if (btnResetFilter) {
    btnResetFilter.addEventListener('click', () => {
      const url = new URL(window.location.href);
      listName.forEach((name) => {
        url.searchParams.delete(name);
      })
      window.location.href = url.href;
    })
  }
  // End Button reset filter 
}

// End Filter

// Check All
const checkAll = document.querySelector('[name="check-all"]');
if (checkAll) {
  checkAll.addEventListener('click', () => {
    const listCheck = document.querySelectorAll('[name="check-item"]');
    listCheck.forEach((check) => {
      check.checked = checkAll.checked;
    })
  })
}
// End Check All

// Change Multi 
const changeMulti = document.querySelector('[change-multi]');
if (changeMulti) {
  const select = changeMulti.querySelector("select")
  const button = changeMulti.querySelector("button")
  const dataApi = changeMulti.getAttribute("data-api")
  button.addEventListener("click", async (e) => {
    e.preventDefault();
    const option = select.value;
    const listInputChecked = document.querySelectorAll('[name="check-item"]:checked');
    const listId = [];
    listInputChecked.forEach((input) => {
      listId.push(input.value);
    })
    if (!option) {
      notyf.error("Vui lòng chọn một hành động!");
      return;
    }
    if (listId.length < 1) {
      notyf.error("Vui lòng chọn ít nhất một mục!");
      return;
    }
    dataFinal = {
      option: option,
      listId: listId,
    }
    fetch(dataApi, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dataFinal),
    })
      .then(res => res.json())
      .then(data => {
        if (data.code === "error") {
          notyf.error(data.message);
        }
        if (data.code === "success") {
          drawNotyf(data.code, data.message); // In ra thông báo thành công khi bị load lại trang
          window.location.reload();
        }
      })
  })
}
// End Change Multi

// search
const inputSearch = document.querySelector('[input-search]');
if (inputSearch) {
  const url = new URL(window.location.href);
  inputSearch.addEventListener('keyup', (event) => {
    if (event.code !== "Enter") return;
    const value = event.target.value;
    if (value) {
      url.searchParams.set('keyword', value);
    }
    else {
      url.searchParams.delete('keyword');
    }
    window.location.href = url.href;
  })
  const keyword = url.searchParams.get('keyword');
  const valueCurent = keyword ? keyword.trim().replace(/\s+/g, " ") : "";
  if (valueCurent) {
    inputSearch.value = valueCurent;
  }
}
// end search

// pagination
const selectPagination = document.querySelector('[pagination]');
if (selectPagination) {
  const url = new URL(window.location.href);
  selectPagination.addEventListener('change', () => {
    const value = selectPagination.value;
    if (value) {
      url.searchParams.set('page', value);
    }
    else {
      url.searchParams.delete('page');
    }
    window.location.href = url.href;
  })
  const valueCurent = url.searchParams.get('page');
  if (valueCurent) {
    selectPagination.value = valueCurent;
  }
}
// end pagination

