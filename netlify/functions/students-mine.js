const { query } = require('./_lib/db');
const { ok, fail, requireAuth } = require('./_lib/http');
const { toNetlify } = require('./_adapter');

/** GET 学生查看本人信息 */
module.exports.handler = toNetlify(async function (req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  if (req.method !== 'GET') return fail(res, 405, '仅支持 GET 请求');

  try {
    const { rows } = await query(
      `SELECT id, sno, name, gender, age, class_name, major, phone, email,
              to_char(created_at AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM-DD HH24:MI') AS created_at
       FROM students WHERE sno = $1 OR user_id = $2 LIMIT 1`,
      [user.sno, user.id]
    );
    if (!rows.length) return fail(res, 404, '未找到你的学生信息，请联系管理员');
    return ok(res, rows[0]);
  } catch (e) {
    console.error('mine error:', e);
    return fail(res, 500, '查询失败：' + (e.message || '服务器错误'));
  }
});
