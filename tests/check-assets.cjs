const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const files = ['index.html', 'js/store-catalog.js'];
const references = new Set();

for (const file of files) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  for (const match of source.matchAll(/assets\/(?:catalog\/(?:image-\d+|store-logo)|hero-slide-\d+-bg)\.(?:webp|svg)/g)) {
    references.add(match[0]);
  }
  assert.ok(!source.includes('data:image/jpeg;base64,'), 'Unexpected embedded JPEG in ' + file);
  assert.ok(!source.includes('data:image/png;base64,'), 'Unexpected embedded PNG in ' + file);
}

assert.ok(references.size >= 11, 'Expected at least 11 catalog/hero assets, found ' + references.size);

for (const reference of references) {
  const fullPath = path.join(root, reference);
  assert.ok(fs.existsSync(fullPath), 'Missing asset file: ' + reference);
  if (reference.endsWith('.webp')) {
    const buf = fs.readFileSync(fullPath);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', 'Invalid RIFF header in ' + reference);
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', 'Invalid WEBP header in ' + reference);
    assert.ok(buf.length < 150 * 1024, 'Oversized WebP asset (>150KB): ' + reference);
  } else {
    const svg = fs.readFileSync(fullPath, 'utf8');
    assert.ok(svg.includes('viewBox="0 0 '), 'Invalid SVG viewBox in ' + reference);
  }
}

assert.ok(fs.existsSync(path.join(root, 'favicon.ico')), 'Missing root favicon.ico');
assert.ok(fs.existsSync(path.join(root, 'assets/favicon.png')), 'Missing assets/favicon.png');

console.log('Verified ' + references.size + ' optimized WebP/SVG assets and favicons.');
