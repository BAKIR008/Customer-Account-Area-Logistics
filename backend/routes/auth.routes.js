const express = require('express');
const authController = require('../controllers/auth.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} = require('../validators/schemas');

const router = express.Router();

router.post('/register', validate({ body: registerSchema }), authController.register);
router.post('/login', validate({ body: loginSchema }), authController.login);
router.post('/demo-login', authController.demoLogin);
router.get('/me', authenticate, authController.me);
router.patch('/profile', authenticate, validate({ body: updateProfileSchema }), authController.updateProfile);
router.patch('/password', authenticate, validate({ body: changePasswordSchema }), authController.changePassword);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
