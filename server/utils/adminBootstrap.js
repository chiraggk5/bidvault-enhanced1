const crypto = require('crypto');
const User = require('../models/User');

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizeUsername(username) {
  return String(username || '').trim();
}

function getAdminConfig() {
  const email = normalizeEmail(process.env.ADMIN_EMAIL || 'admin@bidvault.com');
  const username = normalizeUsername(process.env.ADMIN_USERNAME || 'admin');
  const providedPassword = process.env.ADMIN_PASSWORD || process.env.ADMIN_SECRET;

  if (providedPassword && providedPassword.length >= 12) {
    return { email, username, password: providedPassword, generated: false };
  }

  // Generate a strong one-time password when ADMIN_PASSWORD is not provided.
  const generatedPassword = crypto.randomBytes(18).toString('base64url');
  return { email, username, password: generatedPassword, generated: true };
}

async function ensureAdminUser() {
  const { email, username, password, generated } = getAdminConfig();
  const resetPassword = String(process.env.ADMIN_RESET_PASSWORD || '').toLowerCase() === 'true';

  let user = await User.findOne({ email });
  if (!user) {
    user = await User.findOne({ username });
  }

  if (user) {
    let updated = false;

    if (!user.isAdmin) {
      user.isAdmin = true;
      updated = true;
    }

    if (resetPassword) {
      user.password = password;
      updated = true;
    }

    if (updated) {
      await user.save();
      return {
        created: false,
        promoted: true,
        passwordChanged: resetPassword,
        generatedPassword: generated && resetPassword,
        email,
        username,
        password: resetPassword ? password : null
      };
    }

    return {
      created: false,
      promoted: false,
      passwordChanged: false,
      generatedPassword: false,
      email,
      username,
      password: null
    };
  }

  const created = await User.create({
    email,
    username,
    password,
    isAdmin: true
  });

  return {
    created: true,
    promoted: false,
    passwordChanged: false,
    generatedPassword: generated,
    email: created.email,
    username: created.username,
    password
  };
}

function logAdminBootstrapResult(result) {
  if (result.created) {
    console.log(`✅ Admin account ready: ${result.email}`);
  } else if (result.promoted && result.passwordChanged) {
    console.log(`✅ Existing user promoted to admin and password reset: ${result.email}`);
  } else if (result.promoted) {
    console.log(`✅ Existing user promoted to admin: ${result.email}`);
  } else {
    console.log(`ℹ️ Admin account already present: ${result.email}`);
  }

  if (result.password) {
    if (result.generatedPassword) {
      console.log(`🔐 Generated admin password (save now): ${result.password}`);
      console.log('ℹ️ Set ADMIN_PASSWORD (or ADMIN_SECRET) in .env to use a fixed secure password.');
    } else if (result.passwordChanged) {
      console.log('🔐 Admin password reset from ADMIN_PASSWORD/ADMIN_SECRET.');
    }
  }
}

module.exports = {
  ensureAdminUser,
  logAdminBootstrapResult
};
