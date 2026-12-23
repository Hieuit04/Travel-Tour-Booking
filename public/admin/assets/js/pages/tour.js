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

// Chặn nhập chữ, dấu âm, dấu thập phân trên các ô số của form tour
document
  .querySelectorAll('#tour-create-form input[type="number"], #tour-edit-form input[type="number"]')
  .forEach((input) => {
    input.addEventListener('keydown', (event) => {
      if (['e', 'E', '+', '-', '.', ','].includes(event.key)) {
        event.preventDefault();
      }
    });
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '');
    });
  });

const addTourValidationRules = (validator) => {
  validator
    .addField('#tourName', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập tên tour!',
      },
    ])
    .addField('#category', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng chọn danh mục!',
      },
    ])
    .addField('#position', [
      {
        rule: 'integer',
        errorMessage: 'Vị trí phải là số nguyên!',
      },
      {
        rule: 'minNumber',
        value: 1,
        errorMessage: 'Vị trí phải lớn hơn hoặc bằng 1!',
      },
    ])
    .addField('#status', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng chọn trạng thái!',
      },
    ])
    .addField('#newPriceAdult', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập giá mới người lớn!',
      },
      {
        rule: 'integer',
        errorMessage: 'Giá mới người lớn phải là số nguyên!',
      },
      {
        rule: 'minNumber',
        value: 1,
        errorMessage: 'Giá mới người lớn phải lớn hơn 0!',
      },
    ])
    .addField('#stockAdult', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập số chỗ người lớn!',
      },
      {
        rule: 'integer',
        errorMessage: 'Số chỗ người lớn phải là số nguyên!',
      },
      {
        rule: 'minNumber',
        value: 1,
        errorMessage: 'Số chỗ người lớn phải lớn hơn hoặc bằng 1!',
      },
    ])
    .addField('#departureDate', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng chọn ngày khởi hành!',
      },
    ])
    .addField('#time', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập thời gian tour!',
      },
    ])
    .addField('#vehicle', [
      {
        rule: 'required',
        errorMessage: 'Vui lòng nhập phương tiện!',
      },
    ]);

  const optionalNonNegativeFields = [
    ['#priceAdult', 'Giá cũ người lớn'],
    ['#priceChildren', 'Giá cũ trẻ em'],
    ['#newPriceChildren', 'Giá mới trẻ em'],
    ['#stockChildren', 'Số chỗ trẻ em'],
  ];

  for (const [selector, label] of optionalNonNegativeFields) {
    validator.addField(selector, [
      {
        rule: 'integer',
        errorMessage: `${label} phải là số nguyên!`,
      },
      {
        rule: 'minNumber',
        value: 0,
        errorMessage: `${label} không được là số âm!`,
      },
    ]);
  }
};

// Validate tour create form
const tourCreateForm = document.querySelector('.section-8 #tour-create-form');
if (tourCreateForm) {
  const validator = new JustValidate('#tour-create-form');
  addTourValidationRules(validator);
  validator
    .onSuccess((event) => {
      const avatar = filePond.avatar?.getFile()?.file || null;
      const status = event.target.status.value;
      const listLocationChecked = document.querySelectorAll('input[name="locations"]:checked');
      if (listLocationChecked.length === 0) {
        notyf.error('Vui lòng chọn ít nhất 1 nơi khởi hành!');
        return;
      }
      if (status === 'active' && !avatar) {
        notyf.error('Vui lòng chọn ảnh đại diện!');
        return;
      }

      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang tạo...";
      }
      const tourName = event.target.tourName.value;
      const category = event.target.category.value;
      const position = event.target.position.value;
      const priceAdult = event.target.priceAdult.value;
      const priceChildren = event.target.priceChildren.value;
      const newPriceAdult = event.target.newPriceAdult.value;
      const newPriceChildren = event.target.newPriceChildren.value;
      const stockAdult = event.target.stockAdult.value;
      const stockChildren = event.target.stockChildren.value;
      const locations = [];
      const time = event.target.time.value;
      const vihicle = event.target.vehicle.value;
      const departureDate = event.target.departureDate.value;
      const information = tinymce.get('information').getContent();
      const schedule = [];
      // location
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
      const imageFiles = filePond.images?.getFiles() || [];
      for (const item of imageFiles) {
        formData.append('images', item.file, item.file.name || 'image.png');
      }
      formData.append('priceAdult', priceAdult);
      formData.append('priceChildren', priceChildren);
      formData.append('newPriceAdult', newPriceAdult);
      formData.append('newPriceChildren', newPriceChildren);
      formData.append('stockAdult', stockAdult);
      formData.append('stockChildren', stockChildren);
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
  addTourValidationRules(validator);
  validator
    .onSuccess((event) => {
      const avatar = filePond.avatar?.getFile()?.file || null;
      const status = event.target.status.value;
      const listLocationChecked = document.querySelectorAll('input[name="locations"]:checked');
      if (listLocationChecked.length === 0) {
        notyf.error('Vui lòng chọn ít nhất 1 nơi khởi hành!');
        return;
      }
      if (status === 'active' && !avatar) {
        notyf.error('Vui lòng chọn ảnh đại diện!');
        return;
      }

      const btnSubmit = event.target.querySelector('button[type="submit"]');
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerText = "Đang lưu...";
      }
      const id = event.target.elements['id'].value;
      const tourName = event.target.tourName.value;
      const category = event.target.category.value;
      const position = event.target.position.value;
      const priceAdult = event.target.priceAdult.value;
      const priceChildren = event.target.priceChildren.value;
      const newPriceAdult = event.target.newPriceAdult.value;
      const newPriceChildren = event.target.newPriceChildren.value;
      const stockAdult = event.target.stockAdult.value;
      const stockChildren = event.target.stockChildren.value;
      const locations = [];
      const time = event.target.time.value;
      const vihicle = event.target.vehicle.value;
      const departureDate = event.target.departureDate.value;
      const information = tinymce.get('information').getContent();
      const schedule = [];
      // location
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
      } else {
        formData.append('removeAvatar', 'true');
      }
      const imageFiles = filePond.images?.getFiles() || [];
      if (imageFiles.length > 0) {
        for (const item of imageFiles) {
          formData.append('images', item.file, item.file.name || 'image.png');
        }
      } else {
        formData.append('removeImages', 'true');
      }
      formData.append('priceAdult', priceAdult);
      formData.append('priceChildren', priceChildren);
      formData.append('newPriceAdult', newPriceAdult);
      formData.append('newPriceChildren', newPriceChildren);
      formData.append('stockAdult', stockAdult);
      formData.append('stockChildren', stockChildren);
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
