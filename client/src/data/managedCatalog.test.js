import test from 'node:test';
import assert from 'node:assert/strict';
import { parseManagedCatalog, serializeManagedCatalog } from './managedCatalog.js';

test('parses valid static category and product data', () => {
  const result = parseManagedCatalog({
    categories: [{ id: 'custom-hydraulics-123', name: 'Hydraulics' }],
    products: [{
      id: 'product-123',
      category: 'custom-hydraulics-123',
      name: 'Trainer',
      overview: 'A practical training unit.',
      image: 'data:image/webp;base64,AA==',
    }],
  });

  assert.equal(result.categories[0].description, '');
  assert.equal(result.products[0].alt, 'Trainer');
});

test('rejects malformed static catalogue records', () => {
  assert.throws(() => parseManagedCatalog({ categories: [], products: null }), /categories and products lists/);
  assert.throws(() => parseManagedCatalog({ categories: [{}], products: [] }), /invalid category/);
  assert.throws(() => parseManagedCatalog({
    categories: [],
    products: [{ id: 'p', category: '', name: 'Trainer', overview: 'Description', image: 'image.webp' }],
  }), /invalid product/);
});

test('serializes an importable catalogue with embedded product images', () => {
  const json = serializeManagedCatalog(
    [{ id: 'custom-hydraulics-123', name: 'Hydraulics', description: '' }],
    [{
      id: 'product-123',
      category: 'custom-hydraulics-123',
      name: 'Trainer',
      overview: 'A practical training unit.',
      image: 'data:image/webp;base64,AA==',
      alt: 'Trainer photo',
    }],
  );

  const imported = parseManagedCatalog(JSON.parse(json));
  assert.equal(imported.categories[0].name, 'Hydraulics');
  assert.equal(imported.products[0].image, 'data:image/webp;base64,AA==');
});
