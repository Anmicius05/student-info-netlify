const { query } = require('./_lib/db');
const { ok, fail, readJson, requireAuth } = require('./_lib/http');
const { validateStudent, cleanStudent } = require('./_lib/validate');
const { toNetlify } = require('./_adapter');

/** GET 详情；PUT 修改；DELETE 删除（仅管理员）。id 来自重定向注入的 ?id= */
module.exports.handler = toNetlify(async function (req, res) {
  const user = requireAuth(req, res, ['ADMIN']);
  if (!user) return;
  const id = req.query.id;
  if (!id) return fail(res, 400, '缺少学生 id');

  try {
    if (req.method === 'GET') {
      const { rows } = await query('SELECT * FROM students WHERE id = $1', [id]);
      if (!rows.length) return fail(res, 404, '学生记录不存在');
      return ok(res, rows[0]);
    }

    if (req.method === 'PUT') {
      const { rows: exists } = await query('SELECT id FROM students WHERE id = $1', [id]);
      if (!exists.length) return fail(res, 404, '学生记录不存在');
      const body = await readJson(req);
      const err = validateStudent(body);
      if (err) return fail(res, 400, err);
      const s = cleanStudent(body);
      await query(
        'UPDATE students SET sno=$1, name=$2, gender=$3, age=$4, class_name=$5, '
        + 'major=$6, phone=$7, email=$8, updated_at=NOW() WHERE id=$9',
        [s.sno, s.name, s.gender, s.age, s.class_name, s.major, s.phone, s.email, id]
      );
      return ok(res, null, '修改成功');
    }

    if (req.method === 'DELETE') {
      await query('UPDATE users SET sno = NULL WHERE sno = (SELECT sno FROM students WHERE id = $1)', [id]);
      const { rowCount } = await query('DELETE FROM students WHERE id = $1', [id]);
      if (!rowCount) return fail(res, 404, '学生记录不存在');
      return ok(res, null, '删除成功');
    }

    return fail(res, 405, '不支持的请求方法');
  } catch (e) {
    if (e.code === '23505') return fail(res, 409, '学号已存在，请勿重复添加');
    console.error('students-detail error:', e);
    return fail(res, 500, '操作失败：' + (e.message || '服务器错误'));
  }
});
