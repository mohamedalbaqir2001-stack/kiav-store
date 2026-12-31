const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
let count = 0;
for (const file of ['index.html', 'admin/admin.html', 'admin/catalog.html', 'payment-success.html']) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/i.test(match[1]) || !match[2].trim()) continue;
    new vm.Script(match[2], { filename: file });
    count++;
  }
}
for (const file of fs.readdirSync(path.join(root, 'js')).filter(name => name.endsWith('.js'))) {
  new vm.Script(fs.readFileSync(path.join(root, 'js', file), 'utf8'), { filename: file });
  count++;
}
console.log('JavaScript syntax checked in ' + count + ' scripts.');
