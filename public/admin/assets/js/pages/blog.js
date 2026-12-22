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
