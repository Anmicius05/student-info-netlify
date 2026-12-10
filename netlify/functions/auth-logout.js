const { ok, clearAuthCookie } = require('./_lib/http');
const { toNetlify } = require('./_adapter');

module.exports.handler = toNetlify(async function (req, res) {
  clearAuthCookie(res);
  return ok(res, null, '已退出登录');
});
