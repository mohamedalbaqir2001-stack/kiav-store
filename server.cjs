'use strict';

const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname);
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

const BLOCKED_TOP_LEVEL = new Set([
  'server.cjs',
  'package.json',
  'package-lock.json',
  'supabase-security-rls.sql',
  'build-zip.ps1',
  'readme-ar.md',
  'tests',
  'tools',
  'docs',
  'preview-art',
]);

const NO_CACHE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json']);
const ASSET_CACHE_EXTS = new Set(['.webp', '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.woff2', '.woff', '.ttf']);

function isBlockedPath(pathname) {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return false;
  if (segments.some((seg) => seg.startsWith('.'))) return true;
  if (BLOCKED_TOP_LEVEL.has(segments[0].toLowerCase())) return true;
  return false;
}

function normalizeReviewItem(item) {
  if (!item || typeof item !== 'object') return null;
  const id = String(item.id || '').trim().slice(0, 80);
  const name = String(item.name || '').trim().slice(0, 60);
  const city = String(item.city || '').trim().slice(0, 60);
  const text = String(item.text || '').trim().slice(0, 600);
  const rating = Math.max(1, Math.min(5, Math.round(Number(item.rating) || 5)));
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(item.date || '')) ? String(item.date) : '';
  const productId = String(item.productId || '').trim().slice(0, 80);
  const published = item.published === true;
  const verified = item.verified === true;
  if (!id || !name || !text) return null;
  return { id, name, city, text, rating, date, productId, published, verified };
}

function readJsonBody(req, maxBytes, cb) {
  let body = '';
  let aborted = false;
  req.on('data', chunk => {
    if (aborted) return;
    body += chunk;
    if (body.length > maxBytes) {
      aborted = true;
      cb(new Error('payload_too_large'));
      req.destroy();
    }
  });
  req.on('end', () => {
    if (aborted) return;
    try {
      cb(null, JSON.parse(body));
    } catch {
      cb(new Error('invalid_json'));
    }
  });
  req.on('error', () => {
    if (!aborted) {
      aborted = true;
      cb(new Error('read_error'));
    }
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || '/', 'http://localhost');
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (decodedPath === '/api/visit') {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET, POST' });
      res.end('Method Not Allowed');
      return;
    }
    const visitsFile = '/tmp/kiav-visits.json';
    let stats = { total: 0, mobile: 0, desktop: 0, tablet: 0, guest: 0, google: 0 };
    try { stats = Object.assign(stats, JSON.parse(fs.readFileSync(visitsFile, 'utf8'))); } catch {}
    if (req.method === 'POST') {
      const dev = parsedUrl.searchParams.get('device');
      const auth = parsedUrl.searchParams.get('auth');
      stats.total = (Number(stats.total) || 0) + 1;
      if (dev === 'mobile' || dev === 'desktop' || dev === 'tablet') {
        stats[dev] = (Number(stats[dev]) || 0) + 1;
      }
      if (auth === 'google' || auth === 'guest') {
        stats[auth] = (Number(stats[auth]) || 0) + 1;
      }
      try { fs.writeFileSync(visitsFile, JSON.stringify(stats)); } catch {}
    }
    sendJson(res, 200, stats);
    return;
  }

  if (decodedPath === '/api/catalog') {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET, POST' });
      res.end('Method Not Allowed');
      return;
    }
    const catalogFile = '/tmp/kiav-catalog.json';
    if (req.method === 'GET') {
      try {
        const raw = fs.readFileSync(catalogFile, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(raw);
      } catch {
        sendJson(res, 404, { error: 'not_found' });
      }
      return;
    }
    verifyAdminToken(req, ok => {
      if (!ok) {
        sendJson(res, 401, { error: 'unauthorized' });
        return;
      }
      readJsonBody(req, 2 * 1024 * 1024, (err, parsed) => {
        if (err) {
          sendJson(res, err.message === 'payload_too_large' ? 413 : 400, { error: err.message });
          return;
        }
        if (!parsed || typeof parsed !== 'object') {
          sendJson(res, 400, { error: 'invalid_catalog' });
          return;
        }
        try {
          const tmpFile = catalogFile + '.tmp';
          fs.writeFileSync(tmpFile, JSON.stringify(parsed));
          fs.renameSync(tmpFile, catalogFile);
          sendJson(res, 200, { ok: true });
        } catch {
          sendJson(res, 500, { error: 'write_failed' });
        }
      });
    });
    return;
  }

  if (decodedPath === '/api/reviews') {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET, POST' });
      res.end('Method Not Allowed');
      return;
    }
    const reviewsFile = '/tmp/kiav-reviews.json';
    if (req.method === 'GET') {
      const onlyPublished = parsedUrl.searchParams.get('published') === '1';
      const serveReviews = (allowAll) => {
        try {
          const raw = fs.readFileSync(reviewsFile, 'utf8');
          const list = JSON.parse(raw);
          if (!Array.isArray(list)) throw new Error('bad_data');
          const normalized = list.map(normalizeReviewItem).filter(Boolean);
          sendJson(res, 200, (onlyPublished || !allowAll) ? normalized.filter(r => r.published) : normalized);
        } catch {
          sendJson(res, 404, { error: 'not_found' });
        }
      };
      if (onlyPublished) {
        serveReviews(false);
      } else {
        verifyAdminToken(req, ok => serveReviews(ok));
      }
      return;
    }
    readJsonBody(req, 256 * 1024, (err, parsed) => {
      if (err) {
        sendJson(res, err.message === 'payload_too_large' ? 413 : 400, { error: err.message });
        return;
      }
      if (!Array.isArray(parsed)) {
        sendJson(res, 400, { error: 'invalid_reviews' });
        return;
      }
      const normalized = parsed.slice(0, 500).map(normalizeReviewItem).filter(Boolean);
      try {
        const tmpFile = reviewsFile + '.tmp';
        fs.writeFileSync(tmpFile, JSON.stringify(normalized));
        fs.renameSync(tmpFile, reviewsFile);
        sendJson(res, 200, { ok: true, items: normalized });
      } catch {
        sendJson(res, 500, { error: 'write_failed' });
      }
    });
    return;
  }

  if (decodedPath === '/api/reviews/submit') {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'POST' });
      res.end('Method Not Allowed');
      return;
    }
    const reviewsFile = '/tmp/kiav-reviews.json';
    readJsonBody(req, 16 * 1024, (err, parsed) => {
      if (err) {
        sendJson(res, err.message === 'payload_too_large' ? 413 : 400, { error: err.message });
        return;
      }
      const item = normalizeReviewItem({
        id: 'review-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        name: parsed && parsed.name,
        city: parsed && parsed.city,
        text: parsed && parsed.text,
        rating: parsed && parsed.rating,
        date: new Date().toISOString().slice(0, 10),
        productId: parsed && parsed.productId,
        published: false,
        verified: false,
      });
      if (!item) {
        sendJson(res, 400, { error: 'invalid_review' });
        return;
      }
      let current = [];
      try {
        const existing = JSON.parse(fs.readFileSync(reviewsFile, 'utf8'));
        if (Array.isArray(existing)) current = existing.map(normalizeReviewItem).filter(Boolean);
      } catch {
        // Seed from js/reviews-published.js on first customer submission so existing reviews aren't lost
        try {
          const seedSrc = fs.readFileSync(path.join(ROOT, 'js', 'reviews-published.js'), 'utf8');
          const match = seedSrc.match(/window\.KIAV_PUBLISHED_REVIEWS\s*=\s*(\[[\s\S]*?\]);/);
          if (match) {
            const parsedSeed = Function('"use strict"; return (' + match[1] + ');')();
            if (Array.isArray(parsedSeed)) {
              current = parsedSeed.map(r => normalizeReviewItem(Object.assign({}, r, { published: true }))).filter(Boolean);
            }
          }
        } catch {}
      }
      const next = [item, ...current].slice(0, 500);
      try {
        const tmpFile = reviewsFile + '.tmp';
        fs.writeFileSync(tmpFile, JSON.stringify(next));
        fs.renameSync(tmpFile, reviewsFile);
        sendJson(res, 200, { ok: true, id: item.id });
      } catch {
        sendJson(res, 500, { error: 'write_failed' });
      }
    });
    return;
  }



  const verifyAdminToken = (request, cb) => {
    const auth = String(request.headers.authorization || '');
    const m = auth.match(/^Bearer\s+(.+)$/i);
    if (!m) return cb(false);
    const idToken = m[1].trim();
    if (!idToken || idToken.length > 4096) return cb(false);
    const payload = JSON.stringify({ idToken });
    const apiKey = process.env.FIREBASE_API_KEY || 'AIzaSyCZvqGvHDGJeOv3kmEKeOx16tClIPBp10Y';
    const r = https.request({
      hostname: 'identitytoolkit.googleapis.com',
      path: `/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
    }, resp => {
      let d = '';
      resp.on('data', c => { d += c; });
      resp.on('end', () => {
        try {
          if (resp.statusCode !== 200) return cb(false);
          const u = JSON.parse(d)?.users?.[0];
          cb(Boolean(u && u.emailVerified && String(u.email || '').toLowerCase() === 'mohamedalbaqir2001@gmail.com'));
        } catch { cb(false); }
      });
    });
    r.on('error', () => cb(false));
    r.write(payload);
    r.end();
  };

  if (decodedPath === '/api/admin/2fa') {
    verifyAdminToken(req, ok => {
      if (!ok) {
        sendJson(res, 401, { error: 'unauthorized' });
        return;
      }
      const twoFaFile = '/tmp/kiav-2fa.json';
      const base32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
      const base32ToBuf = (b32) => {
        let bits = '';
        for (const ch of String(b32).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
          bits += base32Chars.indexOf(ch).toString(2).padStart(5, '0');
        }
        const bytes = [];
        for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
        return Buffer.from(bytes);
      };
      const verifyTotp = (secret, code) => {
        const clean = String(code || '').replace(/\D/g, '');
        if (clean.length !== 6) return false;
        const key = base32ToBuf(secret);
        const step = Math.floor(Date.now() / 30000);
        for (let offset = -4; offset <= 4; offset++) {
          const buf = Buffer.alloc(8);
          buf.writeBigUInt64BE(BigInt(step + offset));
          const hmac = crypto.createHmac('sha1', key).update(buf).digest();
          const pos = hmac[hmac.length - 1] & 0x0f;
          const bin = ((hmac[pos] & 0x7f) << 24) | (hmac[pos + 1] << 16) | (hmac[pos + 2] << 8) | hmac[pos + 3];
          if (String(bin % 1000000).padStart(6, '0') === clean) return true;
        }
        return false;
      };
      let state = { enabled: false, secret: process.env.KIAV_2FA_SECRET || 'QSA6CWVGRYKEXDXT' };
      try { state = Object.assign(state, JSON.parse(fs.readFileSync(twoFaFile, 'utf8'))); } catch {}
      if (req.method === 'GET') {
        const otpauth = `otpauth://totp/Kiav%20Store:Admin?secret=${state.secret}&issuer=Kiav%20Store`;
        sendJson(res, 200, { enabled: state.enabled, secret: state.secret, otpauth });
        return;
      }
      if (req.method === 'POST') {
        readJsonBody(req, 4096, (err, parsed) => {
          if (err) { sendJson(res, 400, { error: err.message }); return; }
          if (parsed && parsed.action === 'disable') {
            state.enabled = false;
            try { fs.writeFileSync(twoFaFile, JSON.stringify(state)); } catch {}
            sendJson(res, 200, { ok: true, enabled: false });
            return;
          }
          if (!verifyTotp(state.secret, parsed && parsed.code)) {
            sendJson(res, 400, { error: 'invalid_code' });
            return;
          }
          state.enabled = true;
          try { fs.writeFileSync(twoFaFile, JSON.stringify(state)); } catch {}
          sendJson(res, 200, { ok: true, enabled: true });
        });
        return;
      }
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET, POST' });
      res.end('Method Not Allowed');
    });
    return;
  }

  const aiLeadsFile = '/tmp/kiav-ai-leads.json';
  const readAiLeads = () => {
    try { return JSON.parse(fs.readFileSync(aiLeadsFile, 'utf8')); } catch { return []; }
  };

  if (reqPath === '/api/ai-chat') {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'POST' });
      res.end('Method Not Allowed');
      return;
    }
    readJsonBody(req, 8192, (err, parsed) => {
      if (err) {
        sendJson(res, 400, { ok: false, error: 'invalid_json' });
        return;
      }
      const msg = String(parsed.message || '').trim().slice(0, 600);
      const lang = ['ar', 'ku', 'en'].includes(parsed.lang) ? parsed.lang : 'ar';
      const visitorId = String(parsed.visitorId || 'guest').slice(0, 64);
      if (!msg) {
        sendJson(res, 400, { ok: false, error: 'empty_message' });
        return;
      }
      const q = msg.toLowerCase();
      let reply = '';
      if (/(توصيل|شحن|محافظ|بغداد|بصرة|اربيل|delivery|shipping|گەیاندن)/.test(q)) {
        reply = lang === 'en'
          ? 'We deliver to all Iraqi governorates! Baghdad delivery is 5,000 IQD and other governorates are 6,000 IQD within 24–72 hours.'
          : lang === 'ku'
          ? 'گەیاندنمان هەیە بۆ هەموو پارێزگاکانی عێراق! لە ماوەی ٢٤ بۆ ٧٢ کاتژمێردا دەگاتە دەستت.'
          : 'يتوفر لدينا توصيل لجميع محافظات العراق! خلال 24 إلى 72 ساعة لباب البيت.';
      } else if (/(سعر|اسعار|بكم|بشقد|price|cost|نرخ)/.test(q)) {
        reply = lang === 'en'
          ? 'All prices are displayed in Iraqi Dinars (IQD) directly on each product card. You can also filter by category!'
          : lang === 'ku'
          ? 'هەموو نرخەکان بە دیناری عێراقی (د.ع) لەسەر هەر بەرهەمێک نووسراون.'
          : 'جميع الأسعار معروضة بالدينار العراقي (د.ع) مباشرة تحت كل منتج، ويمكنك تصفح الأقسام بسهولة.';
      } else if (/(طلب|اطلب|شراء|order|buy|داوا)/.test(q)) {
        reply = lang === 'en'
          ? 'To order: add your favorite items to the cart, open Checkout, choose your governorate and address, and confirm!'
          : lang === 'ku'
          ? 'بۆ داواکردن: بەرهەمەکە بخەرە ناو سەبەتە، پاشان بچۆ بۆ تەواوکردنی داواکاری و ناونیشانەکەت بنووسە.'
          : 'للطلب بسهولة: أضف المنتجات للسلة، ثم افتح السلة واختر محافظتك وعنوانك وأكّد الطلب فوراً!';
      } else if (/(واتساب|تواصل|رقم|whatsapp|contact|پەیوەندی)/.test(q)) {
        reply = lang === 'en'
          ? 'You can reach our team anytime via the WhatsApp button at the bottom of the store.'
          : lang === 'ku'
          ? 'دەتوانیت لە ڕێگەی دوگمەی واتسئەپەوە لە خوارەوەی فرۆشگا پەیوەندیمان پێوە بکەیت.'
          : 'يمكنك التواصل معنا مباشرة عبر زر الواتساب أسفل المتجر، فريقنا جاهز لخدمتك!';
      } else if (/(هلا|مرحبا|السلام|اهلا|hello|hi|سڵاو)/.test(q)) {
        reply = lang === 'en'
          ? 'Welcome to Kiav Store! How can I help you today? Ask about products, prices, or delivery.'
          : lang === 'ku'
          ? 'بەخێربێیت بۆ Kiav Store! چۆن دەتوانم یارمەتیت بدەم؟'
          : 'أهلاً بك في Kiav Store! كيف أقدر أساعدك اليوم؟ اسألني عن المنتجات، الأسعار، أو التوصيل.';
      } else {
        reply = lang === 'en'
          ? 'Thanks for your message! You can browse all categories in the store or ask me about delivery, prices, or how to order.'
          : lang === 'ku'
          ? 'سوپاس بۆ پەیامەکەت! دەتوانیت بەشەکان بگەڕێیت یان پرسیار دەربارەی نرخ و گەیاندن بکەیت.'
          : 'شكراً لتواصلك مع Kiav Store! يمكنك تصفح الأقسام أو سؤالي عن التوصيل، الأسعار، وطريقة الطلب.';
      }
      const leads = readAiLeads();
      leads.unshift({ id: Date.now(), time: new Date().toISOString(), lang, visitorId, message: msg, reply });
      try { fs.writeFileSync(aiLeadsFile, JSON.stringify(leads.slice(0, 100), null, 2)); } catch {}
      sendJson(res, 200, { ok: true, reply });
    });
    return;
  }

  if (reqPath === '/api/admin/ai-leads') {
    verifyAdminToken(req, (ok) => {
      if (!ok) {
        sendJson(res, 401, { ok: false, error: 'unauthorized' });
        return;
      }
      sendJson(res, 200, { ok: true, leads: readAiLeads() });
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET, HEAD' });
    res.end('Method Not Allowed');
    return;
  }

  if (decodedPath === '/') {
    decodedPath = '/index.html';
  } else if (decodedPath === '/admin' || decodedPath === '/admin/') {
    decodedPath = '/admin/admin.html';
  }

  if (decodedPath.includes('\0') || isBlockedPath(decodedPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const filePath = path.resolve(ROOT, '.' + path.posix.normalize('/' + decodedPath));
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isCompressible = ['.html', '.css', '.js', '.mjs', '.json', '.svg', '.txt', '.xml'].includes(ext);
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    const encoding = isCompressible
      ? (acceptEnc.includes('br') ? 'br' : (acceptEnc.includes('gzip') ? 'gzip' : ''))
      : '';

    const headers = {
      'Content-Type': contentType,
      'Vary': 'Accept-Encoding',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    };

    if (NO_CACHE_EXTS.has(ext)) {
      headers['Cache-Control'] = 'no-cache';
    } else if (ASSET_CACHE_EXTS.has(ext)) {
      headers['Cache-Control'] = 'public, max-age=604800, immutable';
    }

    if (encoding) {
      headers['Content-Encoding'] = encoding;
    } else {
      headers['Content-Length'] = stats.size;
    }

    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end();
    });

    if (encoding === 'br') {
      stream.pipe(zlib.createBrotliCompress()).pipe(res);
    } else if (encoding === 'gzip') {
      stream.pipe(zlib.createGzip()).pipe(res);
    } else {
      stream.pipe(res);
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Kiav Shop server listening on http://localhost:${PORT}`);
});
