import express from 'express';
import rateLimit from 'express-rate-limit';
import { sendReminder, cancelReminder } from '../controllers/smsController.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

const smsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many SMS requests. Please wait before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(authMiddleware);
router.post('/remind', smsLimiter, sendReminder);
router.post('/cancel', smsLimiter, cancelReminder);

export default router;
