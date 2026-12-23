const express = require('express');
const router = express.Router();
const promotionController = require('../../controllers/admin/promotion.controller');
const promotionValidate = require('../../validates/admin/promotion.validate');
const { checkPermission } = require('../../middlewares/admin/permission.middleware');

router.get('/list', checkPermission('promotion-view'), promotionController.list);
router.get('/create', checkPermission('promotion-create'), promotionController.create);
router.get('/tours', promotionController.getTours);
router.post(
  '/create',
  checkPermission('promotion-create'),
  promotionValidate.promotionCreatePost,
  promotionController.createPost
);

router.get('/edit/:id', checkPermission('promotion-edit'), promotionController.edit);
router.patch(
  '/edit/:id',
  checkPermission('promotion-edit'),
  promotionValidate.promotionEditPatch,
  promotionController.editPatch
);

router.patch('/delete/:id', checkPermission('promotion-delete'), promotionController.deletePatch);
router.patch('/change-multi', promotionController.changeMultiPatch);

module.exports = router;
