// public/js/app.js — Social Media Platform
// Frontend JS: State, API, Rendering

'use strict';

/* ══════════════════════════════════════════════════
   STATE
══════════════════════════════════════════════════ */
const state = {
  sessionId: localStorage.getItem('smp_session') || null,
  user: JSON.parse(localStorage.getItem('smp_user') || 'null'),
  currentPage: 'feed',
  prevPage: 'feed',
  viewedUser: null,
};

/* ══════════════════════════════════════════════════
   API HELPER
══════════════════════════════════════════════════ */
async function api(method, path, body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (state.sessionId) opts.headers['x-session-id'] = state.sessionId;
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch('/api' + path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

/* ══════════════════════════════════════════════════
   AUTH
══════════════════════════════════════════════════ */
window.switchAuthTab = (tab) => {
  document.querySelectorAll('.auth-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.tab === tab)
  );
  document.getElementById('login-form').style.display  = tab === 'login' ? 'block' : 'none';
  document.getElementById('reg-form').style.display    = tab === 'register' ? 'block' : 'none';
  document.getElementById('auth-form-title').textContent = tab === 'login' ? 'Welcome back' : 'Create account';
  document.getElementById('auth-form-sub').textContent   = tab === 'login'
    ? 'Sign in to your account'
    : 'Create your account today';
};

window.handleLogin = async () => {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');
  errEl.style.display = 'none';

  try {
    const data = await api('POST', '/auth/login', { username, password });
    setSession(data.sessionId, data.user);
    showToast('Welcome back, ' + data.user.name + '! 👋');
  } catch (e) {
    errEl.textContent = e.message;
    errEl.style.display = 'block';
  }
};

window.handleRegister = async () => {
  const name     = document.getElementById('reg-name').value.trim();
  const username = document.getElementById('reg-username').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const errEl    = document.getElementById('reg-error');
  errEl.style.display = 'none';

  try {
    const data = await api('POST', '/auth/register', { name, username, email, password });
    setSession(data.sessionId, data.user);
    showToast('Welcome to Social Media Platform, ' + data.user.name + '! 🎉');
  } catch (e) {
    errEl.textContent = e.message;
    errEl.style.display = 'block';
  }
};

window.handleLogout = async () => {
  try { await api('POST', '/auth/logout'); } catch {}
  clearSession();
  showToast('Signed out. See you soon! 👋');
};

function setSession(sessionId, user) {
  state.sessionId = sessionId;
  state.user = user;
  localStorage.setItem('smp_session', sessionId);
  localStorage.setItem('smp_user', JSON.stringify(user));
  initApp();
}

function clearSession() {
  state.sessionId = null;
  state.user = null;
  localStorage.removeItem('smp_session');
  localStorage.removeItem('smp_user');
  document.getElementById('app').style.display = 'none';
  document.getElementById('auth-screen').style.display = 'flex';
  // Show floating button on auth screen
  const fb = document.getElementById('floating-theme-btn');
  if (fb) fb.style.display = 'flex';
}

/* ══════════════════════════════════════════════════
   APP INIT
══════════════════════════════════════════════════ */
async function initApp() {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  // Hide floating button — sidebar has its own toggle
  const fb = document.getElementById('floating-theme-btn');
  if (fb) fb.style.display = 'none';
  updateSidebarUser();
  await Promise.all([loadFeed(), loadSuggestions(), loadTrending()]);
  renderNotifications();
  // Restore saved avatar to sidebar + create-post avatar
  const savedAvatar = getSavedImage('avatar');
  if (savedAvatar) {
    const sbAvatar = document.getElementById('sb-avatar');
    if (sbAvatar) {
      sbAvatar.style.backgroundImage = `url(${savedAvatar})`;
      sbAvatar.style.backgroundSize  = 'cover';
      sbAvatar.style.backgroundPosition = 'center';
      sbAvatar.textContent = '';
    }
    const createAvatar = document.getElementById('create-avatar');
    if (createAvatar) {
      createAvatar.style.backgroundImage = `url(${savedAvatar})`;
      createAvatar.style.backgroundSize  = 'cover';
      createAvatar.style.backgroundPosition = 'center';
      createAvatar.textContent = '';
    }
  }
}

function updateSidebarUser() {
  const u = state.user;
  if (!u) return;
  document.getElementById('sb-avatar').textContent    = u.name[0].toUpperCase();
  document.getElementById('sb-avatar').className      = 'sidebar-avatar ' + avatarColor(u.name);
  document.getElementById('sb-name').textContent      = u.name;
  document.getElementById('sb-handle').textContent    = '@' + u.username;
  document.getElementById('create-avatar').textContent = u.name[0].toUpperCase();
  document.getElementById('create-avatar').className   = 'post-avatar-sm ' + avatarColor(u.name);
}

/* ══════════════════════════════════════════════════
   NAVIGATION
══════════════════════════════════════════════════ */
window.showPage = (page) => {
  state.prevPage = state.currentPage;
  state.currentPage = page;

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  document.getElementById('page-' + page)?.classList.add('active');
  document.getElementById('nav-' + page)?.classList.add('active');

  if (page === 'feed')          loadFeed();
  if (page === 'explore')       loadExplore();
  if (page === 'notifications') loadNotifications();
  if (page === 'profile')       loadProfile();
};

window.goBack = () => showPage(state.prevPage || 'feed');

/* ══════════════════════════════════════════════════
   FEED
══════════════════════════════════════════════════ */
async function loadFeed() {
  const container = document.getElementById('feed-posts');
  container.innerHTML = loaderHTML();
  try {
    const { posts } = await api('GET', '/posts/feed');
    if (posts.length === 0) {
      container.innerHTML = emptyHTML('🌱', 'Your feed is quiet', 'Follow people or make your first post!');
    } else {
      container.innerHTML = posts.map((p, i) => postHTML(p, i)).join('');
    }
  } catch (e) {
    container.innerHTML = emptyHTML('⚠️', 'Failed to load', e.message);
  }
}

/* ══════════════════════════════════════════════════
   CREATE POST
══════════════════════════════════════════════════ */
window.handlePostInput = () => {
  const val = document.getElementById('post-input').value;
  const counter = document.getElementById('char-counter');
  const len = val.length;
  counter.textContent = len + '/600';
  counter.className = 'char-counter' + (len > 550 ? ' warn' : '');
};

window.createPost = async () => {
  const input = document.getElementById('post-input');
  const content = input.value.trim();
  if (!content) { showToast('Write something first! ✍️'); return; }

  try {
    await api('POST', '/posts', { content });
    input.value = '';
    document.getElementById('char-counter').textContent = '0/600';
    showToast('Posted! 🚀');
    loadFeed();
  } catch (e) {
    showToast('Error: ' + e.message);
  }
};

window.insertTag = () => {
  const input = document.getElementById('post-input');
  const v = input.value;
  input.value = v + (v.endsWith(' ') || v === '' ? '#' : ' #');
  input.focus();
};

/* ══════════════════════════════════════════════════
   LIKES
══════════════════════════════════════════════════ */
window.toggleLike = async (postId, btn) => {
  try {
    const { isLiked, likeCount } = await api('POST', `/posts/${postId}/like`);
    btn.classList.toggle('liked', isLiked);
    btn.querySelector('.like-count').textContent = likeCount;
    btn.querySelector('.action-icon').textContent = isLiked ? '❤️' : '🤍';
    if (isLiked) btn.querySelector('.action-icon').style.animation = 'none';
    setTimeout(() => btn.querySelector('.action-icon').style.animation = '', 10);
  } catch (e) { showToast(e.message); }
};

window.toggleCommentLike = async (postId, commentId, btn) => {
  try {
    const { isLiked, likeCount } = await api('POST', `/posts/${postId}/comments/${commentId}/like`);
    btn.classList.toggle('liked', isLiked);
    btn.innerHTML = (isLiked ? '❤️' : '🤍') + ' ' + likeCount;
  } catch (e) { showToast(e.message); }
};

/* ══════════════════════════════════════════════════
   COMMENTS
══════════════════════════════════════════════════ */
window.toggleComments = (postId) => {
  const wrap = document.getElementById('comments-' + postId);
  if (!wrap) return;
  const isOpen = wrap.style.display === 'block';
  if (isOpen) {
    wrap.style.display = 'none';
  } else {
    wrap.style.display = 'block';
    setTimeout(() => {
      const input = wrap.querySelector('.comment-input');
      if (input) input.focus();
    }, 80);
  }
};

// New unified comment handler — uses data-post attribute
window.doComment = async (inputEl) => {
  if (!inputEl) return;
  const postId = inputEl.dataset.post;
  if (!postId) return;
  const content = inputEl.value.trim();
  if (!content) { showToast('Kuch likho pehle! ✍️'); return; }

  // Disable button to prevent double submit
  const btn = inputEl.nextElementSibling;
  if (btn) btn.disabled = true;
  inputEl.disabled = true;

  try {
    const { comment } = await api('POST', `/posts/${postId}/comments`, { content });
    inputEl.value = '';

    // Show comments section
    const wrap = document.getElementById('comments-' + postId);
    if (wrap) wrap.style.display = 'block';

    // Append new comment
    const list = document.getElementById('comment-list-' + postId);
    if (list) {
      list.insertAdjacentHTML('beforeend', commentHTML(comment, postId));
      list.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // Update comment count
    const countEl = document.querySelector(`[data-comment-count="${postId}"]`);
    if (countEl) countEl.textContent = (parseInt(countEl.textContent) || 0) + 1;

    showToast('Comment post ho gaya! 💬');
  } catch (e) {
    showToast('Error: ' + e.message);
  } finally {
    if (btn) btn.disabled = false;
    inputEl.disabled = false;
    inputEl.focus();
  }
};

// Legacy submitComment — now wraps doComment
window.submitComment = async (postId, btn) => {
  const wrap = document.getElementById('comments-' + postId);
  if (!wrap) return;
  const input = wrap.querySelector('.comment-input');
  if (input) await doComment(input);
};

/* ══════════════════════════════════════════════════
   SHARE POST
══════════════════════════════════════════════════ */
window.sharePost = async (postId) => {
  const url = window.location.origin + '/?post=' + postId;
  const postCard = document.getElementById('post-card-' + postId);
  const bodyEl = postCard ? postCard.querySelector('.post-body') : null;
  const preview = bodyEl ? bodyEl.textContent.substring(0, 80) : '';
  const text = preview ? preview + '...' : 'Check out this post on SocialHub!';

  // Try Web Share API first (works on mobile)
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'SocialHub Post',
        text: text,
        url: url,
      });
      return;
    } catch(e) {
      // User cancelled share — that's fine
      if (e.name === 'AbortError') return;
    }
  }

  // Fallback: Copy to clipboard
  try {
    await navigator.clipboard.writeText(url);
    showToast('🔗 Link clipboard mein copy ho gaya!');
  } catch(e) {
    // Last fallback
    const tempInput = document.createElement('input');
    tempInput.value = url;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
    showToast('🔗 Link copy ho gaya!');
  }
};

/* ══════════════════════════════════════════════════
   DELETE POST
══════════════════════════════════════════════════ */
window.togglePostMenu = (postId, btn) => {
  // Close all others
  document.querySelectorAll('.post-menu').forEach(m => {
    if (m.dataset.for !== postId) m.remove();
  });

  const existing = document.querySelector(`.post-menu[data-for="${postId}"]`);
  if (existing) { existing.remove(); return; }

  const menu = document.createElement('div');
  menu.className = 'post-menu';
  menu.dataset.for = postId;
  menu.innerHTML = `<button class="post-menu-item danger" onclick="deletePost('${postId}')">🗑 Delete post</button>`;
  btn.parentElement.appendChild(menu);

  setTimeout(() => document.addEventListener('click', function handler(e) {
    if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', handler); }
  }), 10);
};

window.deletePost = async (postId) => {
  document.querySelector(`.post-menu[data-for="${postId}"]`)?.remove();
  try {
    await api('DELETE', `/posts/${postId}`);
    document.getElementById('post-card-' + postId)?.remove();
    showToast('Post deleted');
  } catch (e) { showToast('Error: ' + e.message); }
};

/* ══════════════════════════════════════════════════
   FOLLOW
══════════════════════════════════════════════════ */
window.toggleFollow = async (username, btn) => {
  try {
    const { isFollowing, followerCount } = await api('POST', `/users/${username}/follow`);
    btn.textContent = isFollowing ? 'Following' : 'Follow';
    btn.className = btn.className.replace(/(follow|unfollow)/g, isFollowing ? 'unfollow' : 'follow');
    showToast(isFollowing ? 'Now following @' + username + ' 🎉' : 'Unfollowed @' + username);
    // Update follower count if on user page
    const fcEl = document.getElementById('user-follower-count');
    if (fcEl) fcEl.textContent = followerCount;
    if (state.currentPage === 'feed') loadFeed();
    loadSuggestions();
  } catch (e) { showToast(e.message); }
};

window.toggleFollowViewed = async (btn) => {
  await toggleFollow(state.viewedUser, btn);
};

/* ══════════════════════════════════════════════════
   EXPLORE
══════════════════════════════════════════════════ */
let searchTimeout;
window.handleSearch = (q) => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => loadExplore(q), 280);
};

async function loadExplore(q = '') {
  const container = document.getElementById('explore-results');
  container.innerHTML = loaderHTML();
  try {
    const [postsData, usersData] = await Promise.all([
      api('GET', '/posts/explore' + (q ? '?q=' + encodeURIComponent(q) : '')),
      api('GET', '/users' + (q ? '?q=' + encodeURIComponent(q) : '')),
    ]);

    let html = '';
    if (usersData.users.length) {
      html += `<div class="explore-label">People</div>`;
      html += usersData.users.map(u => userCardHTML(u)).join('');
    }
    if (postsData.posts.length) {
      html += `<div class="explore-label" style="margin-top:20px">Posts</div>`;
      html += postsData.posts.map((p, i) => postHTML(p, i)).join('');
    }
    if (!html) html = emptyHTML('🔍', 'No results', q ? `Nothing found for "${q}"` : 'Try searching for something!');
    container.innerHTML = html;
  } catch (e) {
    container.innerHTML = emptyHTML('⚠️', 'Error', e.message);
  }
}

/* ══════════════════════════════════════════════════
   PROFILE
══════════════════════════════════════════════════ */
async function loadProfile() {
  const u = state.user;
  if (!u) return;
  try {
    const data = await api('GET', `/users/${u.username}`);
    renderProfileUI(data, 'profile', true);
    const postsContainer = document.getElementById('profile-posts');
    postsContainer.innerHTML = data.posts.length
      ? data.posts.map((p, i) => postHTML(p, i)).join('')
      : emptyHTML('✍️', 'No posts yet', 'Share something with your followers!');
    // Load saved profile pic + cover from localStorage
    setTimeout(loadSavedImages, 50);
  } catch (e) {
    showToast('Error loading profile');
  }
}

window.viewUser = async (username) => {
  if (username === state.user?.username) { showPage('profile'); return; }
  state.viewedUser = username;
  state.prevPage = state.currentPage;
  state.currentPage = 'user';

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-user').classList.add('active');
  document.getElementById('page-user').innerHTML = loaderHTML();

  try {
    const data = await api('GET', `/users/${username}`);
    renderProfileUI(data, 'user', false);
    const postsContainer = document.getElementById('user-page-posts');
    postsContainer.innerHTML = data.posts.length
      ? data.posts.map((p, i) => postHTML(p, i)).join('')
      : emptyHTML('🌿', 'No posts yet', username + ' hasn\'t posted yet.');
  } catch (e) {
    document.getElementById('page-user').innerHTML = emptyHTML('⚠️', 'Error', e.message);
  }
};

function renderProfileUI(data, prefix, isMe) {
  const { user, postCount, isFollowing } = data;
  const container = document.getElementById('page-' + prefix);

  if (prefix === 'user') {
    container.innerHTML = `
      <button class="btn" onclick="goBack()" style="background:none;border:none;color:var(--text-2);cursor:pointer;font-family:'Satoshi';font-size:.875rem;padding:0;margin-bottom:16px;display:flex;align-items:center;gap:6px;">
        ← Back
      </button>
      <div style="margin-bottom:16px">
        <div class="profile-cover"><div class="profile-cover-pattern"></div></div>
        <div class="profile-card">
          <div class="profile-top-row">
            <div class="profile-avatar-lg ${avatarColor(user.name)}">${user.name[0].toUpperCase()}</div>
            <button class="btn-follow-lg ${isFollowing ? 'following' : ''}" onclick="toggleFollowViewed(this)">
              ${isFollowing ? '✓ Following' : '+ Follow'}
            </button>
          </div>
          <div class="profile-name">${escHtml(user.name)}</div>
          <div class="profile-handle">@${user.username}</div>
          <div class="profile-bio">${escHtml(user.bio)}</div>
          <div class="profile-stats">
            <div class="stat-item">
              <div class="stat-num">${postCount}</div>
              <div class="stat-label">Posts</div>
            </div>
            <div class="stat-item">
              <div class="stat-num" id="user-follower-count">${user.followers.length}</div>
              <div class="stat-label">Followers</div>
            </div>
            <div class="stat-item">
              <div class="stat-num">${user.following.length}</div>
              <div class="stat-label">Following</div>
            </div>
          </div>
        </div>
      </div>
      <div id="user-page-posts"></div>
    `;
  } else {
    document.getElementById('profile-avatar').textContent = user.name[0].toUpperCase();
    document.getElementById('profile-avatar').className = 'profile-avatar-lg ' + avatarColor(user.name);
    document.getElementById('profile-name').textContent = user.name;
    document.getElementById('profile-handle').textContent = '@' + user.username;
    document.getElementById('profile-bio').textContent = user.bio;
    document.getElementById('stat-posts').textContent = postCount;
    document.getElementById('stat-followers').textContent = user.followers.length;
    document.getElementById('stat-following').textContent = user.following.length;
  }
}

/* Edit Profile */
window.openEditModal = () => {
  const u = state.user;
  document.getElementById('edit-name').value = u.name;
  document.getElementById('edit-bio').value  = u.bio;
  document.getElementById('edit-modal').classList.add('open');
  // Sync modal avatar preview
  const modalPreview = document.getElementById('modal-avatar-preview');
  if (modalPreview) {
    const savedAvatar = getSavedImage('avatar');
    if (savedAvatar) {
      modalPreview.innerHTML = `<img src="${savedAvatar}" alt="Profile photo">`;
    } else {
      modalPreview.textContent = u.name[0].toUpperCase();
      modalPreview.style.color = 'var(--amber)';
    }
  }
};

window.closeEditModal = () => {
  document.getElementById('edit-modal').classList.remove('open');
};

window.saveProfile = async () => {
  const name = document.getElementById('edit-name').value.trim();
  const bio  = document.getElementById('edit-bio').value.trim();
  if (!name) { showToast('Name cannot be empty'); return; }

  try {
    const { user } = await api('PATCH', '/users/me/profile', { name, bio });
    state.user = { ...state.user, ...user };
    localStorage.setItem('smp_user', JSON.stringify(state.user));
    updateSidebarUser();
    closeEditModal();
    loadProfile();
    showToast('Profile updated ✅');
  } catch (e) {
    showToast('Error: ' + e.message);
  }
};


/* ══════════════════════════════════════════════════
   PROFILE IMAGE & COVER UPLOAD
   Uses Base64 + localStorage — no server needed
══════════════════════════════════════════════════ */

function getStorageKey(type) {
  // type: 'avatar' or 'cover'
  return `smp_${type}_${state.user?.username}`;
}

function getSavedImage(type) {
  return localStorage.getItem(getStorageKey(type)) || null;
}

function saveImage(type, dataUrl) {
  try {
    localStorage.setItem(getStorageKey(type), dataUrl);
    return true;
  } catch(e) {
    // localStorage full (5MB limit)
    showToast('Image too large! Please use a smaller image.');
    return false;
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject('No file');
    if (!file.type.startsWith('image/')) return reject('Not an image');
    if (file.size > 4 * 1024 * 1024) return reject('Image must be under 4MB');

    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = () => reject('Failed to read file');
    reader.readAsDataURL(file);
  });
}

// Compress image to keep localStorage happy
function compressImage(dataUrl, maxW, maxH, quality = 0.82) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let { width, height } = img;

      // Scale down if needed
      if (width > maxW || height > maxH) {
        const ratio = Math.min(maxW / width, maxH / height);
        width  = Math.round(width  * ratio);
        height = Math.round(height * ratio);
      }

      canvas.width  = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = dataUrl;
  });
}

/* ── Avatar Upload ────────────────────────────── */
window.handleAvatarUpload = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    showToast('Processing image…');
    let dataUrl = await readFileAsDataUrl(file);
    // Compress to 200x200 for avatar
    dataUrl = await compressImage(dataUrl, 200, 200, 0.85);

    if (!saveImage('avatar', dataUrl)) return;

    applyAvatarImage(dataUrl);
    showToast('Profile photo updated! 🎉');
  } catch(e) {
    showToast('Error: ' + e);
  }
  // Reset input so same file can be re-selected
  event.target.value = '';
};

function applyAvatarImage(dataUrl) {
  if (!dataUrl) return;

  // Main profile avatar
  const avatarEl = document.getElementById('profile-avatar');
  if (avatarEl) {
    avatarEl.classList.add('has-image');
    avatarEl.innerHTML = `<img src="${dataUrl}" alt="Profile photo">`;
  }

  // Modal preview
  const modalPreview = document.getElementById('modal-avatar-preview');
  if (modalPreview) {
    modalPreview.innerHTML = `<img src="${dataUrl}" alt="Profile photo">`;
  }

  // Sidebar avatar
  const sbAvatar = document.getElementById('sb-avatar');
  if (sbAvatar) {
    sbAvatar.style.backgroundImage = `url(${dataUrl})`;
    sbAvatar.style.backgroundSize  = 'cover';
    sbAvatar.style.backgroundPosition = 'center';
    sbAvatar.textContent = '';
  }

  // Create post avatar
  const createAvatar = document.getElementById('create-avatar');
  if (createAvatar) {
    createAvatar.style.backgroundImage = `url(${dataUrl})`;
    createAvatar.style.backgroundSize  = 'cover';
    createAvatar.style.backgroundPosition = 'center';
    createAvatar.textContent = '';
  }
}

/* ── Cover Upload ─────────────────────────────── */
window.handleCoverUpload = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    showToast('Processing cover image…');
    let dataUrl = await readFileAsDataUrl(file);
    // Compress to banner size
    dataUrl = await compressImage(dataUrl, 1200, 400, 0.82);

    if (!saveImage('cover', dataUrl)) return;

    applyCoverImage(dataUrl);
    showToast('Cover photo updated! 🖼️');
  } catch(e) {
    showToast('Error: ' + e);
  }
  event.target.value = '';
};

function applyCoverImage(dataUrl) {
  if (!dataUrl) return;
  const coverEl = document.getElementById('profile-cover-el');
  if (coverEl) {
    coverEl.classList.add('has-image');
    coverEl.style.backgroundImage = `url(${dataUrl})`;
  }
}

/* ── Load saved images on profile render ──────── */
function loadSavedImages() {
  const avatar = getSavedImage('avatar');
  const cover  = getSavedImage('cover');
  if (avatar) applyAvatarImage(avatar);
  if (cover)  applyCoverImage(cover);

  // Also sync modal preview
  const modalPreview = document.getElementById('modal-avatar-preview');
  if (modalPreview && avatar) {
    modalPreview.innerHTML = `<img src="${avatar}" alt="Profile photo">`;
  } else if (modalPreview && state.user) {
    modalPreview.textContent = state.user.name[0].toUpperCase();
  }
}

/* ══════════════════════════════════════════════════
   SUGGESTIONS + TRENDING
══════════════════════════════════════════════════ */
async function loadSuggestions() {
  const el = document.getElementById('suggestions-list');
  try {
    const { users } = await api('GET', '/users');
    if (!users.length) {
      el.innerHTML = `<div style="padding:12px 18px;font-size:.83rem;color:var(--text-3)">You're following everyone 🌟</div>`;
      return;
    }
    el.innerHTML = users.map(u => `
      <div class="suggest-row">
        <div class="avatar av-${['amber','coral','mint','sky','purple'][u.name.charCodeAt(0) % 5]}" style="width:36px;height:36px;font-size:.85rem;cursor:pointer" onclick="viewUser('${u.username}')">${u.name[0].toUpperCase()}</div>
        <div class="suggest-info" style="cursor:pointer" onclick="viewUser('${u.username}')">
          <div class="suggest-name">${escHtml(u.name)}</div>
          <div class="suggest-handle">@${u.username}</div>
        </div>
        <button class="btn-follow-sm follow" onclick="toggleFollow('${u.username}', this)">Follow</button>
      </div>
    `).join('');
  } catch {}
}

function loadTrending() {
  const trends = [
    { tag: '#webdev',      count: '12.4K' },
    { tag: '#design',      count: '9.1K' },
    { tag: '#machinelearning', count: '7.8K' },
    { tag: '#photography', count: '6.3K' },
    { tag: '#opensource',  count: '4.9K' },
  ];
  document.getElementById('trending-list').innerHTML = trends.map((t, i) => `
    <div class="trend-row" onclick="searchFromTrend('${t.tag}')">
      <div class="trend-label">Trending ${i < 2 ? '🔥' : ''}</div>
      <div class="trend-tag">${t.tag}</div>
      <div class="trend-count">${t.count} posts</div>
    </div>
  `).join('');
}

window.searchFromTrend = (tag) => {
  showPage('explore');
  document.getElementById('explore-search').value = tag;
  loadExplore(tag);
};

/* ══════════════════════════════════════════════════
   NOTIFICATIONS
══════════════════════════════════════════════════ */
const NOTIFS = [
  { type: 'like',    from: 'Zara Ahmed',   text: 'liked your post',      detail: '"Just shipped a real-time feature..."', time: '2m',  read: false },
  { type: 'follow',  from: 'Raza Mirza',   text: 'started following you', detail: '',                                      time: '1h',  read: false },
  { type: 'comment', from: 'Layla Sheikh', text: 'commented on your post', detail: '"Absolutely love this!"',              time: '3h',  read: false },
  { type: 'like',    from: 'Aryan Khan',   text: 'liked your comment',    detail: '"Great insight there"',                 time: '1d',  read: true  },
];

function renderNotifications() {
  const unread = NOTIFS.filter(n => !n.read).length;
  const badge = document.getElementById('notif-badge');
  if (unread > 0) { badge.textContent = unread; badge.style.display = ''; }
  else badge.style.display = 'none';
}

async function loadNotifications() {
  NOTIFS.forEach(n => n.read = true);
  document.getElementById('notif-badge').style.display = 'none';

  const iconMap = { like: '❤️', follow: '⭐', comment: '💬' };
  const classMap = { like: 'notif-icon-like', follow: 'notif-icon-follow', comment: 'notif-icon-comment' };

  document.getElementById('notif-list').innerHTML = `
    <div class="notif-card">
      ${NOTIFS.map((n, i) => `
        <div class="notif-row ${!n.read ? 'unread' : ''}" style="animation-delay:${i * 0.06}s">
          <div class="notif-icon ${classMap[n.type]}">${iconMap[n.type]}</div>
          <div class="notif-text-wrap">
            <div class="notif-text"><strong>${escHtml(n.from)}</strong> ${n.text}${n.detail ? ' <span style="color:var(--text-3)">' + escHtml(n.detail) + '</span>' : ''}</div>
            <div class="notif-time">${n.time}</div>
          </div>
          ${!n.read ? '<div class="notif-unread-dot"></div>' : ''}
        </div>
      `).join('')}
    </div>
  `;
}

/* ══════════════════════════════════════════════════
   RENDER HELPERS
══════════════════════════════════════════════════ */
function postHTML(post, idx = 0) {
  const a = post.author || {};
  const isMe = state.user?.id === post.authorId;
  const likeClass = post.isLiked ? 'liked' : '';
  const delay = Math.min(idx * 0.05, 0.3);
  const avCol = avatarColor(a.name || '?');

  const tagsHTML = post.tags?.length
    ? `<div class="post-tags-row">${post.tags.map(t => `<span class="tag-pill" onclick="searchFromTrend('#${t}')">#${t}</span>`).join('')}</div>`
    : '';

  const commentsHTML = (post.comments || []).map(c => commentHTML(c, post.id)).join('');

  return `
  <div class="post-card" id="post-card-${post.id}" style="animation-delay:${delay}s">
    <div class="post-header">
      <div class="avatar-wrap">
        <div class="avatar ${avCol}" onclick="viewUser('${a.username}')">${(a.name || '?')[0].toUpperCase()}</div>
      </div>
      <div class="post-meta">
        <div class="post-author" onclick="viewUser('${a.username}')">${escHtml(a.name || '?')}</div>
        <div class="post-meta-row">
          <span class="post-handle">@${a.username || '?'}</span>
          <span class="post-dot">•</span>
          <span class="post-time">${timeAgo(post.createdAt)}</span>
        </div>
      </div>
      ${isMe ? `<button class="post-more-btn" onclick="togglePostMenu('${post.id}', this)">⋯</button>` : ''}
    </div>
    <div class="post-body">${formatContent(escHtml(post.content))}</div>
    ${tagsHTML}
    <div class="post-actions">
      <button class="action-btn ${likeClass}" onclick="toggleLike('${post.id}', this)">
        <span class="action-icon">${post.isLiked ? '❤️' : '🤍'}</span>
        <span class="like-count">${post.likeCount || 0}</span>
      </button>
      <button class="action-btn ${post.commentCount > 0 ? 'commented' : ''}" onclick="toggleComments('${post.id}')">
        <span class="action-icon">💬</span>
        <span data-comment-count="${post.id}">${post.commentCount || 0}</span>
      </button>
      <button class="action-btn" onclick="sharePost('${post.id}')">
        <span class="action-icon">🔗</span> Share
      </button>
    </div>
    <div class="comments-wrap" id="comments-${post.id}" data-post-id="${post.id}">
      <div class="comment-list" id="comment-list-${post.id}">${commentsHTML}</div>
      <div class="comment-input-row">
        <div class="comment-avatar ${avatarColor(state.user?.name || '?')}" style="font-family:'Clash Display';font-size:.72rem;font-weight:700">
          ${(state.user?.name || '?')[0].toUpperCase()}
        </div>
        <input
          class="comment-input"
          data-post="${post.id}"
          placeholder="Write a comment…"
          onkeydown="if(event.key==='Enter'){ event.preventDefault(); doComment(this); }"
        >
        <button class="comment-submit-btn" data-post="${post.id}" onclick="doComment(this.previousElementSibling)">Post</button>
      </div>
    </div>
  </div>`;
}

function commentHTML(c, postId) {
  const a = c.author || {};
  const avCol = avatarColor(a.name || '?');
  return `
  <div class="comment-item">
    <div class="comment-avatar ${avCol}">${(a.name || '?')[0].toUpperCase()}</div>
    <div class="comment-content">
      <div class="comment-bubble">
        <div class="comment-author-name">${escHtml(a.name || '?')} <span style="color:var(--text-3);font-weight:400;font-size:.72rem">@${a.username || '?'}</span></div>
        <div class="comment-text">${escHtml(c.content)}</div>
      </div>
      <div class="comment-meta">
        <span class="comment-time">${timeAgo(c.createdAt)}</span>
        <button class="comment-like-btn ${c.isLiked ? 'liked' : ''}" onclick="toggleCommentLike('${postId}', '${c.id}', this)">
          ${c.isLiked ? '❤️' : '🤍'} ${c.likeCount || 0}
        </button>
      </div>
    </div>
  </div>`;
}

function userCardHTML(u) {
  return `
  <div class="post-card" style="cursor:default;margin-bottom:10px">
    <div class="post-header" style="margin-bottom:8px">
      <div class="avatar ${avatarColor(u.name)}" onclick="viewUser('${u.username}')" style="cursor:pointer">${u.name[0].toUpperCase()}</div>
      <div class="post-meta">
        <div class="post-author" onclick="viewUser('${u.username}')">${escHtml(u.name)}</div>
        <div class="post-handle">@${u.username} · ${u.followers.length} followers</div>
      </div>
      <button class="btn-follow-sm ${u.isFollowing ? 'unfollow' : 'follow'}" style="margin-left:auto" onclick="toggleFollow('${u.username}', this)">
        ${u.isFollowing ? 'Following' : 'Follow'}
      </button>
    </div>
    <div style="font-size:.85rem;color:var(--text-2);padding-left:55px">${escHtml(u.bio)}</div>
  </div>`;
}

/* ══════════════════════════════════════════════════
   UTILS
══════════════════════════════════════════════════ */
function formatContent(text) {
  return text
    .replace(/#(\w+)/g, '<span class="post-tag">#$1</span>')
    .replace(/@(\w+)/g, '<span class="post-mention">@$1</span>');
}

function escHtml(s = '') {
  return String(s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

function timeAgo(date) {
  if (!date) return 'now';
  const d = typeof date === 'string' ? new Date(date) : date;
  const secs = Math.floor((Date.now() - d) / 1000);
  if (secs < 60)   return 'just now';
  if (secs < 3600) return Math.floor(secs/60) + 'm';
  if (secs < 86400) return Math.floor(secs/3600) + 'h';
  return Math.floor(secs/86400) + 'd';
}

const AV_COLORS = ['av-amber','av-coral','av-mint','av-sky','av-purple'];
function avatarColor(name = '') {
  return AV_COLORS[(name.charCodeAt(0) || 0) % AV_COLORS.length];
}

function loaderHTML() {
  return `<div class="loader"><div class="loader-dot"></div><div class="loader-dot"></div><div class="loader-dot"></div></div>`;
}

function emptyHTML(icon, title, sub) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><div class="empty-title">${title}</div><div class="empty-sub">${sub}</div></div>`;
}

/* Toast */
let toastTimer;
window.showToast = (msg) => {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
};

/* Keyboard shortcuts */
document.addEventListener('keydown', (e) => {
  if (['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
  if (!state.sessionId) return;
  const map = { h: 'feed', e: 'explore', n: 'notifications', p: 'profile' };
  if (map[e.key]) showPage(map[e.key]);
});

/* Close modals on overlay click */
document.getElementById('edit-modal').addEventListener('click', function(e) {
  if (e.target === this) closeEditModal();
});


/* ══════════════════════════════════════════════════
   THEME TOGGLE — Light / Dark
   Works on BOTH auth screen AND main app
══════════════════════════════════════════════════ */
function applyTheme(isDark) {
  const root = document.documentElement;

  // Sidebar toggle elements
  const sbIcon  = document.getElementById('theme-icon');
  const sbLabel = document.getElementById('theme-label');
  const sbTrack = document.getElementById('toggle-track');

  // Floating button elements (auth page + app)
  const ftIcon  = document.getElementById('floating-theme-icon');
  const ftLabel = document.getElementById('floating-theme-label');

  if (isDark) {
    root.setAttribute('data-theme', 'dark');
    if (sbIcon)  sbIcon.textContent  = '☀️';
    if (sbLabel) sbLabel.textContent = 'Light Mode';
    if (sbTrack) sbTrack.classList.add('on');
    if (ftIcon)  ftIcon.textContent  = '☀️';
    if (ftLabel) ftLabel.textContent = 'Light';
  } else {
    root.removeAttribute('data-theme');
    if (sbIcon)  sbIcon.textContent  = '🌙';
    if (sbLabel) sbLabel.textContent = 'Dark Mode';
    if (sbTrack) sbTrack.classList.remove('on');
    if (ftIcon)  ftIcon.textContent  = '🌙';
    if (ftLabel) ftLabel.textContent = 'Dark';
  }
}

window.toggleTheme = () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const newDark = !isDark;
  localStorage.setItem('smp_theme', newDark ? 'dark' : 'light');
  applyTheme(newDark);
  showToast(newDark ? '🌙 Dark mode on' : '☀️ Light mode on');
};

// Apply saved theme immediately on page load (before anything renders)
(function () {
  const saved = localStorage.getItem('smp_theme');
  if (saved === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();

// Sync button UI after DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  applyTheme(isDark);
});

/* ══════════════════════════════════════════════════
   BOOTSTRAP — check existing session
══════════════════════════════════════════════════ */
(async () => {
  if (state.sessionId) {
    try {
      const { user } = await api('GET', '/auth/me');
      state.user = user;
      localStorage.setItem('smp_user', JSON.stringify(user));
      initApp();
    } catch {
      clearSession();
    }
  }
})();
// ==============================
// FORCE FIX: COMMENTS TOGGLE
// ==============================

// overwrite old function (no need to find it)
window.toggleComments = (postId) => {
  const wrap = document.getElementById('comments-' + postId);
  if (!wrap) return;

  wrap.classList.toggle('open');

  if (wrap.classList.contains('open')) {
    setTimeout(() => {
      const input = wrap.querySelector('.comment-input');
      if (input) input.focus();
    }, 100);
  }
};

// ==============================
// FORCE FIX: AUTO OPEN AFTER COMMENT
// ==============================

// patch existing submit/comment behavior
const oldSubmitComment = window.submitComment;

if (oldSubmitComment) {
  window.submitComment = async function(postId, btn) {
    const res = await oldSubmitComment(postId, btn);

    const wrap = document.getElementById('comments-' + postId);
    if (wrap) wrap.classList.add('open');

    return res;
  };
}