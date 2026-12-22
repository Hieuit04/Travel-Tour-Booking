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
