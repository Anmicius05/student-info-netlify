const bcrypt = require('bcryptjs');
const { query } = require('./_lib/db');
const { ok, fail, readJson, signToken, setAuthCookie } = require('./_lib/http');
const { toNetlify } = require('./_adapter');

module.exports.handler = toNetlify(async function (req, res) {
  if (req.method !== 'POST') return fail(res, 405, '仅支持 POST 请求');
  try {
    const { username, password } = await readJson(req);
    if (!username || !password) return fail(res, 400, '请输入账号和密码');

    const { rows } = await query(
      'SELECT * FROM users WHERE (username = $1 OR sno = $2) AND status = 1 LIMIT 1',
      [String(username).trim(), String(username).trim()]
    );
    const user = rows[0];
    if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
      return fail(res, 401, '账号或密码错误，或账号已被停用');
    }

    const token = signToken(user);
    setAuthCookie(res, token);
    return ok(res, {
      id: user.id, username: user.username, role: user.role,
      name: user.real_name, sno: user.sno,
    }, '登录成功');
  } catch (e) {
    console.error('login error:', e);
    return fail(res, 500, '登录失败：' + (e.message || '服务器错误'));
  }
});
