(() => {
  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const pages = [
    ['Home', 'index.html', 'home department psychology esut'], ['About Us', 'about.html', 'history mission vision objectives'],
    ['Programs', 'programs.html', 'programs undergraduate postgraduate admission'], ['Academics', 'academics.html', 'curriculum courses semester'],
    ['Course Descriptions', 'course-descriptions.html', 'course descriptions syllabus'], ['News & Events', 'news.html', 'news events announcements'],
    ['Staff', 'staff.html', 'staff faculty lecturers'], ['Contact', 'contact.html', 'contact email address']
  ];
  function initNavigation() {
    const button = document.getElementById('mobileMenuBtn');
    const nav = document.querySelector('#navBar .nav-menu');
    if (button && nav) button.addEventListener('click', () => nav.classList.toggle('active'));
    const header = document.querySelector('.header');
    if (header) {
      let lastScrollY = window.scrollY;
      window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;
        header.classList.toggle('is-scrolled', currentScrollY > 40);
        if (currentScrollY > lastScrollY && currentScrollY > 100) {
          header.classList.add('header-hidden');
        } else {
          header.classList.remove('header-hidden');
        }
        lastScrollY = currentScrollY;
      }, { passive: true });
    }
    document.addEventListener('click', event => {
      const anchor = event.target.closest('a[href^="#"]');
      if (!anchor || anchor.getAttribute('href') === '#') return;
      const target = document.getElementById(decodeURIComponent(anchor.getAttribute('href').slice(1)));
      if (target) { event.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
  }
  function renderSearch() {
    const input = document.getElementById('homeSearch');
    const output = document.getElementById('searchResults');
    if (!input || !output) return;
    const run = () => {
      const query = input.value.trim().toLowerCase();
      if (!query) { output.innerHTML = ''; return; }
      const terms = query.split(/\s+/);
      const matches = pages.filter(item => terms.every(term => (item[0] + ' ' + item[2]).toLowerCase().includes(term))).map(item => ({ title: item[0], url: item[1] }));
      document.querySelectorAll('.course-description-item').forEach(card => {
        const code = card.querySelector('.course-code')?.textContent || '';
        const title = card.querySelector('.course-title')?.textContent || '';
        if (terms.every(term => (code + ' ' + title).toLowerCase().includes(term))) matches.push({ title: `${code} — ${title}`, url: `course-descriptions.html#${card.id}` });
      });
      output.innerHTML = matches.length ? matches.slice(0, 12).map(item => `<div class="search-result-item"><a href="${escapeHtml(item.url)}">${escapeHtml(item.title)}</a></div>`).join('') : '<div class="search-result-item">No results found.</div>';
    };
    input.addEventListener('input', run);
    input.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); run(); } });
  }
  function renderCourseFilter() {
    const input = document.getElementById('courseSearchInput');
    if (!input) return;
    const cards = [...document.querySelectorAll('.course-description-item')];
    const status = document.getElementById('courseSearchStatus');
    const clear = document.getElementById('courseSearchClear');
    const apply = () => {
      const query = input.value.trim().toLowerCase();
      let count = 0;
      cards.forEach(card => {
        const show = (card.textContent || '').toLowerCase().includes(query);
        card.hidden = !show;
        if (show) count++;
      });
      document.querySelectorAll('.level-section').forEach(section => { section.hidden = ![...section.querySelectorAll('.course-description-item')].some(card => !card.hidden); });
      if (status) status.textContent = query ? `${count} course${count === 1 ? '' : 's'} match.` : '';
    };
    input.addEventListener('input', apply);
    if (clear) clear.addEventListener('click', () => { input.value = ''; apply(); input.focus(); });
  }
  function renderNews(data) {
    const format = item => `<article class="announcement-card"><div class="announcement-date"><span class="date-day">${escapeHtml(new Date(item.date || Date.now()).getDate())}</span></div><div class="announcement-content"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.summary)}</p><span class="announcement-tag">${escapeHtml(item.category)}</span></div></article>`;
    const home = document.getElementById('homeNewsList');
    if (home) home.innerHTML = (data.news || []).slice(0, 3).map(format).join('');
    const news = document.getElementById('newsListContainer');
    if (news) news.innerHTML = (data.news || []).map(format).join('') || '<p>No announcements available.</p>';
    const gallery = document.getElementById('eventGalleryContainer');
    if (gallery) gallery.innerHTML = (data.gallery || []).map(item => `<div class="gallery-item"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.description)}" loading="lazy"><div class="gallery-overlay"><p>${escapeHtml(item.description)}</p></div></div>`).join('') || '<p>No gallery images yet.</p>';
  }
  async function handleAdminLogin(event) {
    event.preventDefault();
    const username = document.getElementById('adminUsername')?.value.trim();
    const password = document.getElementById('adminPassword')?.value;
    const message = document.getElementById('adminLoginMessage');
    try {
      const response = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'login', username, password }) });
      const result = await response.json();
      if (!response.ok || !result.success || !result.token) throw new Error(result.error || 'Login failed.');
      localStorage.setItem('esutAdminSession', JSON.stringify({ username, token: result.token, expiresAt: result.expiresAt }));
      document.getElementById('adminLoginFormContainer').style.display = 'none';
      document.getElementById('adminPanel').style.display = 'block';
      if (message) message.textContent = '';
    } catch (error) { if (message) message.textContent = error.message; }
  }
  function closeAdminDashboard() {
    const modal = document.getElementById('adminModal');
    if (modal) modal.style.display = 'none';
    document.body.style.overflow = '';
  }
  function openAdminDashboard() {
    const modal = document.getElementById('adminModal');
    if (modal) { modal.style.display = 'block'; document.body.style.overflow = 'hidden'; }
  }
  function showNewsManager() {
    const manager = document.getElementById('newsManager');
    if (manager) manager.style.display = manager.style.display === 'block' ? 'none' : 'block';
  }
  async function addNews(event) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      await window.ESUTData.add('news', { title: document.getElementById('newsTitle').value.trim(), summary: document.getElementById('newsSummary').value.trim(), category: document.getElementById('newsCategory').value, date: new Date().toISOString().slice(0, 10) });
      form.reset();
      const data = await window.ESUTData.load();
      renderNews(data);
      const message = document.getElementById('adminLoginMessage');
      if (message) message.textContent = 'Announcement published.';
    } catch (error) { const message = document.getElementById('adminLoginMessage'); if (message) message.textContent = error.message; }
  }
  function initContactForm() {
    const messageField = document.getElementById('message');
    if (!messageField) return;
    const form = messageField.closest('form');
    if (!form) return;
    form.onsubmit = null;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const name = document.getElementById('name')?.value.trim() || '';
      const email = document.getElementById('email')?.value.trim() || '';
      const subject = document.getElementById('subject')?.value.trim() || 'Website enquiry';
      const body = `From: ${name} (${email})\n\n${messageField.value.trim()}`;
      window.location.href = `mailto:psychology@esut.edu.ng?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
  window.openAdminDashboard = openAdminDashboard;
  window.closeAdminDashboard = closeAdminDashboard;
  window.showNewsManager = showNewsManager;
  window.handleAdminLogin = handleAdminLogin;
  window.addNews = addNews;

  function initCounters() {
    const counters = document.querySelectorAll('.counter');
    if (!counters.length) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          if (el.dataset.animated === 'true') return;
          el.dataset.animated = 'true';
          animateCounter(el);
          observer.unobserve(el);
        }
      });
    }, { threshold: 0 });
    counters.forEach(c => {
      const rect = c.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        c.dataset.animated = 'true';
        animateCounter(c);
      } else {
        observer.observe(c);
      }
    });
  }

  function animateCounter(el) {
    const targetText = el.getAttribute('data-count') || el.textContent;
    const match = targetText.match(/(\d+)/);
    if (!match) return;
    const target = parseInt(match[1], 10);
    const suffix = el.textContent.replace(match[1], '') || '';
    const duration = 1500;
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const current = Math.floor(progress * target);
      el.textContent = current + suffix;
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target + suffix;
    };
    requestAnimationFrame(step);
  }

  function initTheme() {
    const toggle = document.getElementById('themeToggle');
    if (!toggle) return;
    const html = document.documentElement;
    const saved = localStorage.getItem('esutTheme');
    const isDark = saved === 'dark';
    if (isDark) html.classList.add('dark-theme');
    const icon = toggle.querySelector('.theme-toggle-icon');
    const label = toggle.querySelector('.theme-toggle-label');
    if (icon) icon.textContent = isDark ? '☀' : '☾';
    if (label) label.textContent = isDark ? 'Light mode' : 'Dark mode';
    toggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.addEventListener('click', () => {
      const isDark = html.classList.toggle('dark-theme');
      localStorage.setItem('esutTheme', isDark ? 'dark' : 'light');
      toggle.setAttribute('aria-pressed', isDark);
      const icon = toggle.querySelector('.theme-toggle-icon');
      const label = toggle.querySelector('.theme-toggle-label');
      if (icon) icon.textContent = isDark ? '☀' : '☾';
      if (label) label.textContent = isDark ? 'Light mode' : 'Dark mode';
      toggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }

  function initLightbox() {
    if (!document.getElementById('photoLightbox')) {
      const lightbox = document.createElement('div');
      lightbox.id = 'photoLightbox';
      lightbox.className = 'photo-lightbox';
      lightbox.style.display = 'none';
      lightbox.innerHTML = `
        <button id="lightboxClose" class="lightbox-close" aria-label="Close">✕</button>
        <img id="lightboxImage" src="" alt="" style="max-width: 100%; max-height: 80vh; object-fit: contain; border-radius: 8px; box-shadow: 0 0 30px rgba(0,0,0,0.5);">
        <div id="lightboxCaption" class="lightbox-caption" style="color: white; text-align: center; margin-top: 12px; font-size: 1rem;"></div>
      `;
      document.body.appendChild(lightbox);
    }

    const lightbox = document.getElementById('photoLightbox');
    const lightboxImg = document.getElementById('lightboxImage');
    const lightboxCaption = document.getElementById('lightboxCaption');
    const closeBtn = document.getElementById('lightboxClose');

    const openLightbox = (src, alt) => {
      lightboxImg.src = src;
      lightboxCaption.textContent = alt || '';
      lightbox.style.display = 'flex';
      document.body.style.overflow = 'hidden';
    };

    const closeLightbox = () => {
      lightbox.style.display = 'none';
      document.body.style.overflow = '';
    };

    closeBtn.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.body.addEventListener('click', (e) => {
      const img = e.target.closest('img.gallery-preview, .gallery-item img');
      if (img && img.src) {
        e.preventDefault();
        openLightbox(img.src, img.alt);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNavigation(); renderSearch(); renderCourseFilter(); initContactForm(); initCounters(); initTheme(); initLightbox();
    window.ESUTData?.load().then(renderNews).catch(error => console.warn('Website content unavailable:', error.message));
    document.querySelectorAll('#adminModal').forEach(modal => modal.addEventListener('click', event => { if (event.target === modal) closeAdminDashboard(); }));
  });
})();
