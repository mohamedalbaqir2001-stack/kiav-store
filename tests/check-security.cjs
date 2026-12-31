const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');

// 1. No secret keys in frontend config.js
const configSource = fs.readFileSync(path.join(root, 'js/config.js'), 'utf8');
assert.ok(!/secretKey\s*:/i.test(configSource), 'Frontend js/config.js must not contain secretKey fields');
assert.ok(!/service_role/i.test(configSource), 'Frontend js/config.js must not contain service_role key');

// 2. Admin pages must include admin-guard.js and must not inject raw customer fields via innerHTML
for (const page of ['admin/admin.html', 'admin/catalog.html', 'admin/reviews.html']) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  assert.ok(html.includes('admin-guard.js'), page + ' must load admin-guard.js');
}

const adminOrdersHtml = fs.readFileSync(path.join(root, 'admin/admin.html'), 'utf8');
assert.ok(!adminOrdersHtml.includes('body.innerHTML'), 'admin/admin.html must not use body.innerHTML for customer orders');

// 3. No external cdn.tailwindcss.com runtime dependency
for (const page of ['index.html', 'payment-success.html', 'admin/admin.html']) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  assert.ok(!html.includes('cdn.tailwindcss.com'), page + ' must use local css/tailwind.css instead of cdn.tailwindcss.com');
}

// 4. Storefront escapes dynamic strings and uses noopener,noreferrer on window.open
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.ok(!/window\.open\([^)]+'_blank'\s*\)/.test(indexHtml), 'window.open in index.html must include noopener,noreferrer');
assert.ok(!/onclick\s*=\s*"openAuthModal/.test(indexHtml), 'index.html should not use inline onclick for openAuthModal');

// 5. Checkout delivery summary matches getCartTotals().shipping
assert.ok(indexHtml.includes('delivery: totals.shipping'), 'KiavGetCheckoutSummary must read totals.shipping');

// 6. Supabase RLS SQL file exists
assert.ok(fs.existsSync(path.join(root, 'supabase-security-rls.sql')), 'Missing supabase-security-rls.sql');

console.log('Security, XSS, auth guard, and checkout checks passed.');
