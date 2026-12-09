// Baby Buddy Rewind: tiny read-only proxy + static host. No dependencies (Node 18+).
// Connection settings are set in the UI and stored for the whole instance in DATA_DIR/config.json.
// BABY_BUDDY_URL / BABY_BUDDY_API_KEY env vars are optional defaults used until settings are saved.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || '/data';
const FILE = path.join(DATA_DIR, 'config.json');
const ALLOWED = /^(children|feedings|sleep|changes|tummy-times|weight|height|head-circumference)\/$/;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

const clean = u => String(u || '').trim().replace(/\/+$/, '');
const defaults = () => ({
  url: clean(process.env.BABY_BUDDY_URL), key: process.env.BABY_BUDDY_API_KEY || '',
  weightUnit: process.env.WEIGHT_UNIT || 'kg', heightUnit: process.env.HEIGHT_UNIT || 'cm', amountUnit: process.env.AMOUNT_UNIT || 'ml',
});
function load() {
  try { return { ...defaults(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch { return defaults(); }
}
function save(c) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(c, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, FILE);
}
let cfg = load();
// Never includes the API key
const pub = () => ({ configured: !!(cfg.url && cfg.key), url: cfg.url, hasKey: !!cfg.key,
  weightUnit: cfg.weightUnit, heightUnit: cfg.heightUnit, amountUnit: cfg.amountUnit });

const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
const readBody = req => new Promise((ok, no) => {
  let b = '';
  req.on('data', c => { b += c; if (b.length > 1e4) { no(new Error('Request too large')); req.destroy(); } });
  req.on('end', () => ok(b)); req.on('error', no);
});

async function testConnection(url, key) {
  let r;
  try {
    r = await fetch(`${url}/api/children/?limit=1`, { headers: { Authorization: `Token ${key}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  } catch (e) { throw new Error(`Cannot reach Baby Buddy at ${url}: ${e.cause?.code || e.message}`); }
  if (r.status === 401 || r.status === 403) throw new Error('Baby Buddy rejected the API key.');
  if (!r.ok) throw new Error(`Baby Buddy returned ${r.status}. Check the URL.`);
  try { await r.json(); } catch { throw new Error('That URL did not return Baby Buddy API data. Check the address.'); }
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/config' && req.method === 'GET') return json(res, 200, pub());
  if (u.pathname === '/config' && req.method === 'POST') {
    try {
      const b = JSON.parse((await readBody(req)) || '{}');
      const url = clean(b.url);
      if (!/^https?:\/\/\S+$/i.test(url)) return json(res, 400, { error: 'Enter a full URL starting with http:// or https://' });
      const key = String(b.apiKey || '').trim() || cfg.key;
      if (!key) return json(res, 400, { error: 'Enter your API key.' });
      await testConnection(url, key);
      const unit = (v, d) => String(v || '').trim().slice(0, 12) || d;
      const next = { url, key, weightUnit: unit(b.weightUnit, 'kg'), heightUnit: unit(b.heightUnit, 'cm'), amountUnit: unit(b.amountUnit, 'ml') };
      try { save(next); } catch (e) { return json(res, 500, { error: `Connected, but could not save settings to ${DATA_DIR}: ${e.message}` }); }
      cfg = next;
      return json(res, 200, pub());
    } catch (e) { return json(res, 400, { error: e.message }); }
  }
  if (u.pathname.startsWith('/bb/')) {
    const ep = u.pathname.slice(4);
    if (req.method !== 'GET' || !ALLOWED.test(ep)) return json(res, 403, { error: 'Endpoint not allowed' });
    if (!cfg.url || !cfg.key) return json(res, 400, { error: 'Baby Buddy is not configured yet.' });
    try {
      const r = await fetch(`${cfg.url}/api/${ep}${u.search}`, { headers: { Authorization: `Token ${cfg.key}`, Accept: 'application/json' } });
      res.writeHead(r.status, { 'Content-Type': 'application/json' });
      return res.end(await r.text());
    } catch (e) {
      return json(res, 502, { error: `Cannot reach Baby Buddy at ${cfg.url}: ${e.message}` });
    }
  }
  const file = path.join(__dirname, 'public', u.pathname === '/' ? 'index.html' : path.normalize(u.pathname).replace(/^(\.\.[/\\])+/, ''));
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Baby Buddy Rewind on :${PORT}, settings in ${FILE}`));
