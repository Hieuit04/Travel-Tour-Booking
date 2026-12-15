const express = require('express');
const router = express.Router();
const profileController = require('../../controllers/admin/profile.controller');
const { uploadGridFS } = require('../../helpers/upload-gridfs.helper');

router.get('/edit', profileController.edit);

router.patch('/edit', uploadGridFS.single("avatar"), profileController.editPatch);

router.get('/change-password', profileController.changePassword);

module.exports = router;
