import { Router } from 'express';
import {
  signupUser,
  loginUser,
  getUserById,
  updateUserProfile,
  changeUserPassword,
  updateUserPreferences
} from '../services/authService.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, role } = req.body || {};
    const result = await signupUser({ name, email, password, role });
    res.status(201).json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const result = await loginUser({ email, password });
    res.json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await getUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', requireAuth, async (req, res) => {
  try {
    const user = await updateUserProfile(req.user.userId, req.body || {});
    res.json({ user });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.put('/password', requireAuth, async (req, res) => {
  try {
    const result = await changeUserPassword(req.user.userId, req.body || {});
    res.json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.put('/preferences', requireAuth, async (req, res) => {
  try {
    const user = await updateUserPreferences(req.user.userId, req.body || {});
    res.json({ user });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.get('/session', requireAuth, (req, res) => {
  res.json({
    session: {
      userId: req.user.userId,
      email: req.user.email,
      name: req.user.name,
      role: req.user.role,
      issuedAt: req.user.iat ? new Date(req.user.iat * 1000).toISOString() : null,
      expiresAt: req.user.exp ? new Date(req.user.exp * 1000).toISOString() : null
    }
  });
});

export default router;
