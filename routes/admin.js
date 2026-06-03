const express = require('express');
const adminController = require('../controllers/adminController');
const presetController = require('../controllers/presetController');
const { requireAdmin } = require('../middleware/requireAdmin');

const router = express.Router();

router.post('/login', adminController.adminLogin);
router.post('/logout', adminController.adminLogout);
router.get('/me', adminController.adminMe);

router.use(requireAdmin);

router.get('/keys', adminController.listKeys);
router.post('/keys', adminController.createKey);
router.patch('/keys/:id/status', adminController.updateKeyStatus);
router.patch('/keys/:id/reset-fingerprint', adminController.resetKeyFingerprint);

router.get('/presets', presetController.listPresets);
router.post('/presets', presetController.createPreset);
router.patch('/presets/:id', presetController.updatePreset);
router.delete('/presets/:id', presetController.deletePreset);

router.get('/config', adminController.getSystemConfig);
router.post('/config', adminController.updateSystemConfig);

router.get('/logs', adminController.getLoginLogs);

module.exports = router;
