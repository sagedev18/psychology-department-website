(function () {
  const KEY = 'esut_department_data';
  const SESSION_KEY = 'esutAdminSession';
  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const fallback = { news: [], events: [], courses: [], staff: [], gallery: [] };

  function normalize(data) {
    const result = data && typeof data === 'object' ? data : {};
    for (const name of Object.keys(fallback)) if (!Array.isArray(result[name])) result[name] = [];
    return result;
  }
  function sessionToken() {
    try {
      const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return session && session.token && session.expiresAt > Date.now() ? session.token : '';
    } catch (error) { return ''; }
  }
  async function load() {
    try {
      const response = await fetch('/api/data', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || `Content service returned ${response.status}`);
      const data = normalize(result.data);
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (error) {}
      return data;
    } catch (error) {
      if (!isLocal) throw error;
      try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); }
      catch (parseError) { return normalize(fallback); }
    }
  }
  async function save(data) {
    const token = sessionToken();
    if (!token) throw new Error('Sign in again before publishing changes.');
    const response = await fetch('/api/save-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ data: normalize(data) })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.error || `Save failed (${response.status}).`);
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (error) {}
    window.dispatchEvent(new CustomEvent('esutDataChanged', { detail: data }));
    return true;
  }
  async function mutate(collection, operation) {
    const data = await load();
    if (!Object.prototype.hasOwnProperty.call(fallback, collection)) throw new Error('Unknown content collection.');
    const result = operation(data[collection]);
    await save(data);
    return result;
  }
  function createId(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`; }

  window.ESUTData = {
    KEY,
    load,
    save,
    createId,
    isUsingAPI: () => !isLocal,
    add: (collection, item) => mutate(collection, items => {
      const created = { ...item, id: item.id || createId(collection.slice(0, -1)) };
      items.push(created);
      return created;
    }),
    update: (collection, item) => mutate(collection, items => {
      const index = items.findIndex(entry => entry.id === item.id);
      if (index < 0) throw new Error('Item not found. Refresh and retry.');
      items[index] = { ...items[index], ...item };
      return items[index];
    }),
    delete: (collection, id) => mutate(collection, items => {
      const index = items.findIndex(entry => entry.id === id);
      if (index >= 0) items.splice(index, 1);
      return true;
    })
  };
})();
