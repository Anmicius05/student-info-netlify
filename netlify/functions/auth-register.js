const bcrypt = require('bcryptjs');
const { getPool } = require('./_lib/db');
const { ok, fail, readJson } = require('./_lib/http');
const { validateStudent, cleanStudent } = require('./_lib/validate');
const { toNetlify } = require('./_adapter');

module.exports.handler = toNetlify(async function (req, res) {
  if (req.method !== 'POST') return fail(res, 405, '仅支持 POST 请求');
  try {
    const body = await readJson(req);
    const err = validateStudent(body);
    if (err) return fail(res, 400, err);
    if (!body.password || String(body.password).length < 6) {
      return fail(res, 400, '密码至少 6 位');
    }
    if (!body.username || !String(body.username).trim()) {
      return fail(res, 400, '请输入用户名');
    }

    const student = cleanStudent(body);
    const username = String(body.username).trim();
    const passwordHash = bcrypt.hashSync(String(body.password), 10);
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const userResult = await client.query(
        'INSERT INTO users(username, password_hash, role, real_name, sno, status) '
        + 'VALUES($1, $2, $3, $4, $5, 1) RETURNING id',
        [username, passwordHash, 'STUDENT', student.name, student.sno]
      );
      const userId = userResult.rows[0].id;
      await client.query(
        'INSERT INTO students(sno, name, gender, age, class_name, major, phone, email, user_id) '
        + 'VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [student.sno, student.name, student.gender, student.age, student.class_name,
          student.major, student.phone, student.email, userId]
      );
      await client.query('COMMIT');
      return ok(res, { username, sno: student.sno }, '注册成功，请登录');
    } catch (e) {
      await client.query('ROLLBACK');
      if (e.code === '23505') return fail(res, 409, '用户名或学号已存在，请更换');
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    console.error('register error:', e);
    return fail(res, 500, '注册失败：' + (e.message || '服务器错误'));
  }
});
