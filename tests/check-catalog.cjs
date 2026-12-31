const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const storage = new Map();
const context = vm.createContext({
  window: {},
  localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  }
});
for (const name of ['catalog-seed.js', 'catalog-data.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', name), 'utf8'), context, {filename: name});
}
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'store-catalog.js'), 'utf8'), context);
const catalog = context.window.KiavCatalog;
const seed = catalog.seed();
assert.ok(seed.products.length > 0 && seed.categories.length > 0);
catalog.normalize(seed);
const storefrontPrices = JSON.parse(vm.runInContext(
  'JSON.stringify(PRODUCTS.map(p => ({id: p.id, price: p.price, oldPrice: p.oldPrice})))', context));
for (const product of seed.products) {
  const storefront = storefrontPrices.find(p => p.id === product.id);
  assert.ok(storefront);
  assert.equal(storefront.price, product.price);
  assert.equal(storefront.oldPrice, product.oldPrice);
}
const draft = catalog.seed();
draft.products[0].stock = 3;
catalog.save(draft);
assert.equal(catalog.read().products[0].stock, 3);
draft.products[0].stock = -1;
assert.throws(() => catalog.save(draft));
assert.equal(catalog.read().products[0].stock, 3);
const invalid = catalog.seed();
invalid.products[0].category = 'missing-category';
assert.throws(() => catalog.normalize(invalid));
const legacy = catalog.seed();
delete legacy.currency;
legacy.products[0].price = 19.99;
const migrated = catalog.normalize(legacy);
assert.equal(migrated.currency, 'IQD');
assert.equal(migrated.products[0].price, 30185);
assert.equal(catalog.normalize(migrated).products[0].price, 30185);
const edited = catalog.seed();
edited.products[0].price = 32000;
catalog.save(edited);
assert.equal(catalog.read().products[0].price, 32000);
console.log('Catalog seed, local persistence and validation passed.');
