// ຕົວຊ່ວຍເອີ້ນ API + ຈັດການ Token
const Auth = {
  getToken() { return localStorage.getItem(CONFIG.TOKEN_KEY); },
  setToken(t) { localStorage.setItem(CONFIG.TOKEN_KEY, t); },
  getUser() {
    const u = localStorage.getItem(CONFIG.USER_KEY);
    return u ? JSON.parse(u) : null;
  },
  setUser(u) { localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(u)); },
  clear() {
    localStorage.removeItem(CONFIG.TOKEN_KEY);
    localStorage.removeItem(CONFIG.USER_KEY);
  },
  isLoggedIn() { return !!this.getToken(); }
};

// ຟັງຊັນເອີ້ນ API ກາງ
async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = Auth.getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);

  const res = await fetch(CONFIG.API_BASE + path, opts);

  // Token ໝົດອາຍຸ → ກັບໄປໜ້າ login
  if (res.status === 401 && Auth.isLoggedIn()) {
    Auth.clear();
    location.reload();
    return;
  }

  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }

  if (!res.ok) {
    const message = (data && data.message) || 'ເກີດຂໍ້ຜິດພາດ';
    throw new Error(message);
  }
  return data;
}

const API = {
  get:  (p) => api('GET', p),
  post: (p, b) => api('POST', p, b),
  put:  (p, b) => api('PUT', p, b),
  del:  (p) => api('DELETE', p)
};
