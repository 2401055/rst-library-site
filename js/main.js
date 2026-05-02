// ==================== Mock Data ====================
const MOCK_USER = {
  fullName: "Test User",
  email: "test@example.com",
  studentId: "12345"
};

const MOCK_BOOKS = [
  { id: 1, title: "The Great Gatsby", author: "F. Scott Fitzgerald", category: "Fiction", coverImage: "https://via.placeholder.com/150x200?text=Gatsby" },
  { id: 2, title: "1984", author: "George Orwell", category: "Fiction", coverImage: "https://via.placeholder.com/150x200?text=1984" },
  { id: 3, title: "A Brief History of Time", author: "Stephen Hawking", category: "Science", coverImage: "https://via.placeholder.com/150x200?text=Science" },
  { id: 4, title: "The Art of War", author: "Sun Tzu", category: "History", coverImage: "https://via.placeholder.com/150x200?text=War" },
  { id: 5, title: "Clean Code", author: "Robert C. Martin", category: "Technology", coverImage: "https://via.placeholder.com/150x200?text=Code" }
];

const MOCK_EVENTS = [
  { id: 1, title: "Book Fair 2024", description: "Annual book fair with many publishers.", date: "2024-12-01", time: "10:00 AM", location: "Main Hall" },
  { id: 2, title: "Author Talk", description: "Meet and greet with local authors.", date: "2024-12-15", time: "02:00 PM", location: "Library Room A" }
];

// ==================== Helper Functions ====================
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

// ==================== User Profile ====================
async function loadUserProfile() {
  const usernameDisplay = document.getElementById('usernameDisplay');
  if (usernameDisplay) usernameDisplay.textContent = MOCK_USER.fullName;

  const welcomeMsg = document.getElementById('welcomeMessage');
  if (welcomeMsg) welcomeMsg.textContent = `Welcome, ${MOCK_USER.fullName}!`;

  return MOCK_USER;
}

// ==================== Global Search ====================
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

// ===================== Auth Forms =====================
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    localStorage.setItem('token', 'mock-token-123');
    window.location.href = 'home.html';
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }
    alert('Registration successful! Please login.');
    window.location.href = 'index.html';
  });
}

// ==================== DOM Content Loaded ====================
document.addEventListener('DOMContentLoaded', async () => {
  const isAuthPage = loginForm || registerForm;
  if (isAuthPage) return;

  requireAuth();

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  await loadUserProfile();
  setupGlobalSearch();

  // Home Page
  if (document.getElementById('recentBooks')) {
    renderBookGrid(MOCK_BOOKS.slice(0, 4), document.getElementById('recentBooks'), true);
    loadUpcomingEvents();
  }

  // Books Page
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
        filterAndRenderBooks(searchVal, selectedCat);
      });
    }
    filterAndRenderBooks(searchQuery, category);
  }

  // Favorites Page
  if (document.getElementById('favoritesGrid')) {
    loadFavoritesPage();
  }

  // Events Page
  if (document.getElementById('eventsList')) {
    renderEvents(MOCK_EVENTS, document.getElementById('eventsList'));
  }

  // Complaints Page
  if (document.getElementById('complaintForm')) {
    document.getElementById('complaintForm').addEventListener('submit', (e) => {
      e.preventDefault();
      alert('Thank you! Your feedback has been submitted.');
      document.getElementById('complaintForm').reset();
    });
  }
});

// ==================== Book Rendering & Filtering ====================
function filterAndRenderBooks(search = '', category = 'All') {
  const grid = document.getElementById('booksGrid');
  if (!grid) return;

  let filtered = MOCK_BOOKS;
  if (search) {
    const s = search.toLowerCase();
    filtered = filtered.filter(b => b.title.toLowerCase().includes(s) || b.author.toLowerCase().includes(s));
  }
  if (category !== 'All') {
    filtered = filtered.filter(b => b.category === category);
  }

  renderBookGrid(filtered, grid, true);
}

function renderBookGrid(books, container, showFavButton = true) {
  if (books.length === 0) {
    container.innerHTML = '<p>No books found.</p>';
    return;
  }
  container.innerHTML = books.map(book => `
    <div class="book-card">
      <img src="${book.coverImage}" alt="${book.title}">
      <h4>${book.title}</h4>
      <p>${book.author}</p>
      ${showFavButton
        ? `<button class="btn-fav" onclick="addToFavorites(${book.id})">♥ Add to Favorites</button>`
        : `<button class="btn-remove-fav" onclick="removeFromFavorites(${book.id})">Remove</button>`
      }
    </div>
  `).join('');
}

// ==================== Favorites Logic ====================
window.addToFavorites = function(bookId) {
  let favs = JSON.parse(localStorage.getItem('favorites') || '[]');
  if (!favs.includes(bookId)) {
    favs.push(bookId);
    localStorage.setItem('favorites', JSON.stringify(favs));
    alert('Book added to favorites!');
  } else {
    alert('Book is already in favorites.');
  }
};

window.removeFromFavorites = function(bookId) {
  let favs = JSON.parse(localStorage.getItem('favorites') || '[]');
  favs = favs.filter(id => id !== bookId);
  localStorage.setItem('favorites', JSON.stringify(favs));
  alert('Removed from favorites.');
  loadFavoritesPage();
};

function loadFavoritesPage() {
  const grid = document.getElementById('favoritesGrid');
  if (!grid) return;

  const favIds = JSON.parse(localStorage.getItem('favorites') || '[]');
  const favBooks = MOCK_BOOKS.filter(b => favIds.includes(b.id));

  if (favBooks.length === 0) {
    grid.innerHTML = '<p>You have no favorite books yet.</p>';
    return;
  }

  renderBookGrid(favBooks, grid, false);
}

// ==================== Events Logic ====================
function loadUpcomingEvents() {
  const container = document.getElementById('upcomingEvents');
  if (container) renderEvents(MOCK_EVENTS.slice(0, 3), container);
}

function renderEvents(events, container) {
  container.innerHTML = events.map(event => `
    <div class="event-card">
      <h4>${event.title}</h4>
      <p>${event.description}</p>
      <p><strong>Date:</strong> ${event.date} | <strong>Time:</strong> ${event.time}</p>
      <p><strong>Location:</strong> ${event.location}</p>
      <button class="btn-register" onclick="registerForEvent(${event.id})">Register</button>
    </div>
  `).join('');
}

window.registerForEvent = function(eventId) {
  alert('Successfully registered for the event!');
};
