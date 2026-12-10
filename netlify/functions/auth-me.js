const { ok, requireAuth } = require('./_lib/http');
const { toNetlify } = require('./_adapter');

module.exports.handler = toNetlify(async function (req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  return ok(res, user);
});
