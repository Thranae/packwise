import express from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router = express.Router();

function getRazorpayInstance() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return null;
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

// STEP 1: BACKEND - Create Order (Authenticated)
// POST /api/create-order
router.post('/create-order', authMiddleware, async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;
    const userId = String(req.user._id || req.user.id);

    const parsedAmount = Number(amount);
    if (!Number.isInteger(parsedAmount) || parsedAmount < 100 || parsedAmount > 10000000) {
      return res.status(400).json({
        error: 'Amount must be a valid integer between 100 paise (1 INR) and 10000000 paise',
      });
    }

    const razorpay = getRazorpayInstance();
    if (!razorpay) {
      return res.status(500).json({
        error: 'Razorpay keys not configured on server. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env',
      });
    }

    const options = {
      amount: parsedAmount,
      currency: String(currency).toUpperCase().slice(0, 3),
      receipt: String(receipt || `rcpt_${Date.now()}`).slice(0, 40),
      notes: {
        user_id: userId,
      },
    };

    const order = await razorpay.orders.create(options);

    return res.status(200).json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error('Razorpay Create Order Error:', err);
    return res.status(500).json({
      error: err?.error?.description || err?.message || 'Failed to create Razorpay order',
    });
  }
});

// STEP 3: BACKEND - Verify Signature (Authenticated + constant-time HMAC check)
// POST /api/verify-payment
router.post('/verify-payment', authMiddleware, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const userId = String(req.user._id || req.user.id);

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature',
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({
        success: false,
        error: 'Razorpay secret key not configured on server',
      });
    }

    // Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
    const hmac = crypto.createHmac('sha256', keySecret);
    hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const generatedSignature = hmac.digest('hex');

    const sigA = Buffer.from(generatedSignature, 'utf8');
    const sigB = Buffer.from(String(razorpay_signature), 'utf8');
    if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid signature. Payment verification failed.',
      });
    }

    const razorpay = getRazorpayInstance();
    if (razorpay) {
      const order = await razorpay.orders.fetch(String(razorpay_order_id));
      if (order?.notes?.user_id && String(order.notes.user_id) !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Order does not belong to the authenticated user.',
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      order_id: razorpay_order_id,
      payment_id: razorpay_payment_id,
    });
  } catch (err) {
    console.error('Razorpay Verify Signature Error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Error verifying payment signature',
    });
  }
});

export default router;

