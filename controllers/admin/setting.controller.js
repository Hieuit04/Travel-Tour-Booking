const { sendToQueue } = require('../../configs/queue.config');
const SettingWebsiteInfo = require('../../models/setting-website-info.model');
const { permissionList } = require('../../configs/variable.config');
const bcrypt = require('bcryptjs');
const Role = require('../../models/role.model');
const slugify = require('slugify');
const AccountAdmin = require('../../models/accounts-admin.model');
const Category = require('../../models/category.model');
const { checkPermission } = require('../../helpers/permission.helper');
const buildCategoryTree = require('../../helpers/categoryTree.helper');

module.exports.list = async (req, res) => {

  res.render('admin/pages/setting-list', {
    pageTitle: 'Cài đặt chung',
  });
};

module.exports.websiteInfo = async (req, res) => {
  const settingWebsiteInfo = await SettingWebsiteInfo.findOne({})
  const categoryList = await Category.find({
    deleted: false,
  });
  const categoryTree = buildCategoryTree(categoryList, "");
  res.render('admin/pages/setting-website-info', {
    pageTitle: 'Thông tin website',
    settingWebsiteInfo: settingWebsiteInfo,
    categoryTree: categoryTree,
  });
};

module.exports.websiteInfoPatch = async (req, res) => {
  try {
    const logoPath = (req.files && req.files.logo && req.files.logo.length > 0) ? req.files.logo[0].id : null;
    const faviconPath = (req.files && req.files.favicon && req.files.favicon.length > 0) ? req.files.favicon[0].id : null;

    const removeLogo = req.body.removeLogo === "1" && !logoPath;
    const removeFavicon = req.body.removeFavicon === "1" && !faviconPath;

    const updateData = {
      nameWebsite: req.body.nameWebsite || "",
      phone: req.body.phone || "",
      email: req.body.email || "",
      address: req.body.address || "",
      titleSection4: req.body.titleSection4 || "",
      categoryIdSection4: req.body.categoryIdSection4 || "",
      titleSection6: req.body.titleSection6 || "",
      categoryIdSection6: req.body.categoryIdSection6 || "",
    };
    if (removeLogo) updateData.logo = "";
    if (removeFavicon) updateData.favicon = "";

    const record = await SettingWebsiteInfo.findOneAndUpdate({}, updateData, { upsert: true, new: true });

    const filesToUpload = [];
    if (logoPath) {
      filesToUpload.push({ field: "logo", fileId: logoPath, folder: "website-info" });
    }
    if (faviconPath) {
      filesToUpload.push({ field: "favicon", fileId: faviconPath, folder: "website-info" });
    }

    if (filesToUpload.length > 0) {
      await sendToQueue("media_upload_queue", {
        model: "SettingWebsiteInfo",
        id: record.id,
        files: filesToUpload,
      });
    }

    res.json({
      code: "success",
      message: filesToUpload.length > 0
        ? "Thông tin Website đã được cập nhật thành công! Hình ảnh đang được tải lên máy chủ ngầm."
        : "Thông tin Website đã được cập nhật thành công!",
    });
  } catch (error) {
    console.log(error);
    res.json({
      code: "error",
      message: "Cập nhật thông tin Website thất bại!",
    });
  }
};

module.exports.accountAdminList = async (req, res) => {
  const find = {
    deleted: false,
  }
  // Lọc theo trạng thái
  if (req.query.status) {
    find.status = req.query.status;
  }
  // End Lọc theo trạng thái
  // Lọc theo nhóm quyền
  if (req.query.role) {
    find.role = req.query.role;
  }
  // End Lọc theo nhóm quyền
  // Lọc theo ngày tạo
  if (req.query.startDate) {
    find.createdAt = {
      $gte: new Date(req.query.startDate),
    }
  }
  if (req.query.endDate) {
    const endDate = new Date(req.query.endDate); // Ngày kết thúc
    find.createdAt = {
      ...find.createdAt,
      $lte: new Date(endDate.setUTCHours(23, 59, 59, 999)),
    }
  }
  // End Lọc theo ngày tạo
  // Tìm kiếm
  if (req.query.keyword) {
    const slug = slugify(req.query.keyword, {
      lower: true,
    });
    const regex = new RegExp(slug, "i");
    find.slug = regex;
  }
  // End Tìm kiếm
  // Phân trang 
  const limit = 5;
  let page = 1;
  if (req.query.page && parseInt(req.query.page) > 0) {
    page = parseInt(req.query.page);
  }
  const skip = (page - 1) * limit
  const totalRecord = await AccountAdmin.countDocuments(find);
  const totalPages = Math.ceil(totalRecord / limit);
  const pagination = {
    totalPages: totalPages,
    totalRecord: totalRecord,
    skip: skip,
  }
  // End Phân trang 

  const accountAdminList = await AccountAdmin
    .find(find)
    .skip(skip)
    .limit(limit)
    .sort({
      createdAt: "desc"
    })
    ;
  const roleList = await Role.find({
    deleted: false
  });
  for (const item of accountAdminList) {
    if (item.role) {
      const roleInfo = roleList.find(r => r.id.toString() === item.role.toString());
      item.roleName = roleInfo ? roleInfo.roleName : "";
    }
  }
  res.render('admin/pages/setting-account-admin-list', {
    pageTitle: 'Tài khoản quản trị',
    accountAdminList: accountAdminList,
    roleList: roleList,
    pagination: pagination,
  });
};

module.exports.accountAdminCreate = async (req, res) => {
  const roleList = await Role.find({
    deleted: false,
  });
  res.render('admin/pages/setting-account-admin-create', {
    pageTitle: 'Tạo tài khoản quản trị',
    roleList: roleList,
  });
};

module.exports.accountAdminCreatePost = async (req, res) => {
  try {
    const exisitEmail = await AccountAdmin.findOne({
      email: req.body.email,
    });
    if (exisitEmail) {
      res.json({
        code: "error",
        message: "Email đã tồn tại!"
      })
      return;
    }
    const exisitPhone = await AccountAdmin.findOne({
      phone: req.body.phone,
    });
    if (exisitPhone) {
      res.json({
        code: "error",
        message: "Số điện thoại đã tồn tại!"
      })
      return;
    }
    const salt = await bcrypt.genSalt(10); // Tạo chuỗi ngẫu nhiên 10 ký tự 
    req.body.passWord = await bcrypt.hash(req.body.passWord, salt); // Hash mật khẩu
    const avatarPath = req.file ? req.file.id : null;
    req.body.avatar = "";
    req.body.createdBy = res.locals.account.id;
    const newRecord = new AccountAdmin(req.body);
    await newRecord.save();

    if (avatarPath) {
      await sendToQueue("media_upload_queue", {
        model: "AccountAdmin",
        id: newRecord.id,
        files: [{ field: "avatar", fileId: avatarPath, folder: "accounts-admin" }],
      });
    }

    res.json({
      code: "success",
      message: avatarPath 
        ? "Tài khoản quản trị đã được tạo thành công! Ảnh đang được tải lên máy chủ ngầm." 
        : "Tài khoản quản trị đã được tạo thành công",
    })
  } catch (error) {
    console.log("===> LỖI CREATE POST:", error);
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

module.exports.accountAdminEdit = async (req, res) => {
  try {
    const id = req.params.id;
    const accountAdminDetail = await AccountAdmin.findById(id);
    if (!accountAdminDetail) {
      res.json({
        code: "error",
        message: "Tài khoản quản trị không tồn tại!"
      })
      res.redirect(`/${pathAdmin}/setting/account-admin/list`);
      return;
    }
    const roleList = await Role.find({
      deleted: false,
    })
    res.render('admin/pages/setting-account-admin-edit', {
      pageTitle: 'Sửa thông tin tài khoản quản trị',
      accountAdminDetail: accountAdminDetail,
      permissionList: permissionList,
      roleList: roleList,
    });
  } catch (error) {
    console.log(error)
    res.redirect('/${pathAdmin}/setting/account-admin/list');
  }
}

module.exports.accountAdminEditPatch = async (req, res) => {
  try {
    const id = req.params.id;
    const accountAdminDetail = await AccountAdmin.findById(id);
    if (!accountAdminDetail) {
      res.json({
        code: "error",
        message: "Tài khoản quản trị không tồn tại!"
      })
      res.redirect(`/${pathAdmin}/setting/account-admin/list`);
      return;
    }
    if (req.body.email != res.locals.account.email) {
      const existEmail = await AccountAdmin.findOne({
        email: req.body.email,
        _id: {
          $ne: id,
        }
      });
      if (existEmail) {
        res.json({
          code: "error",
          message: "Email đã tồn tại!"
        })
        return;
      }
    }
    if (req.body.phone != res.locals.account.phone) {
      const existPhone = await AccountAdmin.findOne({
        phone: req.body.phone,
        _id: {
          $ne: id,
        }
      });

      if (existPhone) {
        res.json({
          code: "error",
          message: "Số điện thoại đã tồn tại!"
        })
        return;
      }
    }
    const avatarPath = req.file ? req.file.id : null;
    delete req.body.avatar;
    req.body.updatedBy = res.locals.account.id;

    await AccountAdmin.findByIdAndUpdate(id, req.body);

    if (avatarPath) {
      await sendToQueue("media_upload_queue", {
        model: "AccountAdmin",
        id: id,
        files: [{ field: "avatar", fileId: avatarPath, folder: "accounts-admin" }],
      });
    }

    res.json({
      code: "success",
      message: avatarPath 
        ? "Tài khoản quản trị đã được cập nhật thành công! Ảnh đang được tải lên máy chủ ngầm." 
        : "Tài khoản quản trị đã được cập nhật thành công",
    })
  } catch (error) {
    console.log(error)
    res.redirect('/${pathAdmin}/setting/account-admin/list');
  }
}

module.exports.accountAdminDeletePatch = async (req, res) => {
  try {
    const id = req.params.id;
    const accountAdminDetail = await AccountAdmin.findById(id);
    if (!accountAdminDetail) {
      res.json({
        code: "error",
        message: "Tài khoản quản trị không tồn tại!",
      })
      return;
    }

    await AccountAdmin.updateOne({
      _id: id
    }, {
      status: "inactive",
      deleted: true,
      deletedBy: res.locals.account.id,
      deletedAt: new Date()
    })
    res.json({
      code: "success",
      message: "Đã xoá tài khoản quản trị!",
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

module.exports.accountAdminChangeMultiPatch = async (req, res) => {
  try {
    const adminId = res.locals.account.id;
    const { listId, option } = req.body;

    console.log("===> ", adminId, listId, option)
    switch (option) {
      case "initial":
      case "active":
      case "inactive":
        if (!checkPermission(res, "account-admin-edit")) return;
        await AccountAdmin.updateMany({
          _id: {
            $in: listId
          }
        }, {
          status: option,
          updatedBy: adminId,
        })
        res.json({
          code: 'success',
          message: 'Cập nhật tài khoản quản trị thành công!'
        })
        break;
      case "delete":
        if (!checkPermission(res, "account-admin-delete")) return;
        await AccountAdmin.updateMany({
          _id: {
            $in: listId
          }
        }, {
          deleted: true,
          deletedBy: adminId,
          deletedAt: Date.now(),
        })
        res.json({
          code: 'success',
          message: 'Xoá danh mục thành công!'
        })
        break;
      default:
        res.json({
          code: 'error',
          message: 'Hành động không hợp lệ!'
        })
        break;
    }

  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

module.exports.accountAdminChangePassword = async (req, res) => {
  try {
    const id = req.params.id;
    const accountAdminDetail = await AccountAdmin.findById(id);
    if (!accountAdminDetail) {
      res.json({
        code: "error",
        message: "Tài khoản quản trị không tồn tại!"
      })
      res.redirect(`/${pathAdmin}/setting/account-admin/list`);
      return;
    }
    res.render('admin/pages/setting-account-admin-change-password', {
      pageTitle: 'Đổi mật khẩu tài khoản quản trị',
      accountAdminDetail: accountAdminDetail,
    });
  } catch (error) {
    console.log(error)
    res.redirect('/${pathAdmin}/setting/account-admin/list');
  }
};

module.exports.accountAdminChangePasswordPatch = async (req, res) => {
  try {
    const id = req.params.id;
    const exisitAccount = await AccountAdmin.findById(id);
    if (!exisitAccount) {
      res.json({
        code: "error",
        message: "Tài khoản không tồn tại!"
      })
      return;
    }
    const salt = await bcrypt.genSalt(10); // Tạo chuỗi ngẫu nhiên 10 ký tự 
    req.body.passWord = await bcrypt.hash(req.body.passWord, salt); // Hash mật khẩu
    req.body.updatedBy = res.locals.account.id;
    await AccountAdmin.findByIdAndUpdate(id, req.body);
    res.json({
      code: "success",
      message: "Đổi mật khẩu thành công",
    })
  } catch (error) {
    console.log("===> LỖI CHANGE PASSWORD PATCH:", error);
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}


module.exports.roleList = async (req, res) => {
  const find = {
    deleted: false,
  }
  // Tìm kiếm
  if (req.query.keyword) {
    const slug = slugify(req.query.keyword, {
      lower: true,
    });
    const regex = new RegExp(slug, "i");
    find.slug = regex;
  }
  // End Tìm kiếm
  // Phân trang 
  const limit = 5;
  let page = 1;
  if (req.query.page && parseInt(req.query.page) > 0) {
    page = parseInt(req.query.page);
  }
  const skip = (page - 1) * limit
  const totalRecord = await Role.countDocuments(find);
  const totalPages = Math.ceil(totalRecord / limit);
  const pagination = {
    totalPages: totalPages,
    totalRecord: totalRecord,
    skip: skip,
  }
  // End Phân trang 
  const settingRoleList = await Role
    .find(find)
    .skip(skip)
    .limit(limit)
    .sort({
      createdAt: "desc"
    })
    ;

  console.log(settingRoleList);
  res.render('admin/pages/setting-role-list', {
    pageTitle: 'Nhóm quyền',
    settingRoleList: settingRoleList,
    pagination: pagination,
  });
};

module.exports.roleCreate = (req, res) => {
  res.render('admin/pages/setting-role-create', {
    pageTitle: 'Tạo nhóm quyền',
    permissionList: permissionList,
  });
};


module.exports.roleCreatePost = async (req, res) => {
  try {
    req.body.createdBy = res.locals.account.id;
    await Role.findOne({
      roleName: req.body.roleName,
      deleted: false,
    }).then((existingRole) => {
      if (existingRole) {
        res.json({
          code: "error",
          message: "Tên nhóm quyền đã tồn tại!",
        });
        return;
      }
    });
    await Role.findOne({
      rolePermissions: req.body.rolePermissions,
      deleted: false,
    }).then((existingRole) => {
      if (existingRole) {
        res.json({
          code: "error",
          message: "Nhóm quyền đã tồn tại!",
        });
        return;
      }
    });
    const newRecord = new Role(req.body);
    await newRecord.save();
    res.json({
      code: "success",
      message: "Nhóm quyền đã được tạo thành công",
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!",
    })
  }
};

module.exports.roleEdit = async (req, res) => {
  try {
    const id = req.params.id;
    const roleDetail = await Role.findById(id);
    if (!roleDetail) {
      res.json({
        code: "error",
        message: "Nhóm quyền không tồn tại!"
      })
      res.redirect(`/${pathAdmin}/setting/role/list`);
      return;
    }
    res.render('admin/pages/setting-role-edit', {
      pageTitle: 'Sửa thông tin nhóm quyền',
      roleDetail: roleDetail,
      permissionList: permissionList,
    });
  } catch (error) {
    console.log(error)
    res.redirect('/${pathAdmin}/setting/role/list');
  }
}

module.exports.roleEditPatch = async (req, res) => {
  try {
    const id = req.params.id;
    const roleDetail = await Role.findById(id);
    if (!roleDetail) {
      res.json({
        code: "error",
        message: "Nhóm quyền không tồn tại!"
      })
      res.redirect(`/${pathAdmin}/setting/role/list`);
      return;
    }
    await Role.findByIdAndUpdate(id, req.body);
    res.json({
      code: "success",
      message: "Nhóm quyền đã được cập nhật thành công",
    })
  } catch (error) {
    console.log(error)
    res.redirect('/${pathAdmin}/setting/role/list');
  }
}

module.exports.roleDeletePatch = async (req, res) => {
  try {
    const id = req.params.id;
    const roleDetail = await Role.findById(id);
    if (!roleDetail) {
      res.json({
        code: "error",
        message: "Nhóm quyền không tồn tại!",
      })
      return;
    }

    await Role.updateOne({
      _id: id
    }, {
      deleted: true,
      deletedBy: res.locals.account.id,
      deletedAt: new Date()
    })
    res.json({
      code: "success",
      message: "Đã xoá nhóm quyền thành công!",
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

module.exports.roleChangeMultiPatch = async (req, res) => {
  try {
    const adminId = res.locals.account.id;
    const { listId, option } = req.body;
    switch (option) {
      case "delete":
        if (!checkPermission(res, "role-delete")) return;
        await Role.updateMany({
          _id: {
            $in: listId
          }
        }, {
          deleted: true,
          deletedBy: adminId,
          deletedAt: Date.now(),
        })
        res.json({
          code: 'success',
          message: 'Xoá nhóm quyền thành công!'
        })
        break;
      default:
        res.json({
          code: 'error',
          message: 'Hành động không hợp lệ!'
        })
        break;
    }

  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu không hợp lệ!"
    })
  }
}

