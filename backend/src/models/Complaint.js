const mongoose = require('mongoose');

// SLA hours by priority
const SLA_HOURS = { High: 4, Medium: 24, Low: 72 };

const complaintSchema = new mongoose.Schema({
  user_id: { type: String, default: 'anonymous' },
  location: { type: String, required: true },
  description: { type: String, required: true },
  image_url: { type: String, default: null },
  category: { type: String, default: 'Pending AI' },
  priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
  department: { type: String, default: 'Unassigned' },
  assigned_to: { type: String, default: null },
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Resolved', 'Closed', 'Escalated'],
    default: 'Open'
  },
  // SLA tracking
  sla_deadline: { type: Date },
  // AI recurring issue detection
  is_recurring: { type: Boolean, default: false },
  recurrence_note: { type: String, default: null },
  created_at: { type: Date, default: Date.now }
});

// Auto-set sla_deadline when a complaint is created
complaintSchema.pre('save', function (next) {
  if (this.isNew) {
    const hours = SLA_HOURS[this.priority] || 24;
    this.sla_deadline = new Date(Date.now() + hours * 60 * 60 * 1000);
  }
  next();
});

module.exports = mongoose.model('Complaint', complaintSchema);
