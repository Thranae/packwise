import mongoose from 'mongoose';
import tripScoreService from '../services/tripScore.service.js';
import Trip from '../models/Trip.js';
import Cache from '../models/Cache.js';

export const getTripScore = async (req, res) => {
  try {
    const { tripId } = req.params;
    const bodyTrip = req.body.trip;
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required' });

    // Accept either a tripId (owned DB lookup) or inline trip data
    let trip = bodyTrip;
    if (!trip && tripId) {
      if (!mongoose.Types.ObjectId.isValid(tripId)) {
        return res.status(400).json({ error: 'Invalid trip ID' });
      }
      trip = await Trip.findOne({ _id: tripId, user: userId }).lean();
    }

    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    // Cache score for 1 hour
    const cacheKey = `trip_score_${trip._id || tripId}_${new Date().toISOString().slice(0, 13)}`;
    const cached = await Cache.findOne({ key: cacheKey });
    if (cached) return res.json(cached.data);

    const score = await tripScoreService.analyze(trip);

    await Cache.findOneAndUpdate({ key: cacheKey }, { key: cacheKey, data: score }, { upsert: true, new: true });

    res.json(score);
  } catch (err) {
    console.error('[TripScore] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
};
