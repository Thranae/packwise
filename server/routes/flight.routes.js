import express from 'express';
import {
  registerFlightAlert,
  getUserFlightAlerts,
  deleteFlightAlert,
  getCurrentPrice
} from '../controllers/flight.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/track', registerFlightAlert);
router.post('/alerts', registerFlightAlert);
router.get('/alerts', getUserFlightAlerts);
router.get('/alerts/:userId', getUserFlightAlerts);
router.delete('/alerts/:id', deleteFlightAlert);
router.get('/price', getCurrentPrice);

export default router;
