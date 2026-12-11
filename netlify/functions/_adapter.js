/**
 * Vercel/Node 风格(req,res) -> Netlify 风格(event,context) 适配层。
 * 让业务函数仍可用 req.query / req.headers / readJson(req) / res.setHeader() / res.end()。
 */
function toNetlify(fn) {
  return async function handler(event, context) {
    const rawHeaders = event.headers || {};
    const headers = {};
    Object.keys(rawHeaders).forEach((k) => { headers[k.toLowerCase()] = rawHeaders[k]; });

    const query = { ...(event.queryStringParameters || {}) };
    const path = event.path || '';

    // 兜底：Netlify 新版不会把重定向里的 ?id=:id 占位符替换进 query，
    // 若前端未在 query 带 id，则从路径 /api/students/<id> 中解析。
    if (!query.id) {
      const m = path.match(/\/students\/([0-9]+)/);
      if (m) query.id = m[1];
    }

    const req = {
      method: (event.httpMethod || 'GET').toUpperCase(),
      headers,
      query,
      body: null,
      path,
    };

    if (event.body) {
      let raw = event.body;
      if (event.isBase64Encoded) {
        raw = Buffer.from(raw, 'base64').toString('utf8');
      }
      try { req.body = JSON.parse(raw); }
      catch (e) { req.body = {}; }
    } else {
      req.body = {};
    }

    const res = {
      statusCode: 200,
      headers: {},
      setHeader(key, value) { this.headers[key] = value; },
      end(payload) {
        if (payload !== undefined && payload !== null) {
          if (typeof payload === 'string') {
            this.body = payload;
          } else {
            this.body = JSON.stringify(payload);
          }
        }
      },
    };

    try {
      await fn(req, res);
    } catch (e) {
      console.error('function unhandled error:', e);
      if (!res.body) {
        res.statusCode = 500;
        res.body = JSON.stringify({ ok: false, data: null, message: '服务器内部错误' });
      }
    }

    const respHeaders = { 'Content-Type': 'application/json; charset=utf-8', ...res.headers };
    return {
      statusCode: res.statusCode || 200,
      headers: respHeaders,
      body: res.body || '',
    };
  };
}

module.exports = { toNetlify };
