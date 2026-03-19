// routes/users.js
import { Router } from 'express';
import { db, getUserByUsername, getUserById, sanitizeUser, generateId } from '../data/db.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/users/:username
router.get('/:username', optionalAuth, (req, res) => {
  const user = getUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const userPosts = db.posts
    .filter(p => p.authorId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(p => enrichPost(p, req.user));

  const isFollowing = req.user ? req.user.following.includes(user.id) : false;
  const isMe = req.user ? req.user.id === user.id : false;

  return res.json({
    user: sanitizeUser(user),
    postCount: userPosts.length,
    isFollowing,
    isMe,
    posts: userPosts,
  });
});

// POST /api/users/:username/follow
router.post('/:username/follow', requireAuth, (req, res) => {
  const target = getUserByUsername(req.params.username);
  if (!target) return res.status(404).json({ error: 'User not found.' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'Cannot follow yourself.' });

  const currentUser = req.user;
  const isFollowing = currentUser.following.includes(target.id);

  if (isFollowing) {
    currentUser.following = currentUser.following.filter(id => id !== target.id);
    target.followers = target.followers.filter(id => id !== currentUser.id);
  } else {
    currentUser.following.push(target.id);
    target.followers.push(currentUser.id);
  }

  return res.json({
    isFollowing: !isFollowing,
    followerCount: target.followers.length,
  });
});

// GET /api/users/:username/followers
router.get('/:username/followers', (req, res) => {
  const user = getUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const followers = user.followers.map(id => sanitizeUser(getUserById(id))).filter(Boolean);
  return res.json({ followers });
});

// GET /api/users/:username/following
router.get('/:username/following', (req, res) => {
  const user = getUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const following = user.following.map(id => sanitizeUser(getUserById(id))).filter(Boolean);
  return res.json({ following });
});

// PATCH /api/users/me/profile
router.patch('/me/profile', requireAuth, (req, res) => {
  const { name, bio } = req.body;
  const user = req.user;
  if (name && name.trim()) user.name = name.trim().slice(0, 60);
  if (bio !== undefined) user.bio = bio.slice(0, 200);
  return res.json({ user: sanitizeUser(user) });
});

// GET /api/users (suggestions — people not followed)
router.get('/', requireAuth, (req, res) => {
  const { q } = req.query;
  let users = db.users.filter(u => u.id !== req.user.id);

  if (q) {
    const query = q.toLowerCase();
    users = users.filter(u =>
      u.username.includes(query) || u.name.toLowerCase().includes(query)
    );
  } else {
    users = users.filter(u => !req.user.following.includes(u.id)).slice(0, 6);
  }

  return res.json({
    users: users.map(u => ({
      ...sanitizeUser(u),
      isFollowing: req.user.following.includes(u.id),
    })),
  });
});

function enrichPost(post, currentUser) {
  const author = getUserById(post.authorId);
  return {
    ...post,
    author: sanitizeUser(author),
    likeCount: post.likes.length,
    commentCount: post.comments.length,
    isLiked: currentUser ? post.likes.includes(currentUser.id) : false,
    comments: post.comments.map(c => ({
      ...c,
      author: sanitizeUser(getUserById(c.authorId)),
      likeCount: c.likes.length,
      isLiked: currentUser ? c.likes.includes(currentUser.id) : false,
    })),
  };
}

export default router;
