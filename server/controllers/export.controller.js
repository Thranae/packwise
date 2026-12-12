import mongoose from 'mongoose';
import Trip from '../models/Trip.js';
import pdfExportService from '../services/pdfExport.service.js';

export const exportTripPDF = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required' });
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid trip ID' });
    }
    const owned = await Trip.findOne({ _id: id, user: userId }).select('_id').lean();
    if (!owned) {
      return res.status(404).json({ error: 'Trip not found' });
    }
    await pdfExportService.generateTripPDF(id, res);
  } catch (err) {
    console.error('[PDF Export] Error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to export trip PDF' });
    }
  }
};
