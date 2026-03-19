// routes/auth.js
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db, getUserByUsername, sanitizeUser, generateId } from '../data/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    if (!name || !username || !email || !password)
      return res.status(400).json({ error: 'All fields are required.' });

    if (username.length < 3 || username.length > 20)
      return res.status(400).json({ error: 'Username must be 3-20 characters.' });

    if (!/^[a-zA-Z0-9_]+$/.test(username))
      return res.status(400).json({ error: 'Username: only letters, numbers, underscores.' });

    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    if (getUserByUsername(username))
      return res.status(409).json({ error: 'Username already taken.' });

    if (db.users.find(u => u.email === email))
      return res.status(409).json({ error: 'Email already registered.' });

    const hashed = await bcrypt.hash(password, 10);
    const user = {
      id: generateId('u'),
      username: username.toLowerCase(),
      name: name.trim(),
      email: email.toLowerCase(),
      password: hashed,
      bio: '👋 New to Social Media Platform!',
      avatar: null,
      followers: [],
      following: [],
      createdAt: new Date(),
    };

    db.users.push(user);

    const sessionId = uuidv4();
    db.sessions.set(sessionId, user.id);

    return res.status(201).json({ sessionId, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'Username and password required.' });

    const user = getUserByUsername(username.toLowerCase());
    if (!user)
      return res.status(401).json({ error: 'Invalid credentials.' });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ error: 'Invalid credentials.' });

    const sessionId = uuidv4();
    db.sessions.set(sessionId, user.id);

    return res.json({ sessionId, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/auth/logout
router.post('/logout', requireAuth, (req, res) => {
  const sessionId = req.headers['x-session-id'];
  db.sessions.delete(sessionId);
  return res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

export default router;
