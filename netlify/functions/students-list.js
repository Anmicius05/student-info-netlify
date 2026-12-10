const { query } = require('./_lib/db');
const { ok, fail, readJson, requireAuth } = require('./_lib/http');
const { validateStudent, cleanStudent } = require('./_lib/validate');
const { toNetlify } = require('./_adapter');

/** GET 管理员分页查询；POST 管理员新增 */
module.exports.handler = toNetlify(async function (req, res) {
  const user = requireAuth(req, res, ['ADMIN']);
  if (!user) return;

  try {
    if (req.method === 'GET') {
      const keyword = req.query.keyword ? String(req.query.keyword).trim() : '';
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const size = Math.min(100, Math.max(1, parseInt(req.query.size, 10) || 10));
      const like = `%${keyword}%`;
      const where = keyword
        ? 'WHERE sno ILIKE $1 OR name ILIKE $1 OR class_name ILIKE $1 OR major ILIKE $1'
        : '';
      const params = keyword ? [like] : [];

      const countResult = await query(`SELECT COUNT(*)::int AS total FROM students ${where}`, params);
      const total = countResult.rows[0].total;

      const listParams = keyword ? [like, size, (page - 1) * size] : [size, (page - 1) * size];
      const listSql = `SELECT id, sno, name, gender, age, class_name, major, phone, email,
                      to_char(created_at AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM-DD HH24:MI') AS created_at
                      FROM students ${where}
                      ORDER BY id DESC LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`;
      const listResult = await query(listSql, listParams);

      return ok(res, {
        list: listResult.rows, total, page, size,
        totalPages: Math.max(1, Math.ceil(total / size)),
      });
    }

    if (req.method === 'POST') {
      const body = await readJson(req);
      const err = validateStudent(body);
      if (err) return fail(res, 400, err);
      const s = cleanStudent(body);
      const { rows } = await query(
        'INSERT INTO students(sno, name, gender, age, class_name, major, phone, email) '
        + 'VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
        [s.sno, s.name, s.gender, s.age, s.class_name, s.major, s.phone, s.email]
      );
      return ok(res, { id: rows[0].id }, '新增成功');
    }

    return fail(res, 405, '不支持的请求方法');
  } catch (e) {
    if (e.code === '23505') return fail(res, 409, '学号已存在，请勿重复添加');
    console.error('students-list error:', e);
    return fail(res, 500, '操作失败：' + (e.message || '服务器错误'));
  }
});
