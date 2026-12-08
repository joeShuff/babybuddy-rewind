// Baby Buddy Rewind: tiny read-only proxy + static host. No dependencies (Node 18+).
const http = require('http'), fs = require('fs'), path = require('path');
const BASE = (process.env.BABY_BUDDY_URL || '').replace(/\/$/, '');
const KEY = process.env.BABY_BUDDY_API_KEY || '';
const PORT = process.env.PORT || 3000;
const ALLOWED = /^(children|feedings|sleep|changes|tummy-times|weight|height|head-circumference)\/$/;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/config') {
    return json(res, 200, {
      configured: !!(BASE && KEY),
      weightUnit: process.env.WEIGHT_UNIT || 'kg',
      heightUnit: process.env.HEIGHT_UNIT || 'cm',
      amountUnit: process.env.AMOUNT_UNIT || 'ml',
    });
  }
  if (u.pathname.startsWith('/bb/')) {
    const ep = u.pathname.slice(4);
    if (req.method !== 'GET' || !ALLOWED.test(ep)) return json(res, 403, { error: 'Endpoint not allowed' });
    if (!BASE || !KEY) return json(res, 500, { error: 'BABY_BUDDY_URL and BABY_BUDDY_API_KEY must be set' });
    try {
      const r = await fetch(`${BASE}/api/${ep}${u.search}`, { headers: { Authorization: `Token ${KEY}`, Accept: 'application/json' } });
      res.writeHead(r.status, { 'Content-Type': 'application/json' });
      return res.end(await r.text());
    } catch (e) {
      return json(res, 502, { error: `Cannot reach Baby Buddy at ${BASE}: ${e.message}` });
    }
  }
  const file = path.join(__dirname, 'public', u.pathname === '/' ? 'index.html' : path.normalize(u.pathname).replace(/^(\.\.[/\\])+/, ''));
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Baby Buddy Rewind on :${PORT} -> ${BASE || '(BABY_BUDDY_URL not set)'}`));
