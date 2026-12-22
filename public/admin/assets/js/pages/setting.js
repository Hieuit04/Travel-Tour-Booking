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
