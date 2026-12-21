import assert from 'node:assert/strict';
import test from 'node:test';
import { handleProductApi } from './product-api.js';

const origin = 'https://industrial.test';
const env = () => {
  const rows = [];
  const categories = [];
  const images = new Map();
  return {
    rows,
    categories,
    PRODUCTS_DB: {
      prepare(sql) {
        return {
          all: async () => ({
            results: (sql.includes('FROM categories') ? categories : rows).map((row) => ({ ...row })),
          }),
          bind(...values) {
            return {
              first: async () => {
                if (sql.includes('FROM categories WHERE id')) {
                  return categories.find((category) => category.id === values[0]) || null;
                }
                return null;
              },
              run: async () => {
                if (sql.startsWith('INSERT INTO categories')) {
                  if (categories.some((category) => category.name.toLowerCase() === values[1].toLowerCase())) {
                    throw new Error('UNIQUE constraint failed: categories.name');
                  }
                  categories.push({ id: values[0], name: values[1], created_at: values[2] });
                } else {
                  rows.push({
                    id: values[0],
                    category: values[1],
                    name: values[2],
                    overview: values[3],
                    image_key: values[4],
                    created_at: values[5],
                  });
                }
              },
            };
          },
        };
      },
    },
    PRODUCT_IMAGES: {
      async put(key, body, options) {
        images.set(key, { body: new Uint8Array(body), contentType: options.httpMetadata.contentType });
      },
      async get(key) {
        const image = images.get(key);
        if (!image) return null;
        return {
          body: new Blob([image.body]).stream(),
          httpMetadata: { contentType: image.contentType },
          writeHttpMetadata(headers) { headers.set('Content-Type', image.contentType); },
        };
      },
      async delete(key) { images.delete(key); },
    },
    ADMIN_PASSWORD: 'a-unique-test-admin-password',
    ADMIN_SESSION_SECRET: 'test-secret-with-more-than-thirty-two-characters',
  };
};

async function login(workerEnv) {
  const response = await handleProductApi(new Request(`${origin}/api/admin/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: workerEnv.ADMIN_PASSWORD }),
  }), workerEnv);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Set-Cookie'), /HttpOnly/);
  return response.headers.get('Set-Cookie').split(';')[0];
}

test('requires a valid password and issues a signed administrator session', async () => {
  const workerEnv = env();
  const malformed = await handleProductApi(new Request(`${origin}/api/admin/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: 'null',
  }), workerEnv);
  assert.equal(malformed.status, 400);

  const invalid = await handleProductApi(new Request(`${origin}/api/admin/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'wrong-password' }),
  }), workerEnv);
  assert.equal(invalid.status, 401);

  const cookie = await login(workerEnv);
  const session = await handleProductApi(new Request(`${origin}/api/admin/session`, {
    headers: { Cookie: cookie },
  }), workerEnv);
  assert.equal(session.status, 200);
  assert.deepEqual(await session.json(), { authenticated: true });

  const crossOrigin = await handleProductApi(new Request(`${origin}/api/admin/login`, {
    method: 'POST',
    headers: { Origin: 'https://attacker.test', 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: workerEnv.ADMIN_PASSWORD }),
  }), workerEnv);
  assert.equal(crossOrigin.status, 403);
});

test('persists an uploaded product and serves it in the public catalogue', async () => {
  const workerEnv = env();
  const cookie = await login(workerEnv);
  const form = new FormData();
  form.set('name', 'Hydraulic test bench');
  form.set('overview', 'A hydraulic bench for practical training.');
  form.set('category', 'hydraulic');
  form.set('image', new File([
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
  ], 'bench.png', { type: 'image/png' }));

  const added = await handleProductApi(new Request(`${origin}/api/admin/products`, {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie },
    body: form,
  }), workerEnv);
  assert.equal(added.status, 201);
  const { product } = await added.json();
  assert.equal(product.name, 'Hydraulic test bench');
  assert.match(product.image, /^\/api\/product-images\/[0-9a-f-]{36}\.png$/);

  const catalogue = await handleProductApi(new Request(`${origin}/api/products`), workerEnv);
  assert.equal(catalogue.status, 200);
  assert.deepEqual((await catalogue.json()).products, [product]);

  const image = await handleProductApi(new Request(`${origin}${product.image}`), workerEnv);
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('Content-Type'), 'image/png');
  assert.equal(image.headers.get('X-Content-Type-Options'), 'nosniff');
});

test('rejects unauthenticated writes and files with non-image contents', async () => {
  const workerEnv = env();
  const form = new FormData();
  form.set('name', 'Not allowed');
  form.set('overview', 'This should not be stored.');
  form.set('category', 'hydraulic');
  form.set('image', new File(['not an image'], 'fake.png', { type: 'image/png' }));

  const unauthenticated = await handleProductApi(new Request(`${origin}/api/admin/products`, {
    method: 'POST',
    headers: { Origin: origin },
    body: form,
  }), workerEnv);
  assert.equal(unauthenticated.status, 401);
  assert.equal(workerEnv.rows.length, 0);

  const invalidForm = new FormData();
  invalidForm.set('name', 'Invalid image');
  invalidForm.set('overview', 'An invalid image should be rejected.');
  invalidForm.set('category', 'hydraulic');
  invalidForm.set('image', new File(['not an image'], 'fake.png', { type: 'image/png' }));
  const rejected = await handleProductApi(new Request(`${origin}/api/admin/products`, {
    method: 'POST',
    headers: { Origin: origin, Cookie: await login(workerEnv) },
    body: invalidForm,
  }), workerEnv);
  assert.equal(rejected.status, 415);
  assert.equal(workerEnv.rows.length, 0);
});

test('allows admins to create categories and add products to them', async () => {
  const workerEnv = env();
  const cookie = await login(workerEnv);
  const createCategory = (name, session = cookie) => handleProductApi(new Request(`${origin}/api/admin/categories`, {
    method: 'POST',
    headers: { Origin: origin, Cookie: session, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }), workerEnv);

  const unauthorized = await createCategory('New training trade', '');
  assert.equal(unauthorized.status, 401);

  const staticDuplicate = await createCategory('Hydraulic Training Equipment');
  assert.equal(staticDuplicate.status, 409);

  const created = await createCategory('Solar Pumping');
  assert.equal(created.status, 201);
  const { category } = await created.json();
  assert.match(category.id, /^custom-solar-pumping-[0-9a-f]{8}$/);

  const duplicate = await createCategory('solar pumping');
  assert.equal(duplicate.status, 409);

  const categoryList = await handleProductApi(new Request(`${origin}/api/categories`), workerEnv);
  assert.deepEqual((await categoryList.json()).categories, [category]);

  const form = new FormData();
  form.set('name', 'Solar pump trainer');
  form.set('overview', 'Training product filed under the new category.');
  form.set('category', category.id);
  form.set('image', new File([
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
  ], 'solar.png', { type: 'image/png' }));
  const product = await handleProductApi(new Request(`${origin}/api/admin/products`, {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie },
    body: form,
  }), workerEnv);
  assert.equal(product.status, 201);
  assert.equal((await product.json()).product.category, category.id);
});
