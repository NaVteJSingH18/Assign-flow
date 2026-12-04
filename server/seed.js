const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const User = require('./models/User');

/**
 * Seeds the initial Admin user into MongoDB using ADMIN_* values from server/.env.
 * Safe to run multiple times — skips creation if the admin email already exists.
 */
async function seedAdmin() {
  const adminName = process.env.ADMIN_NAME;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminName || !adminEmail || !adminPassword) {
    console.error('Error: ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set in server/.env');
    process.exit(1);
  }

  try {
    await connectDB();

    const normalizedEmail = adminEmail.trim().toLowerCase();
    const existingAdmin = await User.findOne({ email: normalizedEmail });

    if (existingAdmin) {
      console.log(`Admin already exists (${existingAdmin.email}). Skipping seed.`);
      return;
    }

    const passwordHash = await bcrypt.hash(adminPassword, 10);

    const admin = await User.create({
      name: adminName.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'admin',
      class: null,
    });

    console.log(`Admin user created successfully: ${admin.name} (${admin.email})`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedAdmin();
