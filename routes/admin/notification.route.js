const express = require('express');
const router = express.Router();
const notificationController = require('../../controllers/admin/notification.controller');

router.get('/', notificationController.listJson);
router.patch('/read-all', notificationController.readAllPatch);
router.patch('/read/:id', notificationController.readPatch);
router.patch('/delete-all', notificationController.deleteAllPatch);
router.patch('/delete/:id', notificationController.deletePatch);

module.exports = router;
