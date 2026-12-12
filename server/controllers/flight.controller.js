import mongoose from 'mongoose';
import Trip from '../models/Trip.js';
import FlightAlert from '../models/FlightAlert.js';
import flightTrackerService from '../services/flightTracker.service.js';

export const registerFlightAlert = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required' });

    const { tripId, destination, origin, targetPrice, departDate, departureDate, currency } = req.body;
    if (!destination) return res.status(400).json({ error: 'Destination is required' });

    if (tripId) {
      if (!mongoose.Types.ObjectId.isValid(tripId)) {
        return res.status(400).json({ error: 'Invalid trip ID' });
      }
      const owned = await Trip.findOne({ _id: tripId, user: userId }).select('_id').lean();
      if (!owned) return res.status(404).json({ error: 'Trip not found' });
    }

    const alert = await flightTrackerService.registerAlert(
      userId,
      tripId,
      destination,
      origin,
      targetPrice,
      departDate || departureDate,
      currency
    );
    res.json({ success: true, alert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getUserFlightAlerts = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required' });
    if (req.params.userId && String(req.params.userId) !== String(userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const alerts = await flightTrackerService.getUserAlerts(userId);
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteFlightAlert = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required' });
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid alert ID' });
    }
    const deleted = await FlightAlert.findOneAndDelete({ _id: req.params.id, user: userId });
    if (!deleted) return res.status(404).json({ error: 'Flight alert not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getCurrentPrice = async (req, res) => {
  try {
    const { destination } = req.query;
    const price = await flightTrackerService._fetchPrice(destination);
    res.json({ destination, estimatedPrice: price, currency: 'USD' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
