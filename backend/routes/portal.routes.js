const express = require('express');
const portalController = require('../controllers/portal.controller');
const authenticate = require('../middleware/authenticate');

const router = express.Router();

router.get('/health', portalController.getHealth);
router.get('/portal', authenticate, portalController.getPortal);

module.exports = router;
