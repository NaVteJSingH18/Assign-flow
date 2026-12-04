const mongoose = require('mongoose');

// Class represents a student group or semester batch (e.g., "CSE 5th Sem").
const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Class name is required'],
      unique: true,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Class', classSchema);
