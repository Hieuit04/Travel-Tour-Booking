const express = require('express');
const router = express.Router();
const homeController = require('../../controllers/client/home.controller');

router.get('/', homeController.home);
router.get('/privacy', homeController.privacy);
router.get('/terms', homeController.terms);

module.exports = router;

