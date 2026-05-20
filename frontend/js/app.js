// ── Uygulama başlangıcı ───────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initRouter();
  bindAuthEvents();
  bindBookEvents();
  bindNavEvents();

  // 401 gelirse otomatik login'e yönlendir
  window.addEventListener('auth:logout', () => UI.showView('login'));
});

// ── Router ────────────────────────────────────────────────────────────────────
function initRouter() {
  const hash = window.location.hash.replace('#', '');

  // URL'de reset token varsa doğrudan reset view'ını göster
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('token')) {
    document.getElementById('reset-token-input').value = urlParams.get('token');
    UI.showView('reset');
    return;
  }

  if (Auth.isLoggedIn()) {
    UI.renderNavbar(Auth.getUser());
    UI.showView('app');
    loadBooks();
  } else {
    UI.showView(hash === 'view-register' ? 'register' : 'login');
  }
}

// ── Kitap İşlemleri ───────────────────────────────────────────────────────────
async function loadBooks() {
  const genre       = document.getElementById('filter-genre').value;
  const read_status = document.getElementById('filter-status').value;

  try {
    const { data } = await booksAPI.getAll({ genre, read_status });
    UI.renderBookList(data);
  } catch (err) {
    UI.showToast(err.message, 'error');
  }
}

function bindBookEvents() {
  // Filtre değişince listeyi yenile
  document.getElementById('filter-genre').addEventListener('change',  loadBooks);
  document.getElementById('filter-status').addEventListener('change', loadBooks);

  // Yeni kitap butonu
  document.getElementById('btn-add-book').addEventListener('click', () => UI.openModal());

  // Modal kapat
  document.getElementById('modal-close').addEventListener('click',    UI.closeModal);
  document.getElementById('modal-overlay').addEventListener('click',  UI.closeModal);

  // Kitap kaydet (ekle veya güncelle)
  document.getElementById('book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    UI.clearError('form-error');

    const id   = document.getElementById('book-id').value;
    const body = {
      title:            document.getElementById('book-title').value.trim(),
      author:           document.getElementById('book-author').value.trim(),
      genre:            document.getElementById('book-genre').value.trim(),
      publication_year: Number(document.getElementById('book-publication-year').value),
      read_status:      document.getElementById('book-read-status').value,
    };

    // Frontend validasyon
    if (!body.title || !body.author || !body.genre || !body.publication_year) {
      UI.showError('form-error', 'Please fill in all required fields.');
      return;
    }

    try {
      if (id) {
        await booksAPI.update(id, body);
        UI.showToast('Book updated successfully.');
      } else {
        await booksAPI.create(body);
        UI.showToast('Book added successfully.');
      }
      UI.closeModal();
      loadBooks();
    } catch (err) {
      UI.showError('form-error', err.message);
    }
  });

  // Düzenle / Sil — event delegation ile kitap listesinde yönetilir
  document.getElementById('book-list').addEventListener('click', async (e) => {
    const id = e.target.dataset.id;
    if (!id) return;

    if (e.target.classList.contains('btn-delete')) {
      if (!confirm('Are you sure you want to delete this book?')) return;
      try {
        await booksAPI.remove(id);
        UI.showToast('Book deleted successfully.');
        loadBooks();
      } catch (err) {
        UI.showToast(err.message, 'error');
      }
    }

    if (e.target.classList.contains('btn-edit')) {
      try {
        const { data } = await booksAPI.getOne(id);
        UI.openModal(data);
      } catch (err) {
        UI.showToast(err.message, 'error');
      }
    }
  });
}

// ── Auth Olayları ─────────────────────────────────────────────────────────────
function bindAuthEvents() {
  // Login formu
  document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    UI.clearError('login-error');

    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      UI.showError('login-error', 'Email and password are required.');
      return;
    }

    try {
      const user = await Auth.login(email, password);
      UI.renderNavbar(user);
      UI.showView('app');
      loadBooks();
    } catch (err) {
      UI.showError('login-error', err.message);
    }
  });

  // Register formu
  document.getElementById('form-register').addEventListener('submit', async (e) => {
    e.preventDefault();
    UI.clearError('register-error');

    const username = document.getElementById('reg-username').value.trim();
    const email    = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm  = document.getElementById('reg-confirm').value;

    if (!username || !email || !password) {
      UI.showError('register-error', 'All fields are required.');
      return;
    }
    if (password !== confirm) {
      UI.showError('register-error', 'Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      UI.showError('register-error', 'Password must be at least 8 characters.');
      return;
    }

    try {
      const user = await Auth.register(username, email, password);
      UI.renderNavbar(user);
      UI.showView('app');
      loadBooks();
    } catch (err) {
      UI.showError('register-error', err.message);
    }
  });

  // Forgot password formu
  document.getElementById('form-forgot').addEventListener('submit', async (e) => {
    e.preventDefault();
    UI.clearError('forgot-error');

    const email = document.getElementById('forgot-email').value.trim();
    if (!email) {
      UI.showError('forgot-error', 'Email is required.');
      return;
    }

    try {
      await Auth.forgotPassword(email);
      UI.showToast('Reset link has been sent to your email.');
      UI.showView('login');
    } catch (err) {
      UI.showError('forgot-error', err.message);
    }
  });

  // Reset password formu
  document.getElementById('form-reset').addEventListener('submit', async (e) => {
    e.preventDefault();
    UI.clearError('reset-error');

    const token       = document.getElementById('reset-token-input').value;
    const newPassword = document.getElementById('reset-password').value;
    const confirm     = document.getElementById('reset-confirm').value;

    if (newPassword !== confirm) {
      UI.showError('reset-error', 'Passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      UI.showError('reset-error', 'Password must be at least 8 characters.');
      return;
    }

    try {
      await Auth.resetPassword(token, newPassword);
      UI.showToast('Password updated successfully. You can now log in.');
      // URL'deki token parametresini temizle
      history.replaceState({}, '', '/');
      UI.showView('login');
    } catch (err) {
      UI.showError('reset-error', err.message);
    }
  });

  // View geçiş linkleri
  document.getElementById('link-to-register').addEventListener('click', (e) => { e.preventDefault(); UI.showView('register'); });
  document.getElementById('link-to-login').addEventListener('click',    (e) => { e.preventDefault(); UI.showView('login');    });
  document.getElementById('link-to-forgot').addEventListener('click',   (e) => { e.preventDefault(); UI.showView('forgot');   });
  document.getElementById('link-back-login').addEventListener('click',  (e) => { e.preventDefault(); UI.showView('login');    });
}

// ── Navbar Olayları ───────────────────────────────────────────────────────────
function bindNavEvents() {
  document.getElementById('btn-logout').addEventListener('click', () => {
    Auth.logout();
    UI.renderNavbar(null);
    UI.showView('login');
  });
}