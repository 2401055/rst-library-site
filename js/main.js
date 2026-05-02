// ==================== Mock Data (for non-book sections) ====================
const MOCK_USER = {
  fullName: "Test User",
  email: "test@example.com",
  studentId: "12345"
};

const MOCK_EVENTS = [
  { id: 1, title: "Book Fair 2024", description: "Annual book fair with many publishers.", date: "2024-12-01", time: "10:00 AM", location: "Main Hall" },
  { id: 2, title: "Author Talk", description: "Meet and greet with local authors.", date: "2024-12-15", time: "02:00 PM", location: "Library Room A" }
];

// ==================== Helper Functions ====================
function getToken() {
  return localStorage.getItem("token");
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = "index.html";
  }
}

function logout() {
  localStorage.removeItem("token");
  window.location.href = "index.html";
}

// ==================== User Profile ====================
async function loadUserProfile() {
  const usernameDisplay = document.getElementById("usernameDisplay");
  if (usernameDisplay) usernameDisplay.textContent = MOCK_USER.fullName;

  const welcomeMsg = document.getElementById("welcomeMessage");
  if (welcomeMsg) welcomeMsg.textContent = `Welcome, ${MOCK_USER.fullName}!`;

  return MOCK_USER;
}

// ==================== Global Search ====================
function setupGlobalSearch() {
  const searchInput = document.getElementById("globalSearch");
  const searchBtn = document.getElementById("searchBtn");
  if (!searchInput || !searchBtn) return;

  const performSearch = () => {
    const query = searchInput.value.trim();
    if (query) {
      window.location.href = `books.html?search=${encodeURIComponent(query)}`;
    } else {
      window.location.href = "books.html";
    }
  };

  searchBtn.addEventListener("click", performSearch);
  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") performSearch();
  });
}

// ===================== Auth Forms =====================
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    localStorage.setItem("token", "mock-token-123");
    window.location.href = "home.html";
  });
}

const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }
    alert("Registration successful! Please login.");
    window.location.href = "index.html";
  });
}

// ==================== DOM Content Loaded ====================
document.addEventListener("DOMContentLoaded", async () => {
  const isAuthPage = loginForm || registerForm;
  if (isAuthPage) return;

  requireAuth();

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.addEventListener("click", logout);

  await loadUserProfile();
  setupGlobalSearch();

  // Home Page
  if (document.getElementById("recentBooks")) {
    // For home page, fetch some default books or popular ones
    fetchBooksAndRender("", "", document.getElementById("recentBooks"), true, 4);
    loadUpcomingEvents();
  }

  // Books Page
  if (document.getElementById("booksGrid")) {
    const urlParams = new URLSearchParams(window.location.search);
    const searchQuery = urlParams.get("search") || "";
    const category = urlParams.get("category") || "All";

    const globalSearch = document.getElementById("globalSearch");
    if (globalSearch && searchQuery) {
      globalSearch.value = searchQuery;
    }

    const catFilter = document.getElementById("categoryFilter");
    if (catFilter) {
      // Categories are not directly supported by Open Library Search API in a filterable way
      // We will just pass the search query to the API
      catFilter.value = category;
      catFilter.addEventListener("change", (e) => {
        const selectedCat = e.target.value;
        const searchVal = document.getElementById("globalSearch")?.value.trim() || "";
        let newUrl = "books.html?";
        if (searchVal) newUrl += `search=${encodeURIComponent(searchVal)}&`;
        newUrl += `category=${encodeURIComponent(selectedCat)}`; // Keep category in URL for UI consistency
        window.history.pushState({}, "", newUrl);
        fetchBooksAndRender(searchVal, selectedCat, document.getElementById("booksGrid"), true);
      });
    }
    fetchBooksAndRender(searchQuery, category, document.getElementById("booksGrid"), true);
  }

  // Favorites Page
  if (document.getElementById("favoritesGrid")) {
    loadFavoritesPage();
  }

  // Events Page
  if (document.getElementById("eventsList")) {
    renderEvents(MOCK_EVENTS, document.getElementById("eventsList"));
  }

  // Complaints Page
  if (document.getElementById("complaintForm")) {
    document.getElementById("complaintForm").addEventListener("submit", (e) => {
      e.preventDefault();
      alert("Thank you! Your feedback has been submitted.");
      document.getElementById("complaintForm").reset();
    });
  }
});

// ==================== Book Rendering & Filtering (with Open Library API) ====================
async function fetchBooksAndRender(searchQuery = "", category = "", container, showFavButton = true, limit = 10) {
  if (!container) return;

  let url = `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQuery || "" )}&limit=${limit}`;
  if (category && category !== "All") {
    // Open Library API doesn't have a direct 'category' filter like our mock. 
    // We can try to add it to the general query, but it might not be accurate.
    // For now, we'll just search by the main query.
    url += `&subject=${encodeURIComponent(category)}`;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch books from Open Library");
    const data = await res.json();
    
    const books = data.docs.map(doc => ({
      id: doc.key.split("/").pop(), // Extract ID from key
      title: doc.title,
      author: doc.author_name ? doc.author_name.join(", ") : "Unknown Author",
      coverImage: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : "https://via.placeholder.com/150x200?text=No+Cover"
    }));
    
    renderBookGrid(books, container, showFavButton);
  } catch (error) {
    console.error("Error fetching books:", error);
    container.innerHTML = 	erase<p>Failed to load books. Please try again later.</p>";
  }
}

function renderBookGrid(books, container, showFavButton = true) {
  if (books.length === 0) {
    container.innerHTML = 	erase<p>No books found.</p>";
    return;
  }
  container.innerHTML = books.map(book => `
    <div class="book-card">
      <img src="${book.coverImage}" alt="${book.title}">
      <h4>${book.title}</h4>
      <p>${book.author}</p>
      ${showFavButton
        ? `<button class="btn-fav" onclick="addToFavorites('${book.id}')">♥ Add to Favorites</button>`
        : `<button class="btn-remove-fav" onclick="removeFromFavorites('${book.id}')">Remove</button>`
      }
    </div>
  `).join("");
}

// ==================== Favorites Logic ====================
window.addToFavorites = function(bookId) {
  let favs = JSON.parse(localStorage.getItem("favorites") || "[]");
  if (!favs.includes(bookId)) {
    favs.push(bookId);
    localStorage.setItem("favorites", JSON.stringify(favs));
    alert("Book added to favorites!");
  } else {
    alert("Book is already in favorites.");
  }
};

window.removeFromFavorites = function(bookId) {
  let favs = JSON.parse(localStorage.getItem("favorites") || "[]");
  favs = favs.filter(id => id !== bookId);
  localStorage.setItem("favorites", JSON.stringify(favs));
  alert("Removed from favorites.");
  loadFavoritesPage();
};

async function loadFavoritesPage() {
  const grid = document.getElementById("favoritesGrid");
  if (!grid) return;

  const favIds = JSON.parse(localStorage.getItem("favorites") || "[]");
  
  // Fetch details for each favorite book from Open Library API
  const favBooksPromises = favIds.map(async (bookId) => {
    try {
      const res = await fetch(`https://openlibrary.org/works/${bookId}.json`);
      if (!res.ok) throw new Error(`Failed to fetch book ${bookId}`);
      const data = await res.json();
      
      // Fetch cover image separately if not available in the work data
      let coverImage = `https://via.placeholder.com/150x200?text=No+Cover`;
      if (data.covers && data.covers.length > 0) {
        coverImage = `https://covers.openlibrary.org/b/id/${data.covers[0]}-M.jpg`;
      }

      // Fetch author name from author key
      let authorName = "Unknown Author";
      if (data.authors && data.authors.length > 0 && data.authors[0].author.key) {
        const authorKey = data.authors[0].author.key.split("/").pop();
        const authorRes = await fetch(`https://openlibrary.org/authors/${authorKey}.json`);
        if (authorRes.ok) {
          const authorData = await authorRes.json();
          authorName = authorData.name;
        }
      }

      return {
        id: bookId,
        title: data.title,
        author: authorName,
        coverImage: coverImage
      };
    } catch (error) {
      console.error(`Error fetching favorite book ${bookId}:`, error);
      return null; // Return null for failed fetches
    }
  });

  const favBooks = (await Promise.all(favBooksPromises)).filter(book => book !== null);

  if (favBooks.length === 0) {
    grid.innerHTML = 	erase<p>You have no favorite books yet.</p>";
    return;
  }

  renderBookGrid(favBooks, grid, false);
}

// ==================== Events Logic ====================
function loadUpcomingEvents() {
  const container = document.getElementById("upcomingEvents");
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
  `).join("");
}

window.registerForEvent = function(eventId) {
  alert("Successfully registered for the event!");
};
