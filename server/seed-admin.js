import "dotenv/config";
import fs from "fs";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { adminAuth } from "./config/firebaseAdmin.js";
import User from "./models/User.js";

const MONGO_ONLY = process.argv.includes("--mongo-only");

const WEAK_PASSWORDS = new Set([
  "changeme123!",
  "changeme123",
  "password",
  "password123",
  "admin123",
  "admin@123",
  "12345678",
  "123456",
  "qwerty",
]);

function validatePassword(password, envKey) {
  if (!password || password.length < 10) {
    throw new Error(`${envKey} must be set and at least 10 characters long.`);
  }
  if (WEAK_PASSWORDS.has(password.toLowerCase())) {
    throw new Error(
      `Refusing to seed admin with a default or weak ${envKey}.`
    );
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    throw new Error(`${envKey} must include both letters and numbers.`);
  }
}

function readAdminConfig({ prefix, role, defaultName }) {
  const email = String(process.env[`${prefix}_EMAIL`] || "")
    .toLowerCase()
    .trim();
  const password = String(process.env[`${prefix}_PASSWORD`] || "");
  const name = String(process.env[`${prefix}_NAME`] || defaultName).trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(`${prefix}_EMAIL must be set to a valid email address.`);
  }

  validatePassword(password, `${prefix}_PASSWORD`);

  return { email, password, name, role };
}

function validateSeedEnvironment() {
  const storeAdmin = readAdminConfig({
    prefix: "STORE_ADMIN",
    role: "store_admin",
    defaultName: "ShopSphere Store Admin",
  });
  const emiAdmin = readAdminConfig({
    prefix: "EMI_ADMIN",
    role: "emi_admin",
    defaultName: "ShopSphere EMI Admin",
  });

  if (storeAdmin.email === emiAdmin.email) {
    throw new Error(
      "STORE_ADMIN_EMAIL and EMI_ADMIN_EMAIL must be distinct email addresses."
    );
  }

  if (!MONGO_ONLY) {
    const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (!credPath || !fs.existsSync(credPath)) {
      throw new Error(
        "GOOGLE_APPLICATION_CREDENTIALS must point to an existing Firebase service account JSON file. " +
          "Download it from Firebase Console -> Project Settings -> Service accounts, set GOOGLE_APPLICATION_CREDENTIALS in server/.env, and re-run. " +
          "Or create both users manually in Firebase Console -> Authentication -> Users and run: npm run seed:admin -- --mongo-only"
      );
    }
  }

  return [storeAdmin, emiAdmin];
}

async function upsertAdminAccount({ email, password, name, role }) {
  if (MONGO_ONLY) {
    await User.findOneAndUpdate(
      { email },
      { $set: { name, email, role } },
      { upsert: true, new: true, runValidators: true }
    );
    console.log(
      `Seeded ${role} in MongoDB only: ${email} (ensure this user exists in Firebase Auth with the matching password)`
    );
    return;
  }

  let fbUser;
  try {
    fbUser = await adminAuth.getUserByEmail(email);
    fbUser = await adminAuth.updateUser(fbUser.uid, {
      password,
      displayName: name,
      emailVerified: true,
    });
  } catch (err) {
    if (err.code === "auth/user-not-found") {
      fbUser = await adminAuth.createUser({
        email,
        password,
        displayName: name,
        emailVerified: true,
      });
    } else {
      throw err;
    }
  }

  await User.findOneAndUpdate(
    { $or: [{ firebaseUid: fbUser.uid }, { email }] },
    {
      $set: {
        firebaseUid: fbUser.uid,
        name,
        email,
        role,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  console.log(`Seeded ${role} in Firebase and MongoDB: ${email}`);
}

async function run() {
  const admins = validateSeedEnvironment();
  await connectDB();

  for (const adminConfig of admins) {
    await upsertAdminAccount(adminConfig);
  }
}

run()
  .catch((err) => {
    console.error("Admin seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
