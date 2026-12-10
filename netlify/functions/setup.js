const bcrypt = require('bcryptjs');
const { getPool } = require('./_lib/db');
const { ok, fail, readJson } = require('./_lib/http');
const { toNetlify } = require('./_adapter');

/** 可选：带口令的一键初始化。更推荐直接在 Neon SQL Editor 执行 database/schema.sql */
module.exports.handler = toNetlify(async function (req, res) {
  if (req.method !== 'POST') return fail(res, 405, '仅支持 POST 请求');
  const setupToken = process.env.SETUP_TOKEN;
  if (!setupToken) return fail(res, 403, '未启用初始化接口，请在 Neon SQL Editor 执行 database/schema.sql');

  try {
    const body = await readJson(req);
    if (body.token !== setupToken) return fail(res, 403, '初始化口令错误');
    const adminHash = bcrypt.hashSync('admin', 10);
    await getPool().query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY, username VARCHAR(50) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL, role VARCHAR(20) NOT NULL DEFAULT 'STUDENT',
        real_name VARCHAR(50), sno VARCHAR(20) UNIQUE, status SMALLINT NOT NULL DEFAULT 1,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY, sno VARCHAR(20) NOT NULL UNIQUE, name VARCHAR(50) NOT NULL,
        gender SMALLINT DEFAULT 1, age INT, class_name VARCHAR(50), major VARCHAR(100),
        phone VARCHAR(20), email VARCHAR(100), user_id INT REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      INSERT INTO users(username, password_hash, role, real_name, status)
      SELECT 'admin', $1, 'ADMIN', '系统管理员', 1
      WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin');
    `, [adminHash]);
    return ok(res, null, '数据库初始化完成');
  } catch (e) {
    console.error('setup error:', e);
    return fail(res, 500, '初始化失败：' + (e.message || '服务器错误'));
  }
});
