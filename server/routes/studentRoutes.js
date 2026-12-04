const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');

const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { verifyToken, requireRole } = require('../middleware/auth');
const storage = require('../utils/storage');

const router = express.Router();

// Every route in this file requires a valid JWT and the 'student' role
router.use(verifyToken, requireRole('student'));

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.zip']);
const ALLOWED_MIME_TYPES = {
  '.pdf': ['application/pdf'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream',
  ],
  '.zip': [
    'application/zip',
    'application/x-zip-compressed',
    'multipart/x-zip',
    'application/octet-stream',
  ],
};

// Configure multer to keep uploaded files in memory before sending to Supabase
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error('Only PDF, DOCX, and ZIP files are allowed'));
    }

    const allowedMimes = ALLOWED_MIME_TYPES[ext] || [];
    if (!allowedMimes.includes(file.mimetype)) {
      return cb(new Error('Invalid file MIME type for ' + ext + ' file'));
    }

    cb(null, true);
  },
});

// Wrapper to convert multer errors into clean 400 JSON responses
function handleFileUpload(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res
        .status(400)
        .json({ message: 'File is too large. Maximum allowed size is 10 MB.' });
    }

    return res.status(400).json({ message: err.message || 'File upload failed' });
  });
}

function getStudentClassId(user) {
  if (!user?.class) return null;
  return user.class._id ? user.class._id.toString() : user.class.toString();
}

function computeStatus(assignment, submission) {
  if (submission) {
    if (submission.marks !== null && submission.marks !== undefined) {
      return 'Graded';
    }
    return 'Submitted';
  }
  if (new Date() > new Date(assignment.deadline)) {
    return 'Overdue';
  }
  return 'Pending';
}

/**
 * GET /api/student/assignments
 * Returns all assignments for the logged-in student's class with status and submission info.
 */
router.get('/assignments', async (req, res) => {
  try {
    const classId = getStudentClassId(req.user);
    if (!classId) {
      return res
        .status(400)
        .json({ message: 'Student is not assigned to any class' });
    }

    const [assignments, submissions] = await Promise.all([
      Assignment.find({ class: classId })
        .populate('subject', 'name code')
        .populate('teacher', 'name')
        .sort({ deadline: 1 })
        .lean(),
      Submission.find({ student: req.user._id }).lean(),
    ]);

    const submissionByAssignment = new Map(
      submissions.map((sub) => [sub.assignment.toString(), sub])
    );

    const items = assignments.map((assignment) => {
      const sub = submissionByAssignment.get(assignment._id.toString()) || null;
      return {
        ...assignment,
        status: computeStatus(assignment, sub),
        submission: sub
          ? {
              _id: sub._id,
              fileName: sub.fileName,
              submittedAt: sub.submittedAt,
              marks: sub.marks,
              feedback: sub.feedback,
            }
          : null,
      };
    });

    res.json({ assignments: items });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load assignments' });
  }
});

/**
 * POST /api/student/assignments/:assignmentId/submit
 * Uploads a new submission file or replaces an existing one before the deadline.
 */
router.post(
  '/assignments/:assignmentId/submit',
  handleFileUpload,
  async (req, res) => {
    let uploadedPath = null;

    try {
      const { assignmentId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
        return res.status(400).json({ message: 'Invalid assignment ID' });
      }

      if (!req.file) {
        return res
          .status(400)
          .json({ message: 'Please select a PDF, DOCX, or ZIP file to upload' });
      }

      const classId = getStudentClassId(req.user);
      if (!classId) {
        return res
          .status(400)
          .json({ message: 'Student is not assigned to any class' });
      }

      const assignment = await Assignment.findById(assignmentId);

      if (!assignment || assignment.class.toString() !== classId) {
        return res
          .status(404)
          .json({ message: 'Assignment not found for your class' });
      }

      // Reject submissions after the deadline
      if (new Date() > new Date(assignment.deadline)) {
        return res.status(400).json({
          message:
            'Submission deadline has passed. Late submissions are not allowed.',
        });
      }

      const studentId = req.user._id.toString();
      const safeOriginalName = path
        .basename(req.file.originalname)
        .replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${assignmentId}/${studentId}/${Date.now()}-${safeOriginalName}`;

      // Upload new file to private Supabase bucket
      await storage.upload(req.file.buffer, storagePath, req.file.mimetype);
      uploadedPath = storagePath;

      const existingSubmission = await Submission.findOne({
        assignment: assignmentId,
        student: req.user._id,
      });

      let savedSubmission;
      if (existingSubmission) {
        const oldFilePath = existingSubmission.filePath;

        existingSubmission.filePath = storagePath;
        existingSubmission.fileName = req.file.originalname;
        existingSubmission.submittedAt = new Date();
        // Clear previous marks/feedback when the student uploads a replacement file
        existingSubmission.marks = null;
        existingSubmission.feedback = '';

        savedSubmission = await existingSubmission.save();

        // Remove the replaced file from Supabase storage
        if (oldFilePath) {
          await storage.delete(oldFilePath);
        }
      } else {
        savedSubmission = await Submission.create({
          assignment: assignmentId,
          student: req.user._id,
          filePath: storagePath,
          fileName: req.file.originalname,
          submittedAt: new Date(),
        });
      }

      res.status(existingSubmission ? 200 : 201).json({
        message: existingSubmission
          ? 'Submission replaced successfully'
          : 'Assignment submitted successfully',
        submission: {
          _id: savedSubmission._id,
          fileName: savedSubmission.fileName,
          submittedAt: savedSubmission.submittedAt,
          marks: savedSubmission.marks,
          feedback: savedSubmission.feedback,
        },
      });
    } catch (error) {
      // Clean up newly uploaded file if DB save failed
      if (uploadedPath && error.message && !error.message.includes('storage')) {
        await storage.delete(uploadedPath).catch(() => {});
      }
      res.status(500).json({ message: error.message || 'Submission failed' });
    }
  }
);

/**
 * GET /api/student/submissions/:submissionId/download
 * Verifies the submission belongs to the logged-in student and returns a 60s signed URL.
 */
router.get('/submissions/:submissionId/download', async (req, res) => {
  try {
    const { submissionId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      return res.status(400).json({ message: 'Invalid submission ID' });
    }

    const submission = await Submission.findById(submissionId);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Access denied: you can only download your own submission',
      });
    }

    const url = await storage.getSignedUrl(submission.filePath, 60);
    res.json({ url, fileName: submission.fileName });
  } catch (error) {
    res
      .status(500)
      .json({ message: error.message || 'Failed to generate download link' });
  }
});

module.exports = router;
