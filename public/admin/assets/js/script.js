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

// Schedule Section8
const scheduleSection8 = document.querySelector('.section-8 .inner-schedule')
if (scheduleSection8) {
  const buttonCreate = scheduleSection8.querySelector('.inner-schedule-create');
  const boxList = scheduleSection8.querySelector('.inner-schedule-list');
  buttonCreate.addEventListener('click', () => {
    const firstItem = boxList.querySelector('.inner-schedule-item');
    const cloneItem = firstItem.cloneNode(true);
    cloneItem.querySelector('input').value = '';
    // Xử lý lỗi tinyMCE sau khi clone
    /** @type {HTMLElement} */
    const boxBody = cloneItem.querySelector('.inner-schedule-body');
    const id = `mce_${Date.now()}`;
    boxBody.innerHTML = `<textarea textarea-mce id="${id}"></textarea>`
    boxList.appendChild(cloneItem);
    initTinyMCE(`#${id}`) // Khởi tạo lại với ID mới 
  })
  boxList.addEventListener('click', (event) => {
    //Đóng mở item 
    if (event.target.closest('.inner-more')) {
      const item = event.target.closest('.inner-schedule-item');
      if (item.classList.contains('hidden')) {
        item.classList.remove('hidden');
        item.querySelector('.inner-more i').setAttribute("class", "fa-solid fa-angle-up");
      } else {
        item.classList.add('hidden');
        item.querySelector('.inner-more i').setAttribute("class", "fa-solid fa-angle-down");
      }
    }
    //End đóng mở item

    // Xoá item
    if (event.target.closest('.inner-remove')) {
      const item = event.target.closest('.inner-schedule-item');
      const totalItem = boxList.querySelectorAll('.inner-schedule-item').length;
      if (totalItem > 1) {
        item.remove();
      }
    }
    // End xoá item
  })
  // Sort Item Section 8
  new Sortable(boxList, {
    handle: '.inner-move', // handle's class
    animation: 150,
    onStart: function (event) {
      const textarea = event.item.querySelector('[textarea-mce]');
      const id = textarea.id;
      if (textarea && id && tinymce.get(id)) {
        tinymce.get(id).remove();
      }
    },
    onEnd: function (event) {
      const textarea = event.item.querySelector('[textarea-mce]');
      const id = textarea.id;
      if (textarea && id && tinymce.get(id)) {
        initTinyMCE(id); // Khởi tạo lại với ID
      }
    }
  });
  // End Sort Item Section 8
}
// End Schedule Section8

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

// Revenue chart
const drawRevenueChart = (currentDate) => {
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();
  const previousDate = new Date(currentYear, currentMonth - 2, 1); // Lấy ngày 1 tháng trước
  const previousMonth = previousDate.getMonth() + 1;
  const previousYear = previousDate.getFullYear();
  // Tổng số ngày trong tháng 
  const totalDaysCurrent = new Date(currentYear, currentMonth, 0).getDate();
  const totalDaysPrevious = new Date(previousYear, previousMonth, 0).getDate();
  const totalDays = totalDaysCurrent > totalDaysPrevious ? totalDaysCurrent : totalDaysPrevious;

  const arrayDay = [];
  for (let i = 1; i <= totalDays; i++) {
    arrayDay.push(i);
  }

  const dataFinal = {
    currentMonth: currentMonth,
    currentYear: currentYear,
    previousMonth: previousMonth,
    previousYear: previousYear,
    arrayDay: arrayDay,
  }
  fetch(`/${pathAdmin}/dashboard/revenue-chart`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dataFinal),
  })
    .then(res => res.json())
    .then(data => {
      if (data.code === 'error') {
        notyf.error(data.message);
      }
      if (data.code === 'success') {
        const currentChart = Chart.getChart(revenueChart)
        if (currentChart) {
          currentChart.destroy();
        }
        // Tạo mảng dữ liệu cho biểu đồ
        new Chart(revenueChart, {
          type: 'line',
          data: {
            labels: arrayDay,
            datasets: [
              {
                label: `Tháng ${currentMonth}/${currentYear}`,
                data: data.dataCurrentMonth,
                borderColor: '#007bff',
                borderWidth: 1.5,
              },
              {
                label: `Tháng ${previousMonth}/${previousYear}`,
                data: data.dataPreviousMonth,
                borderColor: '#ff002b',
                borderWidth: 1.5,
              }
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom'
              }
            },
            scales: {
              x: {
                title: {
                  display: true,
                  text: 'Ngày',
                }
              },
              y: {
                title: {
                  display: true,
                  text: 'Doanh thu',
                }
              }
            }
          },
        });
      }
    })
}

const revenueChart = document.querySelector('#revenue-chart');
if (revenueChart) {
  const currentDate = new Date();
  drawRevenueChart(currentDate);
  // Bắt sự kiện lọc theo tháng 
  const filterMonth = document.querySelector('[filter-month]');
  filterMonth.addEventListener('change', () => {
    const value = filterMonth.value;
    const currentDate = new Date(value);
    drawRevenueChart(currentDate);
  });
}
// End Revenue chart

// Validate category create form
const categoryCreateForm = document.querySelector('.section-8 #category-create-form');
if (categoryCreateForm) {
  const validator = new JustValidate('#category-create-form');
  validator
    .addField('#categoryName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên danh mục!',
      },
    ])

    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      // 1. Khóa nút và đổi text thành đang xử lý
      btnSubmit.disabled = true;
      btnSubmit.innerText = "Đang xử lý..."

      const categoryName = event.target.categoryName.value;
      const parent = event.target.parent.value;
      const position = event.target.position.value;
      const status = event.target.status.value;
      const avatar = filePond.avatar?.getFile()?.file || null;

      const description = tinymce.get('description').getContent();
      const formData = new FormData();
      formData.append('categoryName', categoryName);
      formData.append('parent', parent);
      formData.append('position', position);
      formData.append('status', status);
      if (avatar) {
        formData.append('avatar', avatar, avatar.name);
      }
      formData.append('description', description);
      console.log('Avatar sent:', avatar);
      fetch(`/${pathAdmin}/category/create`, { // Thay đổi URL thành URL mới
        method: 'POST',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          // 2. Mở lại nút nếu có lỗi
          btnSubmit.disabled = false;
          btnSubmit.innerText = "Tạo mới";
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
            event.target.reset();
            if (filePond.avatar) {
              filePond.avatar.removeFiles();
            }
            if (tinymce.get('description')) {
              tinymce.get('description').setContent('');
            }
            scrollToTopAdmin();
          }
        })
        .catch(err => {
          btnSubmit.disabled = false;
          btnSubmit.innerText = "Tạo mới";
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate category create form

// Validate category edit form
const categoryEditForm = document.querySelector('.section-8 #category-edit-form');
if (categoryEditForm) {
  const validator = new JustValidate('#category-edit-form');
  validator
    .addField('#categoryName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên danh mục!',
      },
    ])

    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang cập nhật...";
      }
      const id = event.target.elements['id'].value;
      const categoryName = event.target.categoryName.value;
      const parent = event.target.parent.value;
      const position = event.target.position.value;
      const status = event.target.status.value;
      const avatar = filePond.avatar?.getFile()?.file || null;

      const description = tinymce.get('description').getContent();

      const formData = new FormData();
      formData.append('categoryName', categoryName);
      formData.append('parent', parent);
      formData.append('position', position);
      formData.append('status', status);
      if (avatar) {
        formData.append('avatar', avatar, avatar.name);
      }
      formData.append('description', description);
      console.log('Avatar sent:', avatar);
      fetch(`/${pathAdmin}/category/edit/${id}`, { // Thay đổi URL thành URL mới
        method: 'PATCH',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate category edit form

// Validate blog edit form
const blogEditForm = document.querySelector('.section-8 #blog-edit-form');
if (blogEditForm) {
  const validator = new JustValidate('#blog-edit-form');
  validator
    .addField('#title', [
      {
        rule: 'required',
        errorMessage: 'Tiêu đề và nội dung không được để trống!',
      },
    ])

    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang lưu...";
      }
      const id = event.target.elements['id'].value;
      const action = event.submitter ? event.submitter.value : 'draft';
      const content = tinymce.get('content').getContent();
      if (!tinymce.get('content').getContent({ format: 'text' }).trim()) {
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerText = "Lưu";
        }
        notyf.error('Tiêu đề và nội dung không được để trống!');
        return;
      }
      const avatar = filePond.avatar?.getFile()?.file || null;
      const formData = new FormData();
      formData.append('title', event.target.title.value);
      formData.append('excerpt', event.target.excerpt.value);
      formData.append('tourId', event.target.tourId.value);
      formData.append('content', content);
      formData.append('action', action);
      if (avatar) {
        formData.append('avatar', avatar, avatar.name);
      }
      fetch(`/${pathAdmin}/blog/edit/${id}`, {
        method: 'PATCH',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Lưu";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            drawNotyf(data.code, data.message); // In ra thông báo thành công khi bị load lại trang
            window.location.href = `/${pathAdmin}/blog/list`;
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Lưu";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate blog edit form


// Validate tour create form
const tourCreateForm = document.querySelector('.section-8 #tour-create-form');
if (tourCreateForm) {
  const validator = new JustValidate('#tour-create-form');
  validator
    .addField('#tourName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên tour!',
      },
    ])

    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang tạo...";
      }
      const tourName = event.target.tourName.value;
      const category = event.target.category.value;
      const position = event.target.position.value;
      const status = event.target.status.value;
      const avatar = filePond.avatar?.getFile()?.file || null;
      const priceAdult = event.target.priceAdult.value;
      const priceChildren = event.target.priceChildren.value;
      const priceBaby = event.target.priceBaby.value;
      const newPriceAdult = event.target.newPriceAdult.value;
      const newPriceChildren = event.target.newPriceChildren.value;
      const newPriceBaby = event.target.newPriceBaby.value;
      const stockAdult = event.target.stockAdult.value;
      const stockChildren = event.target.stockChildren.value;
      const stockBaby = event.target.stockBaby.value;
      const locations = [];
      const time = event.target.time.value;
      const vihicle = event.target.vehicle.value;
      const departureDate = event.target.departureDate.value;
      const information = tinymce.get('information').getContent();
      const schedule = [];
      // location
      const listLocationChecked = document.querySelectorAll('input[name="locations"]:checked');
      listLocationChecked.forEach((location) => {
        locations.push(location.value);
      });
      // end location
      // schedule
      const listSchedule = document.querySelectorAll('.section-8 .inner-schedule-list .inner-schedule-item');
      listSchedule.forEach((item) => {
        const inputTitle = item.querySelector('.inner-schedule-head input');
        const title = inputTitle ? inputTitle.value : '';
        const textarea = item.querySelector('[textarea-mce]');
        const id = textarea ? textarea.id : '';
        const content = id && tinymce.get(id) ? tinymce.get(id).getContent() : '';
        schedule.push({
          title: title,
          content: content,
        });
      })
      // schedule
      const formData = new FormData();
      formData.append('tourName', tourName);
      formData.append('category', category);
      formData.append('position', position);
      formData.append('status', status);
      if (avatar) {
        formData.append('avatar', avatar, avatar.name || 'image.png');
      }
      if (filePond.images?.getFiles()) {
        for (const item of filePond.images.getFiles()) {
          formData.append('images', item.file);
        }
      }
      formData.append('priceAdult', priceAdult);
      formData.append('priceChildren', priceChildren);
      formData.append('priceBaby', priceBaby);
      formData.append('newPriceAdult', newPriceAdult);
      formData.append('newPriceChildren', newPriceChildren);
      formData.append('newPriceBaby', newPriceBaby);
      formData.append('stockAdult', stockAdult);
      formData.append('stockChildren', stockChildren);
      formData.append('stockBaby', stockBaby);
      formData.append('location', JSON.stringify(locations));
      formData.append('time', time);
      formData.append('vihicle', vihicle);
      formData.append('departureDate', departureDate);
      formData.append('information', information);
      formData.append('schedule', JSON.stringify(schedule));
      fetch(`/${pathAdmin}/tour/create`, { // Thay đổi URL thành URL mới
        method: 'POST',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Tạo mới";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
            // Làm sạch toàn bộ form ngay lập tức (không cần reload trang)
            event.target.reset();
            if (filePond.avatar) {
              filePond.avatar.removeFiles();
            }
            if (filePond.images) {
              filePond.images.removeFiles();
            }
            if (tinymce.get('information')) {
              tinymce.get('information').setContent('');
            }
            const scheduleTextareas = document.querySelectorAll('.section-8 .inner-schedule-list [textarea-mce]');
            scheduleTextareas.forEach(textarea => {
              if (textarea.id && tinymce.get(textarea.id)) {
                tinymce.get(textarea.id).setContent('');
              }
            });
            scrollToTopAdmin();
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Tạo mới";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    })
}
// End validate tour create form


// Validate tour edit form
const tourEditForm = document.querySelector('.section-8 #tour-edit-form');
if (tourEditForm) {
  const validator = new JustValidate('#tour-edit-form');
  validator
    .addField('#tourName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên tour!',
      },
    ])

    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang lưu...";
      }
      const id = event.target.elements['id'].value;
      const tourName = event.target.tourName.value;
      const category = event.target.category.value;
      const position = event.target.position.value;
      const status = event.target.status.value;
      const avatar = filePond.avatar?.getFile()?.file || null;
      const priceAdult = event.target.priceAdult.value;
      const priceChildren = event.target.priceChildren.value;
      const priceBaby = event.target.priceBaby.value;
      const newPriceAdult = event.target.newPriceAdult.value;
      const newPriceChildren = event.target.newPriceChildren.value;
      const newPriceBaby = event.target.newPriceBaby.value;
      const stockAdult = event.target.stockAdult.value;
      const stockChildren = event.target.stockChildren.value;
      const stockBaby = event.target.stockBaby.value;
      const locations = [];
      const time = event.target.time.value;
      const vihicle = event.target.vehicle.value;
      const departureDate = event.target.departureDate.value;
      const information = tinymce.get('information').getContent();
      const schedule = [];
      // location
      const listLocationChecked = document.querySelectorAll('input[name="locations"]:checked');
      listLocationChecked.forEach((location) => {
        locations.push(location.value);
      });
      // end location
      // schedule
      const listSchedule = document.querySelectorAll('.section-8 .inner-schedule-list .inner-schedule-item');
      listSchedule.forEach((item) => {
        const inputTitle = item.querySelector('.inner-schedule-head input');
        const title = inputTitle ? inputTitle.value : '';
        const textarea = item.querySelector('[textarea-mce]');
        const id = textarea ? textarea.id : '';
        const content = id && tinymce.get(id) ? tinymce.get(id).getContent() : '';
        schedule.push({
          title: title,
          content: content,
        });
      })
      // schedule
      const formData = new FormData();
      formData.append('tourName', tourName);
      formData.append('category', category);
      formData.append('position', position);
      formData.append('status', status);
      if (avatar) {
        formData.append('avatar', avatar, avatar.name || 'image.png');
      }
      if (filePond.images?.getFiles()) {
        for (const item of filePond.images.getFiles()) {
          formData.append('images', item.file);
        }
      }
      formData.append('priceAdult', priceAdult);
      formData.append('priceChildren', priceChildren);
      formData.append('priceBaby', priceBaby);
      formData.append('newPriceAdult', newPriceAdult);
      formData.append('newPriceChildren', newPriceChildren);
      formData.append('newPriceBaby', newPriceBaby);
      formData.append('stockAdult', stockAdult);
      formData.append('stockChildren', stockChildren);
      formData.append('stockBaby', stockBaby);
      formData.append('location', JSON.stringify(locations));
      formData.append('time', time);
      formData.append('vihicle', vihicle);
      formData.append('departureDate', departureDate);
      formData.append('information', information);
      formData.append('schedule', JSON.stringify(schedule));
      fetch(`/${pathAdmin}/tour/edit/${id}`, { // Thay đổi URL thành URL mới
        method: 'PATCH',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    })
}
// End validate tour edit form


// Validate order edit form
const orderEditForm = document.querySelector('.section-8 #order-edit-form');
if (orderEditForm) {
  const validator = new JustValidate('#order-edit-form');
  validator
    .addField('#fullName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên khách hàng!',
      },
    ])
    .addField('#phone', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập số điện thoại!',
      },
    ])
    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      btnSubmit.disabled = true;
      btnSubmit.innerText = "Đang xử lý..."

      const api = orderEditForm.getAttribute('data-api');
      const fullName = event.target.elements.fullName.value;
      const phone = event.target.elements.phone.value;
      const note = event.target.elements.note.value;
      const paymentMethod = event.target.elements.paymentMethod.value;
      const status = event.target.elements.status.value;

      const dataFinal = {
        fullName,
        phone,
        note,
        paymentMethod,
        status
      }

      fetch(api, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataFinal)
      })
        .then(res => res.json())
        .then(data => {
          btnSubmit.disabled = false;
          btnSubmit.innerText = "Cập nhật";
          if (data.code == "success") {
            drawNotyf(data.code, data.message); // In ra thông báo thành công khi bị load lại trang 
            window.location.reload();
          } else {
            notyf.error(data.message);
          }
        })
        .catch(err => {
          btnSubmit.disabled = false;
          btnSubmit.innerText = "Cập nhật";
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    })
}
// End validate order edit form

// Validate user edit form
const userEditForm = document.querySelector('.section-8 #user-edit-form');
if (userEditForm) {
  const validator = new JustValidate('#user-edit-form');
  validator
    .addField('#fullName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập họ và tên khách hàng!',
      },
    ])
    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      btnSubmit.disabled = true;
      btnSubmit.innerText = "Đang xử lý...";

      const api = userEditForm.getAttribute('data-api');
      const fullName = event.target.elements.fullName.value;
      const phone = event.target.elements.phone ? event.target.elements.phone.value : "";
      const status = event.target.elements.status.value;

      const dataFinal = {
        fullName,
        phone,
        status,
      };

      fetch(api, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataFinal),
      })
        .then(res => res.json())
        .then(data => {
          btnSubmit.disabled = false;
          btnSubmit.innerText = "Cập nhật";
          if (data.code == "success") {
            notyf.success(data.message);
          } else {
            notyf.error(data.message);
          }
        })
        .catch(err => {
          btnSubmit.disabled = false;
          btnSubmit.innerText = "Cập nhật";
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate user edit form



// Validate setting website info form
const settingWebsiteInfoForm = document.querySelector('.section-8 #setting-website-info-form');
if (settingWebsiteInfoForm) {
  const trackPondState = (pond, selector) => {
    const inputEl = settingWebsiteInfoForm.querySelector(selector);
    const defaultUrl = inputEl ? (inputEl.getAttribute('image-default') || '') : '';
    const state = { defaultUrl, touched: false };
    if (!pond) return state;

    pond.on('removefile', () => {
      state.touched = true;
    });
    pond.on('addfile', (err, fileItem) => {
      if (!err && fileItem && (!defaultUrl || fileItem.source !== defaultUrl)) {
        state.touched = true;
      }
    });
    return state;
  };

  const logoState = trackPondState(filePond.logo, '#logo');
  const faviconState = trackPondState(filePond.favicon, '#favicon');

  const validator = new JustValidate('#setting-website-info-form');
  validator
    .addField('#nameWebsite', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên website!',
      },
    ])
    .addField('#phone', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập số điện thoại!',
      },
      {
        rule: 'customRegexp',
        value: /^(0|\+?84)[35789]\d{8}$/,
        errorMessage: 'Số điện thoại chưa đúng định dạng Việt Nam!',
      },
    ])
    .addField('#email', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập email!',
      },
      {
        rule: 'email',
        errorMessage: 'Email chưa đúng định dạng!',
      }
    ])
    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang lưu...";
      }
      const nameWebsite = event.target.nameWebsite.value;
      const phone = event.target.phone.value;
      const email = event.target.email.value;
      const address = event.target.address.value;
      const titleSection4 = event.target.titleSection4 ? event.target.titleSection4.value : "";
      const categoryIdSection4 = event.target.categoryIdSection4.value;
      const titleSection6 = event.target.titleSection6 ? event.target.titleSection6.value : "";
      const categoryIdSection6 = event.target.categoryIdSection6.value;

      const logoItem = filePond.logo?.getFile() || null;
      const faviconItem = filePond.favicon?.getFile() || null;
      const isNewLogo = Boolean(logoItem?.file && (logoState.touched || !logoState.defaultUrl || logoItem.source !== logoState.defaultUrl));
      const isNewFavicon = Boolean(faviconItem?.file && (faviconState.touched || !faviconState.defaultUrl || faviconItem.source !== faviconState.defaultUrl));
      const shouldRemoveLogo = Boolean(!logoItem && logoState.defaultUrl && logoState.touched);
      const shouldRemoveFavicon = Boolean(!faviconItem && faviconState.defaultUrl && faviconState.touched);

      const formData = new FormData();
      formData.append('nameWebsite', nameWebsite);
      formData.append('phone', phone);
      formData.append('email', email);
      formData.append('address', address);
      formData.append('titleSection4', titleSection4);
      formData.append('categoryIdSection4', categoryIdSection4);
      formData.append('titleSection6', titleSection6);
      formData.append('categoryIdSection6', categoryIdSection6);
      if (isNewLogo) {
        formData.append('logo', logoItem.file, logoItem.file.name || 'logo.png');
      } else if (shouldRemoveLogo) {
        formData.append('removeLogo', '1');
      }
      if (isNewFavicon) {
        formData.append('favicon', faviconItem.file, faviconItem.file.name || 'favicon.png');
      } else if (shouldRemoveFavicon) {
        formData.append('removeFavicon', '1');
      }

      fetch(`/${pathAdmin}/setting/website-info`, {
        method: 'PATCH',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            if (shouldRemoveLogo) {
              logoState.defaultUrl = '';
              logoState.touched = false;
            }
            if (shouldRemoveFavicon) {
              faviconState.defaultUrl = '';
              faviconState.touched = false;
            }
            notyf.success(data.message);
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate setting website info form


// Validate setting account admin create form
const settingAccountAdminCreateForm = document.querySelector('.section-8 #setting-account-admin-create-form');
if (settingAccountAdminCreateForm) {
  const validator = new JustValidate('#setting-account-admin-create-form');
  validator
    .addField('#fullName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên!',
      },
    ])
    .addField('#phone', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập số điện thoại!',
      },
      {
        rule: 'customRegexp',
        value: /^(0|\+?84)[35789]\d{8}$/,
        errorMessage: 'Số điện thoại chưa đúng định dạng Việt Nam!',
      },
    ])
    .addField('#email', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập email!',
      },
      {
        rule: 'email',
        errorMessage: 'Email chưa đúng định dạng!',
      }
    ])
    .addField('#role', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập nhóm quyền!',
      },
    ])
    .addField('#passWord', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập mật khẩu!',
      },
      {
        rule: 'strongPassword',
        errorMessage: (value) => {
          let html = ``;
          if (value.length < 8) {
            html += `<div>Mật khẩu tối thiểu 8 ký tự!</div>`
          }
          if (!/[0-9]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ số!</div>`
          }
          if (!/[a-z]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ viết thường!</div>`
          }
          if (!/[A-Z]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ viết hoa!</div>`
          }
          if (!/[^A-Za-z0-9]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ký tự đặc biệt!</div>`
          }
          return html
        }
      }
    ])
    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang tạo...";
      }
      const fullName = event.target.fullName.value;
      const email = event.target.email.value;
      const phone = event.target.phone.value;
      const role = event.target.role.value;
      const positionCompany = event.target.positionCompany.value;
      const status = event.target.status.value;
      const passWord = event.target.passWord.value;
      const avatar = filePond.avatar?.getFile()?.file || null;

      const formData = new FormData();
      formData.append('fullName', fullName);
      formData.append('email', email);
      formData.append('phone', phone);
      formData.append('role', role);
      formData.append('positionCompany', positionCompany);
      formData.append('status', status);
      formData.append('passWord', passWord);
      if (avatar) {
        formData.append('avatar', avatar);
      }
      fetch(`/${pathAdmin}/setting/account-admin/create`, {
        method: 'POST',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Tạo mới";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
            event.target.reset();
            if (filePond.avatar) {
              filePond.avatar.removeFiles();
            }
            scrollToTopAdmin();
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Tạo mới";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate setting account admin create form

// Validate setting account admin edit form
const settingAccountAdminEditForm = document.querySelector('.section-8 #setting-account-admin-edit-form');
if (settingAccountAdminEditForm) {
  const validator = new JustValidate('#setting-account-admin-edit-form');
  validator
    .addField('#fullName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên!',
      },
    ])
    .addField('#phone', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập số điện thoại!',
      },
      {
        rule: 'customRegexp',
        value: /^(0|\+?84)[35789]\d{8}$/,
        errorMessage: 'Số điện thoại chưa đúng định dạng Việt Nam!',
      },
    ])
    .addField('#email', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập email!',
      },
      {
        rule: 'email',
        errorMessage: 'Email chưa đúng định dạng!',
      }
    ])
    .addField('#role', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập nhóm quyền!',
      },
    ])
    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang lưu...";
      }
      const id = event.target.elements['id'].value;
      const fullName = event.target.fullName.value;
      const email = event.target.email.value;
      const phone = event.target.phone.value;
      const role = event.target.role.value;
      const positionCompany = event.target.positionCompany.value;
      const status = event.target.status.value;
      const avatar = filePond.avatar?.getFile()?.file || null;

      const formData = new FormData();
      formData.append('fullName', fullName);
      formData.append('email', email);
      formData.append('phone', phone);
      formData.append('role', role);
      formData.append('positionCompany', positionCompany);
      formData.append('status', status);
      if (avatar) {
        formData.append('avatar', avatar, avatar.name || 'image.png');
      }
      fetch(`/${pathAdmin}/setting/account-admin/edit/${id}`, {
        method: 'PATCH',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate setting account admin edit form

// Validate setting account admin change password form
const settingAccountAdminChangePasswordForm = document.querySelector('.section-8 #setting-account-admin-change-password-form');
if (settingAccountAdminChangePasswordForm) {
  const validator = new JustValidate('#setting-account-admin-change-password-form');
  validator
    .addField('#passWord', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập mật khẩu!',
      },
      {
        rule: 'strongPassword',
        errorMessage: (value) => {
          let html = ``;
          if (value.length < 8) {
            html += `<div>Mật khẩu tối thiểu 8 ký tự!</div>`
          }
          if (!/[0-9]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ số!</div>`
          }
          if (!/[a-z]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ viết thường!</div>`
          }
          if (!/[A-Z]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ viết hoa!</div>`
          }
          if (!/[^A-Za-z0-9]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ký tự đặc biệt!</div>`
          }
          return html
        }
      }
    ])
    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang lưu...";
      }
      const id = event.target.elements['id'].value;
      const passWord = event.target.passWord.value;
      const dataFinal = {
        passWord,
      }
      fetch(`/${pathAdmin}/setting/account-admin/change-password/${id}`, {
        method: 'PATCH',
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataFinal),
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate setting account admin change password form


// Validate setting role create form
const roleCreateForm = document.querySelector('.section-8 #setting-role-create-form');
if (roleCreateForm) {
  const validator = new JustValidate('#setting-role-create-form');
  validator
    .addField('#roleName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên nhóm quyền!',
      },
    ])

    .onSuccess((event) => {
      const roleName = event.target.roleName.value;
      const description = event.target.description.value;
      const rolePermissions = [];
      const listRolePermissionsChecked = document.querySelectorAll('input[name="rolePermissions"]:checked');
      listRolePermissionsChecked.forEach((permission) => {
        rolePermissions.push(permission.value);
      });
      const dataFinal = {
        roleName,
        description,
        rolePermissions,
      }
      fetch(`/${pathAdmin}/setting/role/create`, {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataFinal),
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
    });
}
// End validate setting role create form

// Validate setting role edit form
const roleEditForm = document.querySelector('.section-8 #setting-role-edit-form');
if (roleEditForm) {
  const validator = new JustValidate('#setting-role-edit-form');
  validator
    .addField('#roleName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên nhóm quyền!',
      },
    ])

    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang lưu...";
      }
      const id = event.target.elements['id'].value;
      const roleName = event.target.roleName.value;
      const description = event.target.description.value;
      const rolePermissions = [];
      const listRolePermissionsChecked = document.querySelectorAll('input[name="rolePermissions"]:checked');
      listRolePermissionsChecked.forEach((permission) => {
        rolePermissions.push(permission.value);
      });
      const dataFinal = {
        roleName,
        description,
        rolePermissions,
      }
      fetch(`/${pathAdmin}/setting/role/edit/${id}`, {
        method: 'PATCH',
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataFinal),
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate setting role edit form


// Validate profile edit form
const profileEditForm = document.querySelector('.section-8 #profile-edit-form');
if (profileEditForm) {
  const validator = new JustValidate('#profile-edit-form');
  validator
    .addField('#fullName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập họ tên!',
      },
    ])
    .addField('#email', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập email!',
      },
      {
        rule: 'email',
        errorMessage: 'Email không hợp lệ!',
      }
    ])
    .addField('#phone', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập số điện thoại!',
      },
      {
        rule: 'customRegexp',
        value: /^(0|\+?84)[35789]\d{8}$/,
        errorMessage: 'Số điện thoại chưa đúng định dạng Việt Nam!',
      },
    ])
    .onSuccess((event) => {
      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang lưu...";
      }
      const fullName = event.target.fullName.value;
      const email = event.target.email.value;
      const phone = event.target.phone.value;
      const avatar = filePond.avatar?.getFile()?.file || null;
      const formData = new FormData();
      formData.append('fullName', fullName);
      formData.append('email', email);
      formData.append('phone', phone);
      if (avatar) {
        formData.append('avatar', avatar, avatar.name || 'image.png');
      }
      fetch(`/${pathAdmin}/profile/edit`, {
        method: 'PATCH',
        body: formData,
      })
        .then(res => res.json())
        .then(data => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          if (data.code === 'error') {
            notyf.error(data.message);
          }
          if (data.code === 'success') {
            notyf.success(data.message);
          }
        })
        .catch(err => {
          if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Cập nhật";
          }
          notyf.error("Có lỗi xảy ra, vui lòng thử lại!");
        });
    });
}
// End validate profile edit form



// Validate profile change password form
const changePasswordForm = document.querySelector('#profile-change-password-form');
if (changePasswordForm) {
  const validator = new JustValidate('#profile-change-password-form');
  validator
    .addField('#password', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập mật khẩu!',
      },
      {
        rule: 'strongPassword',
        errorMessage: (value) => {
          let html = ``;
          if (value.length < 8) {
            html += `<div>Mật khẩu tối thiểu 8 ký tự!</div>`
          }
          if (!/[0-9]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ số!</div>`
          }
          if (!/[a-z]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ viết thường!</div>`
          }
          if (!/[A-Z]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ít nhất 1 chữ viết hoa!</div>`
          }
          if (!/[^A-Za-z0-9]/.test(value)) {
            html += `<div>Mật khẩu phải chứa ký tự đặc biệt!</div>`
          }
          return html
        }
      }
    ])
    .addField('#confirmPassword', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập mật khẩu!',
      },
      {
        validator: (value, fields) => {
          if (fields['#password'] && fields['#password'].elem) {
            const passwordValue = fields['#password'].elem.value;
            return value === passwordValue;
          }
          return true;
        },
        errorMessage: 'Mật khẩu xác nhận không trùng khớp!',
      }
    ])
    .onSuccess((event) => {
      const passWord = event.target.password.value;
      const finalData = {
        passWord: passWord,
      }
      fetch(`/${pathAdmin}/account/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(finalData),
      })
        .then(res => res.json())
        .then(data => {
          if (data.code === 'error') {
            notyf.error(data.message); // In ra thông báo lỗi khi ko bị load lại trang
          }
          if (data.code === 'success') {
            notyf.success(data.message);
            event.target.reset();
          }
        })
    });
}
// End validate profile change password form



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


// Price suggest (tour create/edit)
const priceSuggest = document.querySelector('[price-suggest]');
if (priceSuggest) {
  const form = priceSuggest.closest('form');
  const empty = priceSuggest.querySelector('.inner-suggest-empty');
  const result = priceSuggest.querySelector('.inner-suggest-result');
  const tbody = priceSuggest.querySelector('tbody');
  const loading = priceSuggest.querySelector('.inner-suggest-loading');
  const money = (n) => n.toLocaleString('vi-VN') + 'đ';
  let suggested = null;
  let timer = null;
  let requestId = 0;  // chỉ hiển thị kết quả của lần chọn mới nhất

  const setLoading = (on) => {
    loading.hidden = !on;
    result.classList.toggle('is-loading', on);
  };

  const showEmpty = (text) => {
    empty.textContent = text;
    empty.hidden = false;
    result.hidden = true;
    suggested = null;
  };

  const load = () => {
    const locations = [...priceSuggest.querySelectorAll('input[name="suggestLocations"]:checked')].map(i => i.value);
    const time = priceSuggest.querySelector('input[name="suggestTime"]:checked').value;
    const id = ++requestId;
    if (!locations.length) {
      setLoading(false);
      showEmpty('Chọn địa điểm và thời gian để xem gợi ý.');
      return;
    }
    const params = new URLSearchParams({ locations: locations.join(','), time });
    setLoading(true);
    fetch(`/${pathAdmin}/tour/price-suggest?${params}`)
      .then(res => res.json())
      .then(data => {
        if (id !== requestId) return;
        if (data.code === 'error') return showEmpty(data.message);
        if (!data.stats) return showEmpty('Chưa có dữ liệu giá thị trường cho tour này.');

        suggested = data.suggestedPrice;
        const s = data.stats;
        priceSuggest.querySelector('.inner-suggest-price').textContent = ' ' + money(suggested);
        priceSuggest.querySelector('.inner-suggest-range').textContent =
          `Khoảng phổ biến: ${money(s.p25)} – ${money(s.p75)} · thấp nhất ${money(s.min)} · cao nhất ${money(s.max)}`;
        priceSuggest.querySelector('.inner-suggest-basis').textContent =
          `Tính từ ${s.count} tour ${data.basisText}${data.duration.days ? '' : ' (chưa chọn thời gian)'}.`
          + (data.allFlown ? ' Các tour này đều khởi hành từ xa, giá có thể gồm vé máy bay nên cao hơn tour đường bộ.'
            : data.flownCount ? ` Không tính ${data.flownCount} tour khởi hành từ xa (giá thường gồm vé máy bay).` : '');
        priceSuggest.querySelector('.inner-suggest-toggle').textContent = `Xem ${data.tours.length} tour đối thủ`;

        const stale = priceSuggest.querySelector('.inner-suggest-stale');
        stale.textContent = `Dữ liệu giá đã cũ: ${data.staleCount}/${s.count} tour cập nhật hơn 7 ngày trước.`;
        stale.hidden = !data.staleCount;

        tbody.replaceChildren(...data.tours.map(t => {
          const tr = document.createElement('tr');
          if (t.sameDuration) tr.classList.add('is-same');
          const name = document.createElement(/^https?:\/\//.test(t.url) ? 'a' : 'span');
          name.textContent = t.tour_name;  // dữ liệu thu thập từ web ngoài: chỉ gán text, không gán HTML
          if (name.tagName === 'A') { name.href = t.url; name.target = '_blank'; name.rel = 'noopener'; }
          const cells = [
            t.source,
            name,
            t.duration_days ? `${t.duration_days}N${t.duration_nights ?? ''}${t.duration_nights != null ? 'Đ' : ''}` : '—',
            [t.departure_city, t.departure_date].filter(Boolean).join(' · ') || '—',
            money(t.price_adult) + (t.original_price ? ` (gốc ${money(t.original_price)})` : ''),
            new Date(t.scraped_at).toLocaleDateString('vi-VN'),
          ];
          cells.forEach(c => { const td = document.createElement('td'); td.append(c); tr.append(td); });
          return tr;
        }));
        empty.hidden = true;
        result.hidden = false;
      })
      .catch(() => { if (id === requestId) showEmpty('Không lấy được gợi ý giá!'); })
      .finally(() => { if (id === requestId) setLoading(false); });
  };

  const schedule = () => { clearTimeout(timer); setLoading(true); timer = setTimeout(load, 400); };
  priceSuggest.addEventListener('change', schedule);
  priceSuggest.querySelector('.inner-suggest-apply').addEventListener('click', () => {
    if (suggested) form.newPriceAdult.value = suggested;
  });
  // trang sửa tour: điền sẵn theo tour đang sửa
  form.querySelectorAll('input[name="locations"]:checked').forEach(i => {
    priceSuggest.querySelector(`input[name="suggestLocations"][value="${i.value}"]`).checked = true;
  });
  const current = [...priceSuggest.querySelectorAll('input[name="suggestTime"]')].find(i => i.value === form.time.value.trim());
  if (current) current.checked = true;
  load();
}
// End price suggest
