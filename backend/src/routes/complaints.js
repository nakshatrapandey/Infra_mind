const express = require('express');
const router = express.Router();
const { createComplaint, getComplaints } = require('../controllers/complaintController');

// @route   POST /api/complaints
// @desc    Create a new maintenance complaint
router.post('/', createComplaint);

// @route   GET /api/complaints
// @desc    Get all complaints
router.get('/', getComplaints);

module.exports = router;
