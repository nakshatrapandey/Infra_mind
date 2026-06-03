const express = require('express');
const router = express.Router();
const { createComplaint, getComplaints, trackComplaint, getComplaintsByUser } = require('../controllers/complaintController');

// @route   POST /api/complaints
// @desc    Create a new maintenance complaint
router.post('/', createComplaint);

// @route   GET /api/complaints/track/:id
// @desc    Track a single complaint by ticket ID
router.get('/track/:id', trackComplaint);

// @route   GET /api/complaints/user/:userId
// @desc    Get all complaints by user/session ID
router.get('/user/:userId', getComplaintsByUser);

// @route   GET /api/complaints
// @desc    Get all complaints
router.get('/', getComplaints);

module.exports = router;
