/** 前端公共工具：请求封装、提示、弹窗、鉴权守卫 */
window.App = (function () {
  async function api(path, options = {}) {
    const opts = { credentials: 'same-origin', headers: {}, ...options };
    if (opts.body && typeof opts.body !== 'string') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch('/api' + path, opts);
    let data;
    try { data = await res.json(); }
    catch (e) { throw new Error('服务器返回了无法解析的响应（HTTP ' + res.status + '）'); }
    if (!res.ok || data.ok === false) {
      const err = new Error(data.message || '请求失败（HTTP ' + res.status + '）');
      err.status = res.status;
      throw err;
    }
    return data.data;
  }

  let toastTimer;
  function toast(message, type = 'success') {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.className = type;
    el.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 3000);
  }

  function esc(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function openModal(html) {
    closeModal();
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'modalMask';
    mask.innerHTML = '<div class="modal">' + html + '</div>';
    mask.addEventListener('click', (e) => { if (e.target === mask) closeModal(); });
    document.body.appendChild(mask);
  }

  function closeModal() {
    const el = document.getElementById('modalMask');
    if (el) el.remove();
  }

  async function requireLogin(role) {
    let user;
    try { user = await api('/auth/me'); }
    catch (e) { location.href = '/index.html'; return null; }
    if (role && user.role !== role) {
      location.href = user.role === 'ADMIN' ? '/admin.html' : '/student.html';
      return null;
    }
    return user;
  }

  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
    location.href = '/index.html';
  }

  function nav(user, active) {
    const roleText = user.role === 'ADMIN'
      ? '<span class="badge">管理员</span>'
      : '<span class="badge student">学生</span>';
    const links = user.role === 'ADMIN'
      ? '<a href="/admin.html" class="' + (active === 'admin' ? 'active' : '') + '">学生管理</a>'
      : '<a href="/student.html" class="' + (active === 'student' ? 'active' : '') + '">我的信息</a>';
    return '<nav class="navbar"><div class="container navbar-inner">'
      + '<a class="brand" href="' + (user.role === 'ADMIN' ? '/admin.html' : '/student.html') + '">'
      + '<span class="brand-icon">🎓</span>学生信息管理系统</a>'
      + '<div class="nav-links">' + links + roleText
      + '<span style="color:var(--muted);font-size:.85rem">' + esc(user.name || user.username) + '</span>'
      + '<a href="#" id="logoutBtn">退出</a></div></div></nav>';
  }

  function bindLogout() {
    const btn = document.getElementById('logoutBtn');
    if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); logout(); });
  }

  return { api, toast, esc, openModal, closeModal, requireLogin, logout, nav, bindLogout };
})();
