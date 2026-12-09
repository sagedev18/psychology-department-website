const SESSION_KEY = 'esutAdminSession';
const store = window.ESUTData;
const collections = ['news', 'events', 'courses', 'staff', 'gallery'];
let content;

function setMessage(text, error = false) {
  let node = document.getElementById('adminStatusMessage');
  if (!node) {
    node = document.createElement('p');
    node.id = 'adminStatusMessage';
    node.setAttribute('role', 'status');
    document.querySelector('.dashboard-main')?.prepend(node);
  }
  node.textContent = text;
  node.style.color = error ? '#b42318' : '#287a3e';
}
function escapeText(value) { return String(value == null ? '' : value); }
function getToken() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')?.token || ''; }
  catch (error) { return ''; }
}
async function verify() {
  const token = getToken();
  if (!token) return false;
  const response = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'verify', token }) });
  const result = await response.json();
  return response.ok && result.valid === true;
}
function updateStats() {
  document.getElementById('newsCount').textContent = content.news.length;
  document.getElementById('eventCount').textContent = content.events.length;
  document.getElementById('courseCount').textContent = content.courses.length;
  document.getElementById('staffCount').textContent = content.staff.length;
  document.getElementById('galleryCount').textContent = content.gallery.length;
}
let editMode = { collection: null, id: null };
function renderList(collection, id) {
  const list = document.getElementById(id);
  list.replaceChildren();
  content[collection].forEach(item => {
    const row = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    const title = document.createElement('strong');
    title.textContent = escapeText(item.title || item.name || item.code || item.description || '(untitled)');
    const details = document.createElement('span');
    details.textContent = escapeText(item.date || item.role || item.level || item.category || '');
    meta.append(title, details);
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'delete-btn'; button.textContent = 'Delete';
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await store.delete(collection, item.id); content = await store.load(); render(); setMessage('Deleted and published.'); }
      catch (error) { button.disabled = false; setMessage(error.message, true); }
    });
    const editBtn = document.createElement('button');
    editBtn.type = 'button'; editBtn.className = 'edit-btn'; editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      editMode = { collection, id: item.id };
      const form = document.getElementById(collection + 'Form');
      if (collection === 'courses') {
        document.getElementById('courseLevel').value = item.level || '';
        document.getElementById('courseCode').value = item.code || '';
        document.getElementById('courseTitle').value = item.title || '';
        document.getElementById('courseDesc').value = item.description || '';
        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.textContent = 'Update Course';
        submitBtn.classList.add('editing');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setMessage('Editing course. Fill in changes and click Update Course.');
      } else {
        setMessage('Edit is available for courses.', true);
      }
    });
    if (collection === 'gallery' && item.image) {
      const img = document.createElement('img');
      img.src = item.image;
      img.className = 'gallery-preview';
      img.alt = escapeText(item.description || 'Gallery image');
      img.style.maxWidth = '100%';
      img.style.border = '2px solid var(--line)';
      img.style.borderRadius = '8px';
      img.style.display = 'block';
      row.style.display = 'flex';
      row.style.flexDirection = 'column';
      row.style.alignItems = 'center';
      row.style.gap = '8px';
      row.append(img);
    }
    row.append(meta, editBtn, button); list.appendChild(row);
  });
  if (!content[collection].length) {
    const empty = document.createElement('li'); empty.textContent = 'No entries yet.'; list.appendChild(empty);
  }
}
function render() {
  updateStats();
  renderList('news', 'newsList'); renderList('events', 'eventList'); renderList('courses', 'courseList');
  renderList('staff', 'staffList'); renderList('gallery', 'galleryList');
}
function fileAsDataUrl(file) {
  if (!file) return Promise.resolve('');
  if (!file.type.startsWith('image/')) return Promise.reject(new Error('Choose a valid image file.'));
  if (file.size > 5_000_000) return Promise.reject(new Error('Please use an image smaller than 5 MB.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Could not read the image.')); reader.readAsDataURL(file);
  });
}
function field(form, name) { return String(new FormData(form).get(name) || '').trim(); }
async function onForm(formId, submit) {
  const form = document.getElementById(formId);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]'); button.disabled = true;
    try {
      await submit(form);
      content = await store.load(); render();
      form.reset();
      const preview = document.getElementById(formId === 'staffForm' ? 'staffPhotoPreview' : formId === 'galleryForm' ? 'galleryImagePreview' : null);
      if (preview) { preview.src = ''; preview.classList.remove('show'); }
      const fileInput = document.getElementById(formId === 'staffForm' ? 'staffPhotoFile' : formId === 'galleryForm' ? 'galleryImageFile' : null);
      if (fileInput) fileInput.value = '';
      setMessage('Saved and published. Refresh the public site to see the update.');
    } catch (error) { setMessage(error.message || 'Could not save your change.', true); }
    finally { button.disabled = false; }
  });
}
async function init() {
  if (!(await verify())) { localStorage.removeItem(SESSION_KEY); window.location.replace('index.html'); return; }
  content = await store.load(); render();
  await onForm('newsForm', form => store.add('news', { title: field(form, 'title'), date: field(form, 'date'), category: field(form, 'category'), summary: field(form, 'summary') }));
  await onForm('eventForm', form => store.add('events', { title: field(form, 'title'), date: field(form, 'date'), expiryDate: field(form, 'expiryDate'), venue: field(form, 'venue'), description: field(form, 'description') }));
  await onForm('courseForm', async form => {
    const payload = { level: field(form, 'level'), code: field(form, 'code'), title: field(form, 'title'), description: field(form, 'description') };
    if (editMode.collection === 'courses' && editMode.id) {
      await store.update('courses', { ...payload, id: editMode.id });
    } else {
      await store.add('courses', payload);
    }
    editMode = { collection: null, id: null };
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.textContent = 'Add Course';
    submitBtn.classList.remove('editing');
  });
  await onForm('staffForm', async form => store.add('staff', { name: field(form, 'name'), role: field(form, 'role'), category: field(form, 'category'), email: field(form, 'email'), photo: await fileAsDataUrl(document.getElementById('staffPhotoFile')?.files[0]) || field(form, 'photo') }));
  await onForm('galleryForm', async form => store.add('gallery', { description: field(form, 'description'), image: await fileAsDataUrl(document.getElementById('galleryImageFile')?.files[0]) || field(form, 'image') }));
  document.getElementById('saveBtn').addEventListener('click', () => setMessage('All changes are saved automatically when you add or delete content.'));
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    try { await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout', token: getToken() }) }); }
    finally { localStorage.removeItem(SESSION_KEY); window.location.replace('index.html'); }
  });

  const setupPhotoPreview = (inputId, previewId) => {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    if (!input || !preview) return;
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) { preview.src = ''; preview.classList.remove('show'); return; }
      try {
        preview.src = await fileAsDataUrl(file);
        preview.classList.add('show');
      } catch (error) {
        setMessage(error.message, true);
        preview.src = ''; preview.classList.remove('show');
      }
    });
  };
  setupPhotoPreview('staffPhotoFile', 'staffPhotoPreview');
  setupPhotoPreview('galleryImageFile', 'galleryImagePreview');
}
init().catch(error => setMessage(error.message || 'Could not load the dashboard.', true));
