// data/db.js — In-memory database (replace with MongoDB/PostgreSQL in production)
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

const hashSync = (pw) => bcrypt.hashSync(pw, 10);

export const db = {
  users: [
    {
      id: 'u1',
      username: 'aryan_dev',
      name: 'Aryan Khan',
      email: 'aryan@pulse.io',
      password: hashSync('pass123'),
      bio: 'Full-Stack Engineer · Open Source Lover · Building the future 🚀',
      avatar: null,
      followers: ['u2', 'u3'],
      following: ['u2', 'u3', 'u4'],
      createdAt: new Date('2024-01-15'),
    },
    {
      id: 'u2',
      username: 'zara_designs',
      name: 'Zara Ahmed',
      email: 'zara@pulse.io',
      password: hashSync('pass123'),
      bio: 'UI/UX Designer · Typography nerd · Crafting pixel-perfect experiences ✨',
      avatar: null,
      followers: ['u1', 'u4'],
      following: ['u1', 'u3'],
      createdAt: new Date('2024-02-01'),
    },
    {
      id: 'u3',
      username: 'raza_shoots',
      name: 'Raza Mirza',
      email: 'raza@pulse.io',
      password: hashSync('pass123'),
      bio: 'Photographer · Filmmaker · Visual storyteller 📷',
      avatar: null,
      followers: ['u1', 'u2'],
      following: ['u1'],
      createdAt: new Date('2024-02-10'),
    },
    {
      id: 'u4',
      username: 'layla_codes',
      name: 'Layla Sheikh',
      email: 'layla@pulse.io',
      password: hashSync('pass123'),
      bio: 'CS Student · AI/ML enthusiast · Coffee-powered programmer ☕',
      avatar: null,
      followers: ['u1'],
      following: ['u2', 'u3'],
      createdAt: new Date('2024-03-05'),
    },
  ],

  posts: [
    {
      id: 'p1',
      authorId: 'u2',
      content: 'Just redesigned our entire design system from scratch. The key insight? Constraints breed creativity. Limiting your color palette to 5 shades forces you to think harder about hierarchy. Shipping tomorrow 🎨',
      tags: ['design', 'ux', 'creativity'],
      likes: ['u1', 'u3', 'u4'],
      comments: [],
      createdAt: new Date(Date.now() - 7200000),
    },
    {
      id: 'p2',
      authorId: 'u1',
      content: 'Built a real-time collaboration feature in 48 hours using WebSockets + Redis pub/sub. The hardest part wasn\'t the tech — it was handling edge cases when users disconnect mid-session. Lesson: always design for failure first.\n\n#nodejs #backend #webdev',
      tags: ['nodejs', 'backend', 'webdev'],
      likes: ['u2', 'u4'],
      comments: [
        {
          id: 'c1',
          authorId: 'u3',
          content: 'This is exactly what I needed to read today. Working on something similar. Would love to chat more about the Redis setup 🙌',
          likes: ['u1'],
          createdAt: new Date(Date.now() - 3600000),
        }
      ],
      createdAt: new Date(Date.now() - 14400000),
    },
    {
      id: 'p3',
      authorId: 'u3',
      content: 'Golden hour in Lahore\'s old city. There\'s something about the way ancient architecture holds light differently than modern buildings — every shadow tells a story that\'s centuries old. 📷\n\n#photography #lahore #goldenHour',
      tags: ['photography', 'lahore', 'goldenHour'],
      likes: ['u1', 'u2'],
      comments: [],
      createdAt: new Date(Date.now() - 28800000),
    },
    {
      id: 'p4',
      authorId: 'u4',
      content: 'Hot take: most ML tutorials are teaching you the wrong things. They focus on accuracy metrics when real-world ML is 80% data cleaning, 15% feature engineering, and 5% actual model selection.\n\nChange my mind. ⚡',
      tags: ['machinelearning', 'ai', 'datascience'],
      likes: ['u1', 'u2', 'u3'],
      comments: [
        {
          id: 'c2',
          authorId: 'u2',
          content: 'Cannot agree more. Spent 3 weeks cleaning a dataset last month. The model training took 2 hours 😂',
          likes: ['u4', 'u3'],
          createdAt: new Date(Date.now() - 10800000),
        }
      ],
      createdAt: new Date(Date.now() - 43200000),
    },
  ],

  sessions: new Map(),
  nextId: 100,
};

export function getUserById(id) {
  return db.users.find(u => u.id === id) || null;
}

export function getUserByUsername(username) {
  return db.users.find(u => u.username === username) || null;
}

export function getPostById(id) {
  return db.posts.find(p => p.id === id) || null;
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

export function generateId(prefix = 'id') {
  return `${prefix}_${uuidv4().slice(0, 8)}`;
}
