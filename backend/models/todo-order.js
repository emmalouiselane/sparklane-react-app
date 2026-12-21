const mongoose = require('mongoose');

// One document per owner makes replacing a complete task order atomic.
const todoOrderSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  todoIds: { type: [String], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('TodoOrder', todoOrderSchema);
