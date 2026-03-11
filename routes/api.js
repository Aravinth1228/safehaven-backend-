const express = require('express');
const router = express.Router();
const { Profile, Alert, UserLocation, DangerZone, Notification } = require('../models');
const { ethers } = require('ethers');

/**
 * MongoDB-only API Routes
 * These routes handle data storage without blockchain interactions
 */

/**
 * POST /api/register
 * Register a new user in MongoDB
 */
router.post('/register', async (req, res) => {
  try {
    const { username, email, phone, dob, wallet_address, password, tourist_id, user_id, lat, lng } = req.body;

    // Validate required fields
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username and password are required' });
    }

    // Check if username already exists
    const existingUser = await Profile.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'Username already taken' });
    }

    // Generate user_id if not provided
    const generatedUserId = user_id || `user-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const generatedTouristId = tourist_id || `TID-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // Create profile
    const profile = await Profile.create({
      user_id: generatedUserId,
      tourist_id: generatedTouristId,
      username,
      email: email || '',
      phone: phone || '',
      dob: dob || '',
      wallet_address: wallet_address || '',
      password,
      status: 'safe',
      blockchain_registered: false,
      created_at: new Date(),
      updated_at: new Date()
    });

    // If location provided, create initial location record
    if (lat !== undefined && lng !== undefined) {
      await UserLocation.create({
        user_id: generatedUserId,
        tourist_id: generatedTouristId,
        username,
        lat: Number(lat),
        lng: Number(lng),
        status: 'safe',
        updated_at: new Date()
      });
    }

    console.log('✅ User registered in MongoDB:', generatedUserId);

    res.json({
      success: true,
      data: profile,
      message: 'User registered successfully'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Registration failed'
    });
  }
});

/**
 * GET /api/users
 * Get all users
 */
router.get('/users', async (req, res) => {
  try {
    const users = await Profile.find().select('-password');
    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/users/:userId
 * Get user by ID
 */
router.get('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await Profile.findOne({ 
      $or: [{ user_id: userId }, { _id: userId }]
    }).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/login
 * Login with username and password
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password are required'
      });
    }

    const user = await Profile.findOne({ username }).select('+password');

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    if (user.password !== password) {
      return res.status(401).json({
        success: false,
        error: 'Invalid password'
      });
    }

    // Update last login
    await Profile.findByIdAndUpdate(user._id, {
      updated_at: new Date()
    });

    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      data: userResponse,
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/locations
 * Get all user locations
 */
router.get('/locations', async (req, res) => {
  try {
    const locations = await UserLocation.find();
    res.json({
      success: true,
      data: locations,
      count: locations.length
    });
  } catch (error) {
    console.error('Error fetching locations:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/locations
 * Update user location
 */
router.post('/locations', async (req, res) => {
  try {
    const { user_id, tourist_id, lat, lng, username, status } = req.body;

    if (!user_id || !tourist_id || lat === undefined || lng === undefined) {
      return res.status(400).json({
        success: false,
        error: 'user_id, tourist_id, lat, and lng are required'
      });
    }

    // Upsert location
    const location = await UserLocation.findOneAndUpdate(
      { wallet_address: req.body.wallet_address } || { user_id, tourist_id },
      {
        user_id,
        tourist_id,
        username: username || '',
        lat: Number(lat),
        lng: Number(lng),
        status: status || 'safe',
        updated_at: new Date()
      },
      { upsert: true, new: true }
    );

    console.log('✅ Location updated for user:', user_id);

    res.json({
      success: true,
      data: location
    });
  } catch (error) {
    console.error('Error updating location:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/alerts
 * Get all alerts (optionally filter by active/dismissed)
 */
router.get('/alerts', async (req, res) => {
  try {
    const { active, user_id } = req.query;
    let query = {};

    if (active === 'true') {
      query.dismissed = false;
    }

    if (user_id) {
      query.user_id = user_id;
    }

    const alerts = await Alert.find(query).sort({ created_at: -1 });
    res.json({
      success: true,
      data: alerts,
      count: alerts.length
    });
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/alerts
 * Create a new alert
 */
router.post('/alerts', async (req, res) => {
  try {
    const { user_id, tourist_id, username, status, lat, lng, zone_name, zone_level, alert_type } = req.body;

    if (!user_id || !tourist_id) {
      return res.status(400).json({
        success: false,
        error: 'user_id and tourist_id are required'
      });
    }

    const alert = await Alert.create({
      user_id,
      tourist_id,
      username: username || 'Unknown',
      status: status || 'alert',
      lat: lat || null,
      lng: lng || null,
      zone_name: zone_name || '',
      zone_level: zone_level || '',
      alert_type: alert_type || 'status_change',
      dismissed: false,
      created_at: new Date()
    });

    console.log('🚨 Alert created for user:', user_id);

    res.json({
      success: true,
      data: alert
    });
  } catch (error) {
    console.error('Error creating alert:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PATCH /api/alerts/:alertId/dismiss
 * Dismiss an alert
 */
router.patch('/alerts/:alertId/dismiss', async (req, res) => {
  try {
    const { alertId } = req.params;

    const alert = await Alert.findOneAndUpdate(
      { $or: [{ _id: alertId }, { alert_id: alertId }] },
      { dismissed: true },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        error: 'Alert not found'
      });
    }

    console.log('✅ Alert dismissed:', alertId);

    res.json({
      success: true,
      data: alert
    });
  } catch (error) {
    console.error('Error dismissing alert:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/danger-zones
 * Get all danger zones (MongoDB only)
 */
router.get('/danger-zones', async (req, res) => {
  try {
    const zones = await DangerZone.find();
    res.json({
      success: true,
      data: zones,
      count: zones.length
    });
  } catch (error) {
    console.error('Error fetching danger zones:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/danger-zones
 * Create a danger zone (MongoDB only)
 */
router.post('/danger-zones', async (req, res) => {
  try {
    const { name, lat, lng, radius, level, created_by } = req.body;

    if (!name || lat === undefined || lng === undefined || !radius) {
      return res.status(400).json({
        success: false,
        error: 'name, lat, lng, and radius are required'
      });
    }

    const zone = await DangerZone.create({
      name,
      lat: Number(lat),
      lng: Number(lng),
      radius: Number(radius),
      level: level || 'Medium',
      created_by: created_by || 'admin',
      created_at: new Date()
    });

    console.log('✅ Danger zone created:', name);

    res.json({
      success: true,
      data: zone
    });
  } catch (error) {
    console.error('Error creating danger zone:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/danger-zones/:zoneId
 * Delete a danger zone
 */
router.delete('/danger-zones/:zoneId', async (req, res) => {
  try {
    const { zoneId } = req.params;

    const zone = await DangerZone.findOneAndDelete({
      $or: [{ _id: zoneId }, { zone_id: zoneId }]
    });

    if (!zone) {
      return res.status(404).json({
        success: false,
        error: 'Danger zone not found'
      });
    }

    console.log('✅ Danger zone deleted:', zoneId);

    res.json({
      success: true,
      message: 'Danger zone deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting danger zone:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/notifications/:userId
 * Get notifications for a user
 */
router.get('/notifications/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { unread } = req.query;
    
    let query = { user_id: userId };
    if (unread === 'true') {
      query.read = false;
    }

    const notifications = await Notification.find(query).sort({ created_at: -1 });
    res.json({
      success: true,
      data: notifications,
      count: notifications.length
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PATCH /api/notifications/:notificationId/read
 * Mark notification as read
 */
router.patch('/notifications/:notificationId/read', async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOneAndUpdate(
      { $or: [{ _id: notificationId }, { notification_id: notificationId }] },
      { read: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found'
      });
    }

    console.log('✅ Notification marked as read:', notificationId);

    res.json({
      success: true,
      data: notification
    });
  } catch (error) {
    console.error('Error updating notification:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'SafeHaven API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

module.exports = router;
