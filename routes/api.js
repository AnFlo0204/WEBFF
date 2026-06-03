const express = require('express');
const authController = require('../controllers/authController');
const aiTuneController = require('../controllers/aiTuneController');

const router = express.Router();

router.post('/auth/verify', authController.verifyKey);
router.post('/auth/logout', authController.logout);
router.get('/config/download', authController.getDownloadConfig);
router.post('/ai-tune', aiTuneController.tuneSensitivity);

module.exports = router;
