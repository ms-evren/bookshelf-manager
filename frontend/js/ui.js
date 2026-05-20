const UI = (() => {

  // ── Yardımcılar ─────────────────────────────────────────────────────────────
  function showError(elementId, message) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
  }

  function clearError(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = '';
    el.classList.add('hidden');
  }

  function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent  = message;
    toast.className    = `toast toast--${type} toast--visible`;
    setTimeout(() => toast.classList.remove('toast--visible'), 3000);
  }

  function setLoading(buttonId, isLoading) {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    btn.disabled    = isLoading;
    btn.textContent = isLoading ? 'Loading...' : btn.dataset.label;
  }

  // ── View Yönetimi ────────────────────────────────────────────────────────────
  function showView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.remove('hidden');
    window.location.hash = `view-${viewName}`;
  }

  // ── Navbar ───────────────────────────────────────────────────────────────────
  function renderNavbar(user) {
    const nav = document.getElementById('navbar');
    if (!user) {
      nav.classList.add('hidden');
      return;
    }
    nav.classList.remove('hidden');
    document.getElementById('nav-username').textContent = user.username;
  }

  // ── Kitap Kartı ──────────────────────────────────────────────────────────────
  function createBookCard(book) {
    const card = document.createElement('div');
    card.className  = 'book-card';
    card.dataset.id = book.id;

    const statusClass = book.read_status === 'read' ? 'badge--read' : 'badge--unread';
    const statusText  = book.read_status === 'read' ? 'Read'      : 'Unread';

    card.innerHTML = `
      <div class="book-card__header">
        <h3 class="book-card__title">${escapeHtml(book.title)}</h3>
        <span class="badge ${statusClass}">${statusText}</span>
      </div>
      <p class="book-card__author">${escapeHtml(book.author)}</p>
      <div class="book-card__meta">
        <span class="tag">${escapeHtml(book.genre)}</span>
        <span class="book-card__year">${book.publication_year}</span>
      </div>
      <div class="book-card__actions">
        <button class="btn btn--sm btn--outline btn-edit" data-id="${book.id}">Edit</button>
        <button class="btn btn--sm btn--danger  btn-delete" data-id="${book.id}">Delete</button>
      </div>
    `;
    return card;
  }

  function renderBookList(books) {
    const container = document.getElementById('book-list');
    const empty     = document.getElementById('empty-state');

    container.innerHTML = '';

    if (books.length === 0) {
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    books.forEach(book => container.appendChild(createBookCard(book)));
  }

  // ── Modal (Kitap Ekle / Düzenle) ─────────────────────────────────────────────
  function openModal(book = null) {
    const modal     = document.getElementById('modal');
    const title     = document.getElementById('modal-title');
    const form      = document.getElementById('book-form');

    title.textContent = book ? 'Edit Book' : 'Add New Book';

    // Formu temizle veya doldur
    form.reset();
    clearError('form-error');

    if (book) {
      document.getElementById('book-id').value               = book.id;
      document.getElementById('book-title').value            = book.title;
      document.getElementById('book-author').value           = book.author;
      document.getElementById('book-genre').value            = book.genre;
      document.getElementById('book-publication-year').value = book.publication_year;
      document.getElementById('book-read-status').value      = book.read_status;
    } else {
      document.getElementById('book-id').value = '';
    }

    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('book-title').focus();
  }

  function closeModal() {
    const modal = document.getElementById('modal');
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
  }

  // ── XSS önlemi ──────────────────────────────────────────────────────────────
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return {
    showView, showError, clearError, showToast,
    setLoading, renderNavbar, renderBookList,
    openModal, closeModal,
  };
})();