const mongoose = require('mongoose');

// Submission stores one student's uploaded file and grading details for one assignment.
const submissionSchema = new mongoose.Schema({
  assignment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assignment',
    required: [true, 'Assignment reference is required'],
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Student reference is required'],
  },
  filePath: {
    type: String,
    required: [true, 'File storage path is required'],
  },
  fileName: {
    type: String,
    required: [true, 'Original file name is required'],
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
  marks: {
    type: Number,
    default: null,
    min: [0, 'Marks cannot be negative'],
  },
  feedback: {
    type: String,
    default: '',
    trim: true,
  },
});

// Ensure each student can only have one submission record per assignment.
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);
