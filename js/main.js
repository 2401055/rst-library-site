// ==================== إعدادات ====================
const API_BASE = 'http://127.0.0.1:5000';

// ==================== دوال مساعدة ====================
function getToken() {
  return localStorage.getItem('token');
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = 'index.html';
  }
}

function logout() {
  localStorage.removeItem('token');
  window.location.href = 'index.html';
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`
  };
}

// ==================== تحميل بيانات المستخدم (للشريط العلوي والترحيب) ====================
async function loadUserProfile() {
  try {
    const res = await fetch(`${API_BASE}/api/user/profile`, {
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Not authorized');
    const user = await res.json();

    const usernameDisplay = document.getElementById('usernameDisplay');
    if (usernameDisplay) usernameDisplay.textContent = user.fullName;

    const welcomeMsg = document.getElementById('welcomeMessage');
    if (welcomeMsg) welcomeMsg.textContent = `Welcome, ${user.fullName}!`;

    return user;
  } catch (error) {
    console.error('Profile load error:', error);
    if (error.message === 'Not authorized') logout();
  }
}

// ==================== البحث العام ====================
function setupGlobalSearch() {
  const searchInput = document.getElementById('globalSearch');
  const searchBtn = document.getElementById('searchBtn');
  if (!searchInput || !searchBtn) return;

  const performSearch = () => {
    const query = searchInput.value.trim();
    if (query) {
      window.location.href = `books.html?search=${encodeURIComponent(query)}`;
    } else {
      window.location.href = 'books.html';
    }
  };

  searchBtn.addEventListener('click', performSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
  });
}

// ===================== نماذج تسجيل الدخول والتسجيل =====================
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('token', data.token);
        window.location.href = 'home.html';
      } else {
        alert('Login failed: ' + (data.message || JSON.stringify(data)));
      }
    } catch (error) {
      alert('Network error: ' + error.message);
    }
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const studentId = document.getElementById('studentId').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, studentId, password, confirmPassword })
      });
      const data = await res.json();
      if (res.ok) {
        alert('Registration successful! Please login.');
        window.location.href = 'index.html';
      } else {
        alert('Registration failed: ' + (data.message || JSON.stringify(data)));
      }
    } catch (error) {
      alert('Network error: ' + error.message);
    }
  });
}

// ==================== عند تحميل الصفحات المحمية ====================
document.addEventListener('DOMContentLoaded', async () => {
  const isAuthPage = loginForm || registerForm;
  if (isAuthPage) return;

  requireAuth();

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  await loadUserProfile();
  setupGlobalSearch();

  // الصفحة الرئيسية
  if (document.getElementById('recentBooks')) {
    loadRecentBooks();
    loadUpcomingEvents();
  }

  // صفحة الكتب
  if (document.getElementById('booksGrid')) {
    const urlParams = new URLSearchParams(window.location.search);
    const searchQuery = urlParams.get('search') || '';
    const category = urlParams.get('category') || 'All';

    const globalSearch = document.getElementById('globalSearch');
    if (globalSearch && searchQuery) {
      globalSearch.value = searchQuery;
    }

    const catFilter = document.getElementById('categoryFilter');
    if (catFilter) {
      catFilter.value = category;
      catFilter.addEventListener('change', (e) => {
        const selectedCat = e.target.value;
        const searchVal = document.getElementById('globalSearch')?.value.trim() || '';
        let newUrl = 'books.html?';
        if (searchVal) newUrl += `search=${encodeURIComponent(searchVal)}&`;
        newUrl += `category=${encodeURIComponent(selectedCat)}`;
        window.history.pushState({}, '', newUrl);
        fetchBooks(searchVal, selectedCat);
      });
    }
    await fetchBooks(searchQuery, category);
  }

  // صفحة المفضلة
  if (document.getElementById('favoritesGrid')) {
    loadFavoritesPage();
  }

  // صفحة الأحداث
  if (document.getElementById('eventsList')) {
    loadEvents();
  }

  // صفحة الشكاوى
  if (document.getElementById('complaintForm')) {
    document.getElementById('complaintForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const issueType = document.getElementById('issueType').value;
      const message = document.getElementById('complaintMessage').value;
      try {
        const res = await fetch(`${API_BASE}/api/complaints`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ issueType, message })
        });
        if (res.ok) {
          alert('Thank you! Your feedback has been submitted.');
          document.getElementById('complaintForm').reset();
        } else {
          const data = await res.json();
          alert('Submission failed: ' + (data.message || JSON.stringify(data)));
        }
      } catch (error) {
        alert('Error: ' + error.message);
      }
    });
  }
});

// ==================== دوال عرض الكتب ====================
async function fetchBooks(search = '', category = 'All') {
  const grid = document.getElementById('booksGrid');
  if (!grid) return;
  let url = `${API_BASE}/api/books?`;
  if (search) url += `search=${encodeURIComponent(search)}&`;
  if (category !== 'All') url += `category=${encodeURIComponent(category)}&`;
  try {
    const res = await fetch(url, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch books');
    const books = await res.json();
    renderBookGrid(books, grid, true);
  } catch (error) {
    console.error(error);
    grid.innerHTML = '<p>Failed to load books.</p>';
  }
}

// عرض شبكة كتب (مع زر إضافة للمفضلة أو زر حذف)
function renderBookGrid(books, container, showFavButton = true) {
  container.innerHTML = books.map(book => `
    <div class="book-card">
      <img src="${book.coverImage || 'https://via.placeholder.com/150x200?text=No+Cover'}" alt="${book.title}">
      <h4>${book.title}</h4>
      <p>${book.author}</p>
      ${showFavButton
        ? `<button class="btn-fav" onclick="addToFavorites(${book.id})">♥ Add to Favorites</button>`
        : `<button class="btn-remove-fav" onclick="removeFromFavorites(${book.id})">Remove</button>`
      }
    </div>
  `).join('');
}

// ==================== المفضلة ====================
// إضافة كتاب للمفضلة
window.addToFavorites = async function(bookId) {
  try {
    const res = await fetch(`${API_BASE}/api/user/favorites`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ bookId })
    });
    if (res.ok) {
      alert('Book added to favorites!');
    } else {
      const data = await res.json();
      alert('Could not add: ' + (data.message || ''));
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
};

// حذف كتاب من المفضلة (باستخدام endpoint إضافي سنفترض وجوده)
window.removeFromFavorites = async function(bookId) {
  try {
    const res = await fetch(`${API_BASE}/api/user/favorites/${bookId}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (res.ok) {
      alert('Removed from favorites.');
      loadFavoritesPage(); // إعادة تحميل القائمة
    } else {
      const data = await res.json();
      alert('Could not remove: ' + (data.message || ''));
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
};

// تحميل صفحة المفضلة
async function loadFavoritesPage() {
  const grid = document.getElementById('favoritesGrid');
  if (!grid) return;

  try {
    const res = await fetch(`${API_BASE}/api/user/favorites`, {
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch favorites');
    const books = await res.json();

    if (books.length === 0) {
      grid.innerHTML = '<p>You have no favorite books yet.</p>';
      return;
    }

    renderBookGrid(books, grid, false); // false يعني أزرار حذف بدل إضافة
  } catch (error) {
    console.error(error);
    grid.innerHTML = '<p>Failed to load favorites.</p>';
  }
}

// ==================== التسجيل في الأحداث ====================
window.registerForEvent = async function(eventId) {
  try {
    const res = await fetch(`${API_BASE}/api/events/register`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ eventId })
    });
    if (res.ok) {
      alert('Successfully registered for the event!');
    } else {
      const data = await res.json();
      alert('Registration failed: ' + (data.message || ''));
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
};

// ==================== تحميل الصفحة الرئيسية ====================
async function loadRecentBooks() {
  try {
    const res = await fetch(`${API_BASE}/api/books`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed');
    const books = await res.json();
    const container = document.getElementById('recentBooks');
    renderBookGrid(books.slice(0, 4), container, true);
  } catch (err) {
    console.error(err);
  }
}

async function loadUpcomingEvents() {
  const container = document.getElementById('upcomingEvents');
  try {
    const res = await fetch(`${API_BASE}/api/events`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed');
    const events = await res.json();
    const upcoming = events.slice(0, 3);
    container.innerHTML = upcoming.map(event => `
      <div class="event-card">
        <h4>${event.title}</h4>
        <p>${event.description}</p>
        <p><strong>Date:</strong> ${new Date(event.date).toLocaleDateString()} | <strong>Time:</strong> ${event.time}</p>
        <p><strong>Location:</strong> ${event.location}</p>
        <button class="btn-register" onclick="registerForEvent(${event.id})">Register</button>
      </div>
    `).join('');
  } catch (err) {
    console.error(err);
  }
}

// ==================== صفحة الأحداث ====================
async function loadEvents() {
  const container = document.getElementById('eventsList');
  try {
    const res = await fetch(`${API_BASE}/api/events`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed');
    const events = await res.json();
    container.innerHTML = events.map(event => `
      <div class="event-card">
        <h4>${event.title}</h4>
        <p>${event.description}</p>
        <p><strong>Date:</strong> ${new Date(event.date).toLocaleDateString()} | <strong>Time:</strong> ${event.time}</p>
        <p><strong>Location:</strong> ${event.location}</p>
        <button class="btn-register" onclick="registerForEvent(${event.id})">Register</button>
      </div>
    `).join('');
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p>Failed to load events.</p>';
  }
}