const express = require('express');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const User = require('../models/User');
const ClassModel = require('../models/Class');
const Subject = require('../models/Subject');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Every route in this file requires a valid JWT and the 'admin' role
router.use(verifyToken, requireRole('admin'));

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/* ===========================
 * CLASSES MANAGEMENT
 * =========================== */

// GET /api/admin/classes - List all classes
router.get('/classes', async (req, res) => {
  try {
    const classes = await ClassModel.find().sort({ name: 1 });
    res.json({ classes });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load classes' });
  }
});

// POST /api/admin/classes - Create a new class
router.post('/classes', async (req, res) => {
  try {
    const name = req.body.name?.trim();
    if (!name) {
      return res.status(400).json({ message: 'Class name is required' });
    }

    const existing = await ClassModel.findOne({
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (existing) {
      return res.status(409).json({ message: 'A class with this name already exists' });
    }

    const created = await ClassModel.create({ name });
    res.status(201).json({ message: 'Class created', class: created });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create class: ' + error.message });
  }
});

// PUT /api/admin/classes/:id - Rename a class
router.put('/classes/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid class ID' });
    }

    const name = req.body.name?.trim();
    if (!name) {
      return res.status(400).json({ message: 'Class name is required' });
    }

    const duplicate = await ClassModel.findOne({
      _id: { $ne: req.params.id },
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (duplicate) {
      return res.status(409).json({ message: 'Another class with this name already exists' });
    }

    const updated = await ClassModel.findByIdAndUpdate(
      req.params.id,
      { name },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Class not found' });
    }

    res.json({ message: 'Class updated', class: updated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update class: ' + error.message });
  }
});

// DELETE /api/admin/classes/:id - Delete a class if unused
router.delete('/classes/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid class ID' });
    }

    const hasStudents = await User.exists({ role: 'student', class: req.params.id });
    if (hasStudents) {
      return res.status(400).json({
        message: 'Cannot delete class because students are assigned to it',
      });
    }

    const hasAssignments = await Assignment.exists({ class: req.params.id });
    if (hasAssignments) {
      return res.status(400).json({
        message: 'Cannot delete class because assignments are linked to it',
      });
    }

    const deleted = await ClassModel.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Class not found' });
    }

    res.json({ message: 'Class deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete class: ' + error.message });
  }
});

/* ===========================
 * SUBJECTS MANAGEMENT
 * =========================== */

// GET /api/admin/subjects - List all subjects
router.get('/subjects', async (req, res) => {
  try {
    const subjects = await Subject.find().sort({ code: 1 });
    res.json({ subjects });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load subjects' });
  }
});

// POST /api/admin/subjects - Create a new subject
router.post('/subjects', async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const code = req.body.code?.trim().toUpperCase();

    if (!name) {
      return res.status(400).json({ message: 'Subject name is required' });
    }
    if (!code) {
      return res.status(400).json({ message: 'Subject code is required' });
    }

    const existing = await Subject.findOne({ code });
    if (existing) {
      return res.status(409).json({ message: 'A subject with this code already exists' });
    }

    const created = await Subject.create({ name, code });
    res.status(201).json({ message: 'Subject created', subject: created });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create subject: ' + error.message });
  }
});

// PUT /api/admin/subjects/:id - Update a subject
router.put('/subjects/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid subject ID' });
    }

    const name = req.body.name?.trim();
    const code = req.body.code?.trim().toUpperCase();

    if (!name) {
      return res.status(400).json({ message: 'Subject name is required' });
    }
    if (!code) {
      return res.status(400).json({ message: 'Subject code is required' });
    }

    const duplicate = await Subject.findOne({ _id: { $ne: req.params.id }, code });
    if (duplicate) {
      return res.status(409).json({ message: 'Another subject with this code already exists' });
    }

    const updated = await Subject.findByIdAndUpdate(
      req.params.id,
      { name, code },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    res.json({ message: 'Subject updated', subject: updated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update subject: ' + error.message });
  }
});

// DELETE /api/admin/subjects/:id - Delete a subject if unused
router.delete('/subjects/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid subject ID' });
    }

    const hasAssignments = await Assignment.exists({ subject: req.params.id });
    if (hasAssignments) {
      return res.status(400).json({
        message: 'Cannot delete subject because assignments are linked to it',
      });
    }

    const deleted = await Subject.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    res.json({ message: 'Subject deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete subject: ' + error.message });
  }
});

/* ===========================
 * TEACHERS MANAGEMENT
 * =========================== */

// GET /api/admin/teachers - List all teachers
router.get('/teachers', async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' })
      .select('-passwordHash')
      .sort({ name: 1 });
    res.json({ teachers });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load teachers' });
  }
});

// POST /api/admin/teachers - Create a teacher (admin only)
router.post('/teachers', async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.toLowerCase().trim();
    const password = req.body.password;

    if (!name) {
      return res.status(400).json({ message: 'Teacher name is required' });
    }
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'A valid email is required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const teacher = await User.create({
      name,
      email,
      passwordHash,
      role: 'teacher',
      class: null,
    });

    res.status(201).json({
      message: 'Teacher created',
      teacher: {
        _id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        role: teacher.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create teacher: ' + error.message });
  }
});

// PUT /api/admin/teachers/:id - Update teacher details (and optional password)
router.put('/teachers/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid teacher ID' });
    }

    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const name = req.body.name?.trim();
    const email = req.body.email?.toLowerCase().trim();
    const password = req.body.password;

    if (!name) {
      return res.status(400).json({ message: 'Teacher name is required' });
    }
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'A valid email is required' });
    }

    const duplicate = await User.findOne({ _id: { $ne: teacher._id }, email });
    if (duplicate) {
      return res.status(409).json({ message: 'Another account with this email already exists' });
    }

    teacher.name = name;
    teacher.email = email;

    if (password && password.length > 0) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long' });
      }
      const salt = await bcrypt.genSalt(10);
      teacher.passwordHash = await bcrypt.hash(password, salt);
    }

    await teacher.save();

    res.json({
      message: 'Teacher updated',
      teacher: {
        _id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        role: teacher.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update teacher: ' + error.message });
  }
});

// DELETE /api/admin/teachers/:id - Delete teacher if they have no assignments
router.delete('/teachers/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid teacher ID' });
    }

    const hasAssignments = await Assignment.exists({ teacher: req.params.id });
    if (hasAssignments) {
      return res.status(400).json({
        message: 'Cannot delete teacher because assignments are linked to them',
      });
    }

    const deleted = await User.findOneAndDelete({ _id: req.params.id, role: 'teacher' });
    if (!deleted) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    res.json({ message: 'Teacher deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete teacher: ' + error.message });
  }
});

/* ===========================
 * STUDENTS MANAGEMENT
 * =========================== */

// GET /api/admin/students - List all students (optionally filtered by classId)
router.get('/students', async (req, res) => {
  try {
    const filter = { role: 'student' };
    if (req.query.classId) {
      if (!isValidId(req.query.classId)) {
        return res.status(400).json({ message: 'Invalid class filter ID' });
      }
      filter.class = req.query.classId;
    }

    const students = await User.find(filter)
      .select('-passwordHash')
      .populate('class', 'name')
      .sort({ name: 1 });

    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load students' });
  }
});

// POST /api/admin/students - Admin creates a student
router.post('/students', async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.toLowerCase().trim();
    const password = req.body.password;
    const classId = req.body.classId;

    if (!name) {
      return res.status(400).json({ message: 'Student name is required' });
    }
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'A valid email is required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }
    if (!classId || !isValidId(classId)) {
      return res.status(400).json({ message: 'Please select a valid class' });
    }

    const selectedClass = await ClassModel.findById(classId);
    if (!selectedClass) {
      return res.status(400).json({ message: 'Selected class does not exist' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const student = await User.create({
      name,
      email,
      passwordHash,
      role: 'student',
      class: selectedClass._id,
    });

    await student.populate('class', 'name');

    res.status(201).json({
      message: 'Student created',
      student: {
        _id: student._id,
        name: student.name,
        email: student.email,
        role: student.role,
        class: student.class,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create student: ' + error.message });
  }
});

// PUT /api/admin/students/:id - Update student details, class, and optional password
router.put('/students/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid student ID' });
    }

    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const name = req.body.name?.trim();
    const email = req.body.email?.toLowerCase().trim();
    const classId = req.body.classId;
    const password = req.body.password;

    if (!name) {
      return res.status(400).json({ message: 'Student name is required' });
    }
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'A valid email is required' });
    }
    if (!classId || !isValidId(classId)) {
      return res.status(400).json({ message: 'Please select a valid class' });
    }

    const selectedClass = await ClassModel.findById(classId);
    if (!selectedClass) {
      return res.status(400).json({ message: 'Selected class does not exist' });
    }

    const duplicate = await User.findOne({ _id: { $ne: student._id }, email });
    if (duplicate) {
      return res.status(409).json({ message: 'Another account with this email already exists' });
    }

    student.name = name;
    student.email = email;
    student.class = selectedClass._id;

    if (password && password.length > 0) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long' });
      }
      const salt = await bcrypt.genSalt(10);
      student.passwordHash = await bcrypt.hash(password, salt);
    }

    await student.save();
    await student.populate('class', 'name');

    res.json({
      message: 'Student updated',
      student: {
        _id: student._id,
        name: student.name,
        email: student.email,
        role: student.role,
        class: student.class,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update student: ' + error.message });
  }
});

// DELETE /api/admin/students/:id - Delete student (blocks if submissions exist to avoid orphaned files)
router.delete('/students/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid student ID' });
    }

    const hasSubmissions = await Submission.exists({ student: req.params.id });
    if (hasSubmissions) {
      return res.status(400).json({
        message: 'Cannot delete student who already has assignment submissions',
      });
    }

    const deleted = await User.findOneAndDelete({ _id: req.params.id, role: 'student' });
    if (!deleted) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({ message: 'Student deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete student: ' + error.message });
  }
});

module.exports = router;
