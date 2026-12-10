const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'sims_token';
const MAX_AGE = 60 * 60 * 24; // 24 小时

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function ok(res, data, message) {
  send(res, 200, { ok: true, data: data ?? null, message: message || '' });
}

function fail(res, status, message) {
  send(res, status, { ok: false, data: null, message });
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) reject(new Error('请求体过大'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(new Error('请求体不是合法 JSON')); }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const result = {};
  const header = req.headers && req.headers.cookie;
  if (!header) return result;
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx < 0) return;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    try { result[key] = decodeURIComponent(value); } catch (e) { result[key] = value; }
  });
  return result;
}

function getToken(req) {
  return parseCookies(req)[COOKIE_NAME] || null;
}

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET 未配置');
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role, name: user.real_name },
    secret,
    { expiresIn: '24h' }
  );
}

function setAuthCookie(res, token) {
  const secure = process.env.VERCEL_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`);
}

function clearAuthCookie(res) {
  res.setHeader('Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function currentUser(req) {
  const token = getToken(req);
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    return null;
  }
}

/** 校验登录状态；roles 为空表示任意已登录用户 */
function requireAuth(req, res, roles) {
  const user = currentUser(req);
  if (!user) {
    fail(res, 401, '未登录或登录已过期，请重新登录');
    return null;
  }
  if (roles && roles.length && !roles.includes(user.role)) {
    fail(res, 403, '没有权限执行此操作');
    return null;
  }
  return user;
}

module.exports = {
  send, ok, fail, readJson, getToken, signToken,
  setAuthCookie, clearAuthCookie, currentUser, requireAuth, COOKIE_NAME,
};
