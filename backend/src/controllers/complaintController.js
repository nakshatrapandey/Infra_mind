const Complaint = require('../models/Complaint');
const { classifyIssue, detectRecurrence } = require('../services/aiService');

// @desc    Create a new complaint
// @route   POST /api/complaints
// @access  Public (for MVP)
const createComplaint = async (req, res) => {
  try {
    const { user_id, location, description, image_url } = req.body;

    if (!location || !description) {
      return res.status(400).json({ error: 'Location and description are required' });
    }

    let category = "Pending AI";
    let priority = "Medium";
    let department = "Unassigned";

    // AI Classification — runs before saving to DB
    const aiResult = await classifyIssue(description, image_url);
    if (aiResult) {
      category = aiResult.category || category;
      priority = aiResult.priority || priority;
      department = aiResult.department || department;
    }

    const newComplaint = new Complaint({
      user_id: user_id || "anonymous",
      location,
      description,
      image_url: image_url || null,
      category,
      priority,
      department
    });

    const savedComplaint = await newComplaint.save();

    // ── AI Recurrence Detection (background, does not block the response) ──
    // Fire-and-forget: find recent similar complaints and check for recurrence
    (async () => {
      try {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const recentComplaints = await Complaint.find({
          _id: { $ne: savedComplaint._id },
          created_at: { $gte: thirtyDaysAgo },
          location: { $regex: new RegExp(location.split(' ')[0], 'i') }
        }).limit(15);

        const recurrenceResult = await detectRecurrence(savedComplaint, recentComplaints);

        if (recurrenceResult && recurrenceResult.is_recurring) {
          await Complaint.findByIdAndUpdate(savedComplaint._id, {
            is_recurring: true,
            recurrence_note: recurrenceResult.recurrence_note
          });
          console.log(`🔁 Recurring issue detected for complaint ${savedComplaint._id}`);
        }
      } catch (err) {
        console.error('Recurrence detection background error:', err.message);
      }
    })();

    res.status(201).json({
      message: 'Complaint created successfully',
      data: savedComplaint
    });
  } catch (error) {
    console.error('Error creating complaint:', error);
    res.status(500).json({ error: 'Server error while creating complaint' });
  }
};

// @desc    Get all complaints
// @route   GET /api/complaints
// @access  Public (for MVP)
const getComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find().sort({ created_at: -1 });
    res.status(200).json({ count: complaints.length, data: complaints });
  } catch (error) {
    console.error('Error fetching complaints:', error);
    res.status(500).json({ error: 'Server error while fetching complaints' });
  }
};

// @desc    Track a single complaint by ID
// @route   GET /api/complaints/track/:id
// @access  Public
const trackComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ error: 'Ticket not found. Please check the ID and try again.' });
    }
    res.status(200).json({ data: complaint });
  } catch (error) {
    // Handle invalid ObjectId format
    if (error.kind === 'ObjectId' || error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ticket ID format.' });
    }
    console.error('Error tracking complaint:', error);
    res.status(500).json({ error: 'Server error while tracking complaint' });
  }
};

// @desc    Get all complaints by a user/session ID
// @route   GET /api/complaints/user/:userId
// @access  Public
const getComplaintsByUser = async (req, res) => {
  try {
    const complaints = await Complaint.find({ user_id: req.params.userId }).sort({ created_at: -1 });
    res.status(200).json({ count: complaints.length, data: complaints });
  } catch (error) {
    console.error('Error fetching user complaints:', error);
    res.status(500).json({ error: 'Server error while fetching your complaints' });
  }
};

module.exports = { createComplaint, getComplaints, trackComplaint, getComplaintsByUser };
