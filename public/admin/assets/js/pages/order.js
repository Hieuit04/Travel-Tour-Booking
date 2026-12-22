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
