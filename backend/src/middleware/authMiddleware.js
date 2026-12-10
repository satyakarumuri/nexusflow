import { verifyAuthToken } from '../services/authService.js';

/**
 * Express middleware enforcing a valid Bearer auth token on protected routes.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  try {
    req.user = verifyAuthToken(match[1]);
    return next();
  } catch (err) {
    return res.status(401).json({ error: err.message });
  }
}
