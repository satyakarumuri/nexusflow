import crypto from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import { getCollections } from '../config/db.js';
import { recordActivity } from './activityService.js';

const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAuthSecret() {
  return process.env.AUTH_SECRET || 'nexusflow-dev-secret-change-me';
}

function toBase64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function fromBase64Url(input) {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

/**
 * Hashes a plain-text password using scrypt with a random 16-byte salt.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Verifies a plain-text password against a stored salt:hash string in constant time.
 */
export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) {
    return false;
  }
  const [salt, keyHex] = storedHash.split(':');
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, actual);
}

/**
 * Signs an HS256-compatible token containing user claims and expiration timestamp.
 */
export function signAuthToken(payload, ttlSeconds = TOKEN_TTL_SECONDS) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = toBase64Url(
    JSON.stringify({
      ...payload,
      iat: nowSec,
      exp: nowSec + ttlSeconds
    })
  );
  const signingInput = `${header}.${body}`;
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(signingInput)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${signingInput}.${sig}`;
}

/**
 * Verifies a signed token's HMAC signature and expiration, returning its decoded claims.
 */
export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Authentication token is required.');
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid authentication token format.');
  }

  const [header, body, providedSig] = parts;
  const signingInput = `${header}.${body}`;
  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(signingInput)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error('Invalid authentication token signature.');
  }

  const claims = JSON.parse(fromBase64Url(body));
  const nowSec = Math.floor(Date.now() / 1000);
  if (!claims.exp || claims.exp <= nowSec) {
    throw new Error('Authentication token has expired.');
  }
  return claims;
}

const DEFAULT_PREFERENCES = {
  alertNotifications: true,
  criticalOnly: false,
  theme: 'light',
  defaultRange: '1h'
};

function sanitizeUser(doc) {
  return {
    userId: doc.userId,
    name: doc.name,
    email: doc.email,
    role: doc.role,
    phone: doc.phone || '',
    company: doc.company || '',
    avatarUrl: doc.avatarUrl || '',
    preferences: { ...DEFAULT_PREFERENCES, ...(doc.preferences || {}) },
    createdAt: doc.createdAt
  };
}

/**
 * Registers a new NexusFlow user in MongoDB and returns a signed auth token.
 */
export async function signupUser({ name, email, password, role = 'Floor Manager' }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanRole = String(role || 'Floor Manager').trim() || 'Floor Manager';

  if (cleanName.length < 2) {
    const err = new Error('Full name must be at least 2 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    const err = new Error('Please enter a valid email address.');
    err.statusCode = 400;
    throw err;
  }
  if (!password || String(password).length < 6) {
    const err = new Error('Password must be at least 6 characters.');
    err.statusCode = 400;
    throw err;
  }

  const { users } = getCollections();
  const existing = await users.findOne({ email: cleanEmail });
  if (existing) {
    const err = new Error('An account with this email already exists.');
    err.statusCode = 409;
    throw err;
  }

  const userDoc = {
    userId: uuidv4(),
    name: cleanName,
    email: cleanEmail,
    role: cleanRole,
    phone: '',
    company: '',
    avatarUrl: '',
    preferences: { ...DEFAULT_PREFERENCES },
    passwordHash: hashPassword(String(password)),
    createdAt: new Date()
  };

  await users.insertOne(userDoc);
  const user = sanitizeUser(userDoc);
  const token = signAuthToken({
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role
  });

  await recordActivity({
    type: 'user.signup',
    category: 'auth',
    title: `Account registered: ${user.name}`,
    description: `${user.email} (${user.role})`,
    actor: user.email,
    entityId: user.userId
  });

  return { user, token };
}

/**
 * Authenticates an existing user by email and password, returning user profile and token.
 */
export async function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    const err = new Error('Email and password are required.');
    err.statusCode = 400;
    throw err;
  }

  const { users } = getCollections();
  const userDoc = await users.findOne({ email: cleanEmail });
  if (!userDoc || !verifyPassword(String(password), userDoc.passwordHash)) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const user = sanitizeUser(userDoc);
  const token = signAuthToken({
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role
  });

  await recordActivity({
    type: 'user.login',
    category: 'auth',
    title: `User signed in: ${user.name}`,
    description: `${user.email} authenticated via password`,
    actor: user.email,
    entityId: user.userId
  });

  return { user, token };
}

/**
 * Fetches a user profile by userId for session verification.
 */
export async function getUserById(userId) {
  const { users } = getCollections();
  const userDoc = await users.findOne({ userId });
  return userDoc ? sanitizeUser(userDoc) : null;
}

/**
 * Updates profile information (name, role, phone, company, avatarUrl) for an authenticated user.
 */
export async function updateUserProfile(userId, updates = {}) {
  const { users } = getCollections();
  const existing = await users.findOne({ userId });
  if (!existing) {
    const err = new Error('User account not found.');
    err.statusCode = 404;
    throw err;
  }

  const nextName =
    updates.name !== undefined ? String(updates.name).trim() : existing.name;
  if (nextName.length < 2) {
    const err = new Error('Full name must be at least 2 characters.');
    err.statusCode = 400;
    throw err;
  }

  const patch = {
    name: nextName,
    role:
      updates.role !== undefined ? String(updates.role).trim() || existing.role : existing.role,
    phone: updates.phone !== undefined ? String(updates.phone).trim() : existing.phone || '',
    company:
      updates.company !== undefined ? String(updates.company).trim() : existing.company || '',
    avatarUrl:
      updates.avatarUrl !== undefined
        ? String(updates.avatarUrl).trim()
        : existing.avatarUrl || '',
    updatedAt: new Date()
  };

  await users.updateOne({ userId }, { $set: patch });
  const updated = await users.findOne({ userId });
  const user = sanitizeUser(updated);

  await recordActivity({
    type: 'user.profile_updated',
    category: 'auth',
    title: `Profile updated: ${user.name}`,
    description: `Updated personal details for ${user.email}`,
    actor: user.email,
    entityId: user.userId
  });

  return user;
}

/**
 * Changes password after verifying current password.
 */
export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    const err = new Error('Current and new passwords are required.');
    err.statusCode = 400;
    throw err;
  }
  if (String(newPassword).length < 6) {
    const err = new Error('New password must be at least 6 characters.');
    err.statusCode = 400;
    throw err;
  }

  const { users } = getCollections();
  const userDoc = await users.findOne({ userId });
  if (!userDoc || !verifyPassword(String(currentPassword), userDoc.passwordHash)) {
    const err = new Error('Current password is incorrect.');
    err.statusCode = 401;
    throw err;
  }

  await users.updateOne(
    { userId },
    { $set: { passwordHash: hashPassword(String(newPassword)), updatedAt: new Date() } }
  );

  await recordActivity({
    type: 'user.password_changed',
    category: 'auth',
    title: `Password changed: ${userDoc.name}`,
    description: `${userDoc.email} updated account password`,
    actor: userDoc.email,
    entityId: userDoc.userId
  });

  return { changed: true };
}

/**
 * Persists user notification, appearance, and dashboard preferences in MongoDB.
 */
export async function updateUserPreferences(userId, prefs = {}) {
  const { users } = getCollections();
  const existing = await users.findOne({ userId });
  if (!existing) {
    const err = new Error('User account not found.');
    err.statusCode = 404;
    throw err;
  }

  const merged = {
    ...DEFAULT_PREFERENCES,
    ...(existing.preferences || {}),
    ...(prefs.alertNotifications !== undefined
      ? { alertNotifications: Boolean(prefs.alertNotifications) }
      : {}),
    ...(prefs.criticalOnly !== undefined ? { criticalOnly: Boolean(prefs.criticalOnly) } : {}),
    ...(prefs.theme === 'dark' || prefs.theme === 'light' ? { theme: prefs.theme } : {}),
    ...(typeof prefs.defaultRange === 'string' ? { defaultRange: prefs.defaultRange } : {})
  };

  await users.updateOne(
    { userId },
    { $set: { preferences: merged, updatedAt: new Date() } }
  );

  const updated = await users.findOne({ userId });
  return sanitizeUser(updated);
}
