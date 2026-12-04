const mongoose = require('mongoose');

// User schema covers all three roles: student, teacher, and admin.
// Only students belong to a Class; teachers and admins keep class as null.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
    },
    role: {
      type: String,
      enum: ['student', 'teacher', 'admin'],
      required: [true, 'Role is required'],
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
      // Require class only when the user is a student
      validate: {
        validator: function (value) {
          if (this.role === 'student') {
            return value != null;
          }
          return true;
        },
        message: 'Student must belong to a class',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
