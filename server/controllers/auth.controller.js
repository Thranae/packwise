import { catchAsync } from '../utils/catchAsync.js';
import * as authService from '../services/auth.service.js';
import { verifyRefreshToken, generateToken } from '../services/token.service.js';
import User from '../models/User.js';
import ApiResponse from '../utils/ApiResponse.js';

export const signup = catchAsync(async (req, res) => {
  const result = await authService.signupUser(req.body);
  ApiResponse.send(res, 201, 'User registered successfully', result);
});

export const verifySignupOtp = catchAsync(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return ApiResponse.send(res, 400, 'Email and OTP are required');
  }
  const result = await authService.verifySignupOtp(email, otp);
  ApiResponse.send(res, 200, 'Email verified and registered successfully', result);
});

export const login = catchAsync(async (req, res) => {
  const result = await authService.loginUser(req.body);
  ApiResponse.send(res, 200, 'Login successful', result);
});

export const googleAuth = catchAsync(async (req, res) => {
  const { tokenId } = req.body;
  if (!tokenId) {
    return ApiResponse.send(res, 400, 'Token ID is required');
  }
  const result = await authService.googleAuthUser(tokenId);
  ApiResponse.send(res, 200, 'Google Login successful', result);
});

export const forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return ApiResponse.send(res, 400, 'Email is required');
  }
  const result = await authService.generateOtpAndSendEmail(email);
  ApiResponse.send(res, 200, 'OTP sent', result);
});

export const verifyOtp = catchAsync(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return ApiResponse.send(res, 400, 'Email and OTP are required');
  }
  const result = await authService.verifyOtpAndLogin({ email, otp });
  ApiResponse.send(res, 200, 'OTP verified and login successful', result);
});

export const refreshAccessToken = catchAsync(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return ApiResponse.send(res, 400, 'Refresh token is required');
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id);
    if (!user) {
      return ApiResponse.send(res, 401, 'User not found');
    }
    const newAccessToken = generateToken(user._id);
    ApiResponse.send(res, 200, 'Token refreshed', { token: newAccessToken });
  } catch (err) {
    return ApiResponse.send(res, 401, 'Invalid or expired refresh token');
  }
});

export const logout = catchAsync(async (req, res) => {
  ApiResponse.send(res, 200, 'Logged out successfully');
});

export const getMe = catchAsync(async (req, res) => {
  ApiResponse.send(res, 200, 'User profile fetched', req.user);
});

export const updatePreferences = catchAsync(async (req, res) => {
  const user = req.user;
  const { budget, males, females, styles } = req.body || {};
  const allowedUpdates = {};
  if (['Budget', 'Medium', 'Luxury'].includes(budget)) allowedUpdates.budget = budget;
  if (Number.isInteger(males) && males >= 0 && males <= 20) allowedUpdates.males = males;
  if (Number.isInteger(females) && females >= 0 && females <= 20) allowedUpdates.females = females;
  if (Array.isArray(styles)) allowedUpdates.styles = styles.filter((s) => typeof s === 'string').slice(0, 12);

  user.travelPreferences = {
    ...(user.travelPreferences?.toObject ? user.travelPreferences.toObject() : user.travelPreferences),
    ...allowedUpdates,
  };
  await user.save();
  ApiResponse.send(res, 200, 'Preferences updated successfully', user);
});

