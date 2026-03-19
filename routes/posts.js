// routes/posts.js
import { Router } from 'express';
import { db, getUserById, getPostById, sanitizeUser, generateId } from '../data/db.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = Router();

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

// GET /api/posts/feed  — posts from people I follow + myself
router.get('/feed', requireAuth, (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const feedIds = [req.user.id, ...req.user.following];
  const posts = db.posts
    .filter(p => feedIds.includes(p.authorId))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice((page - 1) * limit, page * limit)
    .map(p => enrichPost(p, req.user));

  return res.json({ posts, page: Number(page) });
});

// GET /api/posts/explore — all posts
router.get('/explore', optionalAuth, (req, res) => {
  const { q } = req.query;
  let posts = [...db.posts].sort((a, b) => b.createdAt - a.createdAt);
  if (q) {
    const query = q.toLowerCase();
    posts = posts.filter(p =>
      p.content.toLowerCase().includes(query) ||
      p.tags.some(t => t.toLowerCase().includes(query.replace('#', '')))
    );
  }
  return res.json({ posts: posts.map(p => enrichPost(p, req.user)) });
});

// GET /api/posts/:id
router.get('/:id', optionalAuth, (req, res) => {
  const post = getPostById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  return res.json({ post: enrichPost(post, req.user) });
});

// POST /api/posts
router.post('/', requireAuth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim())
    return res.status(400).json({ error: 'Post content is required.' });
  if (content.length > 600)
    return res.status(400).json({ error: 'Post too long (max 600 chars).' });

  const tagMatches = content.match(/#(\w+)/g) || [];
  const tags = tagMatches.map(t => t.slice(1).toLowerCase());

  const post = {
    id: generateId('p'),
    authorId: req.user.id,
    content: content.trim(),
    tags,
    likes: [],
    comments: [],
    createdAt: new Date(),
  };
  db.posts.unshift(post);
  return res.status(201).json({ post: enrichPost(post, req.user) });
});

// DELETE /api/posts/:id
router.delete('/:id', requireAuth, (req, res) => {
  const idx = db.posts.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Post not found.' });
  if (db.posts[idx].authorId !== req.user.id)
    return res.status(403).json({ error: 'Not your post.' });
  db.posts.splice(idx, 1);
  return res.json({ message: 'Post deleted.' });
});

// POST /api/posts/:id/like
router.post('/:id/like', requireAuth, (req, res) => {
  const post = getPostById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });

  const idx = post.likes.indexOf(req.user.id);
  if (idx === -1) {
    post.likes.push(req.user.id);
  } else {
    post.likes.splice(idx, 1);
  }

  return res.json({ isLiked: idx === -1, likeCount: post.likes.length });
});

// POST /api/posts/:id/comments
router.post('/:id/comments', requireAuth, (req, res) => {
  const post = getPostById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });

  const { content } = req.body;
  if (!content || !content.trim())
    return res.status(400).json({ error: 'Comment content required.' });
  if (content.length > 300)
    return res.status(400).json({ error: 'Comment too long (max 300 chars).' });

  const comment = {
    id: generateId('c'),
    authorId: req.user.id,
    content: content.trim(),
    likes: [],
    createdAt: new Date(),
  };
  post.comments.push(comment);

  return res.status(201).json({
    comment: {
      ...comment,
      author: sanitizeUser(req.user),
      likeCount: 0,
      isLiked: false,
    },
  });
});

// POST /api/posts/:id/comments/:commentId/like
router.post('/:id/comments/:commentId/like', requireAuth, (req, res) => {
  const post = getPostById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  const comment = post.comments.find(c => c.id === req.params.commentId);
  if (!comment) return res.status(404).json({ error: 'Comment not found.' });

  const idx = comment.likes.indexOf(req.user.id);
  if (idx === -1) comment.likes.push(req.user.id);
  else comment.likes.splice(idx, 1);

  return res.json({ isLiked: idx === -1, likeCount: comment.likes.length });
});

export default router;
