// middleware/auth.js
import { db, getUserById } from '../data/db.js';

export function requireAuth(req, res, next) {
  const sessionId = req.headers['x-session-id'];
  if (!sessionId || !db.sessions.has(sessionId)) {
    return res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }
  const userId = db.sessions.get(sessionId);
  const user = getUserById(userId);
  if (!user) {
    db.sessions.delete(sessionId);
    return res.status(401).json({ error: 'Session expired.' });
  }
  req.user = user;
  next();
}

export function optionalAuth(req, res, next) {
  const sessionId = req.headers['x-session-id'];
  if (sessionId && db.sessions.has(sessionId)) {
    const userId = db.sessions.get(sessionId);
    req.user = getUserById(userId);
  }
  next();
}
