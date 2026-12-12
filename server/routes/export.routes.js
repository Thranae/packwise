import express from 'express';
import { exportTripPDF } from '../controllers/export.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(authMiddleware);
router.get('/trips/:id/pdf', exportTripPDF);

export default router;
