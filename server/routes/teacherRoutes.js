const express = require('express');
const mongoose = require('mongoose');

const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const ClassModel = require('../models/Class');
const Subject = require('../models/Subject');
const User = require('../models/User');
const { verifyToken, requireRole } = require('../middleware/auth');
const { deleteFile, getSignedUrl } = require('../utils/storage');

const router = express.Router();

// Every route in this file requires a valid JWT and the 'teacher' role
router.use(verifyToken, requireRole('teacher'));

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * GET /api/teacher/options
 * Returns all classes and subjects for the assignment creation/edit dropdowns.
 */
router.get('/options', async (req, res) => {
  try {
    const [classes, subjects] = await Promise.all([
      ClassModel.find().select('_id name').sort({ name: 1 }),
      Subject.find().select('_id name code').sort({ code: 1 }),
    ]);
    res.json({ classes, subjects });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load classes and subjects' });
  }
});

/**
 * GET /api/teacher/assignments
 * Lists all assignments created by the logged-in teacher, along with submission counts.
 */
router.get('/assignments', async (req, res) => {
  try {
    const assignments = await Assignment.find({ teacher: req.user._id })
      .populate('subject', 'name code')
      .populate('class', 'name')
      .sort({ createdAt: -1 })
      .lean();

    // Attach submitted count and total students in each assignment's class
    const enriched = await Promise.all(
      assignments.map(async (assignment) => {
        const [submittedCount, totalStudents] = await Promise.all([
          Submission.countDocuments({ assignment: assignment._id }),
          User.countDocuments({ role: 'student', class: assignment.class?._id }),
        ]);

        return {
          ...assignment,
          submittedCount,
          totalStudents,
        };
      })
    );

    res.json({ assignments: enriched });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load assignments' });
  }
});

/**
 * POST /api/teacher/assignments
 * Creates a new assignment for a class and subject.
 */
router.post('/assignments', async (req, res) => {
  try {
    const {
      title,
      description,
      instructions = '',
      subjectId,
      classId,
      maxMarks,
      deadline,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Assignment title is required' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Assignment description is required' });
    }
    if (!subjectId || !isValidId(subjectId)) {
      return res.status(400).json({ message: 'Please select a valid subject' });
    }
    if (!classId || !isValidId(classId)) {
      return res.status(400).json({ message: 'Please select a valid class' });
    }

    const parsedMarks = Number(maxMarks);
    if (!Number.isFinite(parsedMarks) || parsedMarks < 1) {
      return res
        .status(400)
        .json({ message: 'Maximum marks must be a number of at least 1' });
    }

    const parsedDeadline = new Date(deadline);
    if (!deadline || Number.isNaN(parsedDeadline.getTime())) {
      return res.status(400).json({ message: 'Please provide a valid deadline' });
    }

    const [subjectExists, classExists] = await Promise.all([
      Subject.exists({ _id: subjectId }),
      ClassModel.exists({ _id: classId }),
    ]);

    if (!subjectExists) {
      return res.status(400).json({ message: 'Selected subject does not exist' });
    }
    if (!classExists) {
      return res.status(400).json({ message: 'Selected class does not exist' });
    }

    const created = await Assignment.create({
      title: title.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      subject: subjectId,
      class: classId,
      teacher: req.user._id,
      maxMarks: parsedMarks,
      deadline: parsedDeadline,
    });

    await created.populate('subject', 'name code');
    await created.populate('class', 'name');

    res.status(201).json({
      message: 'Assignment created successfully',
      assignment: created,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create assignment: ' + error.message });
  }
});

/**
 * PUT /api/teacher/assignments/:id
 * Edits an existing assignment created by the logged-in teacher.
 */
router.put('/assignments/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid assignment ID' });
    }

    const assignment = await Assignment.findOne({
      _id: req.params.id,
      teacher: req.user._id,
    });
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const {
      title,
      description,
      instructions = '',
      subjectId,
      classId,
      maxMarks,
      deadline,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Assignment title is required' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Assignment description is required' });
    }
    if (!subjectId || !isValidId(subjectId)) {
      return res.status(400).json({ message: 'Please select a valid subject' });
    }
    if (!classId || !isValidId(classId)) {
      return res.status(400).json({ message: 'Please select a valid class' });
    }

    const parsedMarks = Number(maxMarks);
    if (!Number.isFinite(parsedMarks) || parsedMarks < 1) {
      return res
        .status(400)
        .json({ message: 'Maximum marks must be a number of at least 1' });
    }

    // Prevent lowering maxMarks below already graded submissions
    const higherGraded = await Submission.exists({
      assignment: assignment._id,
      marks: { $gt: parsedMarks },
    });
    if (higherGraded) {
      return res.status(400).json({
        message: 'Cannot set maximum marks lower than already awarded marks',
      });
    }

    const parsedDeadline = new Date(deadline);
    if (!deadline || Number.isNaN(parsedDeadline.getTime())) {
      return res.status(400).json({ message: 'Please provide a valid deadline' });
    }

    const [subjectExists, classExists] = await Promise.all([
      Subject.exists({ _id: subjectId }),
      ClassModel.exists({ _id: classId }),
    ]);

    if (!subjectExists) {
      return res.status(400).json({ message: 'Selected subject does not exist' });
    }
    if (!classExists) {
      return res.status(400).json({ message: 'Selected class does not exist' });
    }

    assignment.title = title.trim();
    assignment.description = description.trim();
    assignment.instructions = instructions.trim();
    assignment.subject = subjectId;
    assignment.class = classId;
    assignment.maxMarks = parsedMarks;
    assignment.deadline = parsedDeadline;

    await assignment.save();
    await assignment.populate('subject', 'name code');
    await assignment.populate('class', 'name');

    res.json({
      message: 'Assignment updated successfully',
      assignment,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update assignment: ' + error.message });
  }
});

/**
 * DELETE /api/teacher/assignments/:id
 * Deletes an assignment and cleans up any associated submissions & stored files.
 */
router.delete('/assignments/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid assignment ID' });
    }

    const assignment = await Assignment.findOne({
      _id: req.params.id,
      teacher: req.user._id,
    });
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Delete any uploaded files from Supabase before removing DB records
    const submissions = await Submission.find({ assignment: assignment._id });
    for (const sub of submissions) {
      if (sub.filePath) {
        await deleteFile(sub.filePath);
      }
    }

    await Submission.deleteMany({ assignment: assignment._id });
    await assignment.deleteOne();

    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete assignment: ' + error.message });
  }
});

/**
 * GET /api/teacher/assignments/:id/submissions
 * Returns both submitted and pending students for a given assignment.
 */
router.get('/assignments/:id/submissions', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid assignment ID' });
    }

    const assignment = await Assignment.findOne({
      _id: req.params.id,
      teacher: req.user._id,
    })
      .populate('subject', 'name code')
      .populate('class', 'name');

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const [classStudents, submissions] = await Promise.all([
      User.find({ role: 'student', class: assignment.class._id })
        .select('_id name email')
        .sort({ name: 1 })
        .lean(),
      Submission.find({ assignment: assignment._id }).lean(),
    ]);

    const submissionByStudent = new Map(
      submissions.map((sub) => [sub.student.toString(), sub])
    );

    const submitted = [];
    const pending = [];

    for (const student of classStudents) {
      const sub = submissionByStudent.get(student._id.toString());
      if (sub) {
        submitted.push({
          _id: sub._id,
          student,
          fileName: sub.fileName,
          submittedAt: sub.submittedAt,
          marks: sub.marks,
          feedback: sub.feedback,
        });
      } else {
        pending.push(student);
      }
    }

    res.json({ assignment, submitted, pending });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load submissions' });
  }
});

/**
 * PUT /api/teacher/submissions/:submissionId/grade
 * Enters or updates marks (0 to maxMarks) and feedback for a student submission.
 */
router.put('/submissions/:submissionId/grade', async (req, res) => {
  try {
    if (!isValidId(req.params.submissionId)) {
      return res.status(400).json({ message: 'Invalid submission ID' });
    }

    const submission = await Submission.findById(req.params.submissionId).populate(
      'assignment'
    );
    if (!submission || !submission.assignment) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.assignment.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Access denied: you do not own this assignment',
      });
    }

    const { marks, feedback = '' } = req.body;

    if (marks === '' || marks === null || marks === undefined) {
      return res.status(400).json({ message: 'Marks value is required' });
    }

    const parsedMarks = Number(marks);
    if (
      !Number.isFinite(parsedMarks) ||
      parsedMarks < 0 ||
      parsedMarks > submission.assignment.maxMarks
    ) {
      return res.status(400).json({
        message: `Marks must be between 0 and ${submission.assignment.maxMarks}`,
      });
    }

    submission.marks = parsedMarks;
    submission.feedback = String(feedback).trim();
    await submission.save();

    res.json({
      message: 'Marks and feedback saved',
      submission: {
        _id: submission._id,
        marks: submission.marks,
        feedback: submission.feedback,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to save grade: ' + error.message });
  }
});

/**
 * GET /api/teacher/submissions/:submissionId/download
 * Verifies teacher ownership and returns a 60-second Supabase signed URL.
 */
router.get('/submissions/:submissionId/download', async (req, res) => {
  try {
    if (!isValidId(req.params.submissionId)) {
      return res.status(400).json({ message: 'Invalid submission ID' });
    }

    const submission = await Submission.findById(req.params.submissionId).populate(
      'assignment'
    );
    if (!submission || !submission.assignment) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.assignment.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Access denied: you do not own this assignment',
      });
    }

    const url = await getSignedUrl(submission.filePath, 60);
    res.json({ url, fileName: submission.fileName });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to generate download link' });
  }
});

module.exports = router;
