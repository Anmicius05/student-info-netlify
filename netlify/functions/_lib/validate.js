/** 轻量参数校验，返回错误信息；无错误返回 null */
function validateStudent(body, partial = false) {
  const {
    sno, name, gender, age, class_name, major, phone, email,
  } = body || {};

  if (!partial || sno !== undefined) {
    if (!sno || !/^[0-9A-Za-z_-]{3,20}$/.test(String(sno).trim())) {
      return '学号需为 3~20 位数字、字母、下划线或短横线';
    }
  }
  if (!partial || name !== undefined) {
    if (!name || String(name).trim().length > 50) return '姓名不能为空且不超过 50 字';
  }
  if (gender !== undefined && ![1, 2, null, ''].includes(Number(gender))) {
    return '性别只能是 1（男）或 2（女）';
  }
  if (age !== undefined && age !== null && age !== '') {
    const n = Number(age);
    if (!Number.isInteger(n) || n < 1 || n > 120) return '年龄需为 1~120 的整数';
  }
  if (email !== undefined && email !== null && email !== '') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) return '邮箱格式不正确';
  }
  if (phone !== undefined && phone !== null && phone !== '') {
    if (!/^[0-9+\-\s]{6,20}$/.test(String(phone))) return '手机号格式不正确';
  }
  return null;
}

function cleanStudent(body) {
  const str = (v) => (v === undefined || v === null || v === '' ? null : String(v).trim());
  return {
    sno: str(body.sno),
    name: str(body.name),
    gender: body.gender === undefined || body.gender === '' || body.gender === null ? null : Number(body.gender),
    age: body.age === undefined || body.age === '' || body.age === null ? null : Number(body.age),
    class_name: str(body.class_name),
    major: str(body.major),
    phone: str(body.phone),
    email: str(body.email),
  };
}

module.exports = { validateStudent, cleanStudent };
