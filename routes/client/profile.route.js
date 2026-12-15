const express = require('express');
const router = express.Router();
const profileController = require('../../controllers/client/profile.controller');
const { uploadGridFS } = require('../../helpers/upload-gridfs.helper');

router.get('/', profileController.index);
router.patch('/edit', uploadGridFS.single('avatar'), profileController.editPatch);
router.post('/edit', uploadGridFS.single('avatar'), profileController.editPatch);

module.exports = router;
