# 📱 Social Media Platform

A professional social media platform built with **Node.js 20 + Express.js** backend and a clean vanilla **HTML/CSS/JS** frontend.

---

## 📁 Project Structure

```
pulse-social/
├── server.js              ← Express app entry point
├── package.json
├── data/
│   └── db.js              ← In-memory database + seed data
├── middleware/
│   └── auth.js            ← Session authentication middleware
├── routes/
│   ├── auth.js            ← Register, login, logout, /me
│   ├── users.js           ← Profiles, follow/unfollow, search
│   └── posts.js           ← CRUD posts, likes, comments
└── public/                ← Static frontend (served by Express)
    ├── index.html         ← Single-page app shell
    ├── css/
    │   └── style.css      ← Design system + all styles
    └── js/
        └── app.js         ← Frontend logic, API calls, rendering
```

---

## ⚡ Quick Start

### 1. Install dependencies
```bash
cd pulse-social
npm install
```

### 2. Start the server
```bash
npm start
# or for development with auto-reload:
npm run dev
```

### 3. Open your browser
```
http://localhost:3000
```

---

## 🔐 Demo Accounts

| Username       | Password  | Bio                        |
|---------------|-----------|----------------------------|
| `aryan_dev`   | `pass123` | Full-Stack Engineer        |
| `zara_designs`| `pass123` | UI/UX Designer             |
| `raza_shoots` | `pass123` | Photographer & Filmmaker   |
| `layla_codes` | `pass123` | CS Student & ML Enthusiast |

Or **create your own account** from the Register tab!

---

## ✨ Features

### User System
- ✅ Register / Login / Logout with session-based auth
- ✅ Passwords hashed with bcrypt
- ✅ Edit profile (name + bio)
- ✅ View other users' profiles

### Posts
- ✅ Create posts (up to 600 chars)
- ✅ Auto-detect #hashtags
- ✅ Delete your own posts
- ✅ Home feed (only your + followed users)
- ✅ Explore feed (all posts + search)

### Likes
- ✅ Like / unlike posts
- ✅ Like / unlike comments
- ✅ Real-time count updates

### Comments
- ✅ Comment on any post
- ✅ Inline comment section per post
- ✅ Like comments

### Follow System
- ✅ Follow / unfollow users
- ✅ Follower / following counts
- ✅ "Who to Follow" suggestions
- ✅ Feed filtered by who you follow

### UI/UX
- ✅ Responsive (mobile-friendly)
- ✅ Keyboard shortcuts (H, E, N, P)
- ✅ Toast notifications
- ✅ Loading states
- ✅ Animated transitions

---

## 🛠 Tech Stack

| Layer     | Technology           |
|-----------|---------------------|
| Runtime   | Node.js 20           |
| Backend   | Express.js 4.x       |
| Auth      | Session + bcryptjs   |
| Database  | In-memory (JSON)     |
| Frontend  | HTML5 + CSS3 + JS ES2022 |
| Fonts     | Clash Display + Satoshi |

> **Production upgrade:** Replace the in-memory `data/db.js` with MongoDB (mongoose) or PostgreSQL (pg/prisma) for persistence.

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint             | Description        |
|--------|---------------------|--------------------|
| POST   | `/api/auth/register` | Create account     |
| POST   | `/api/auth/login`    | Sign in            |
| POST   | `/api/auth/logout`   | Sign out           |
| GET    | `/api/auth/me`       | Get current user   |

### Posts
| Method | Endpoint                              | Description          |
|--------|--------------------------------------|----------------------|
| GET    | `/api/posts/feed`                    | Your feed            |
| GET    | `/api/posts/explore?q=`              | All posts / search   |
| POST   | `/api/posts`                         | Create post          |
| DELETE | `/api/posts/:id`                     | Delete your post     |
| POST   | `/api/posts/:id/like`                | Toggle like          |
| POST   | `/api/posts/:id/comments`            | Add comment          |
| POST   | `/api/posts/:id/comments/:cid/like`  | Toggle comment like  |

### Users
| Method | Endpoint                    | Description            |
|--------|-----------------------------|------------------------|
| GET    | `/api/users`                | Suggestions / search   |
| GET    | `/api/users/:username`      | User profile + posts   |
| POST   | `/api/users/:username/follow` | Toggle follow        |
| PATCH  | `/api/users/me/profile`     | Update your profile    |
