const SESSION_COOKIE = 'industrial_admin';
const SESSION_SECONDS = 8 * 60 * 60;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const STATIC_CATEGORY_NAMES = [
  'Hydraulic Training Equipment',
  'Pneumatic Training Equipment',
  'Electrical Machines & Motor-Generator Systems',
  'Electrical Control Panels',
  'Engineering Laboratory Equipment',
  'ITI Electrician Tools',
  'ITI Solar Technician Tools',
  'ITI Diesel Mechanic Tools',
  'Refrigeration & Air-Conditioning Mechanic Tools',
  'ITI Welder Tools',
  'ITI Sewing Technology Tools',
  'ITI Fitter Tools',
  'ITI Draughtsman Civil Tools',
  'ITI Electronic Mechanic',
  'ITI Mechanic Motor Vehicle',
  'ITI Plumber Tools',
  'ITI Drone Technician',
  'Mechanic Electric Vehicle',
];
const CATEGORIES = new Set([
  'hydraulic',
  'pneumatic',
  'electrical-machines',
  'control-panels',
  'engineering-lab',
  'iti-electrician-tools',
  'iti-solar-technician',
  'iti-diesel-mechanic-tools',
  'refrigeration-air-conditioning-mechanic',
  'iti-welder-tools',
  'iti-sewing-technology',
  'iti-fitter-tools',
  'iti-draughtsman-civil-tools',
  'iti-electronic-mechanic',
  'iti-mechanic-motor-vehicle',
  'iti-plumber-tools',
  'iti-drone-technician',
  'mechanic-electric-vehicle',
]);

export async function handleProductApi(request, env) {
  const { pathname } = new URL(request.url);
  const method = request.method.toUpperCase();

  if (pathname === '/api/products' && method === 'GET') {
    if (!env.PRODUCTS_DB) return json({ message: 'Product storage is not configured.' }, 503);
    const { results } = await env.PRODUCTS_DB.prepare(
      'SELECT id, category, name, overview, image_key FROM products ORDER BY created_at DESC'
    ).all();
    return json({
      products: results.map((product) => ({
        id: product.id,
        category: product.category,
        name: product.name,
        overview: product.overview,
        image: `/api/product-images/${product.image_key}`,
        alt: product.name,
      })),
    }, 200, { 'Cache-Control': 'no-store' });
  }

  if (pathname === '/api/categories' && method === 'GET') {
    if (!env.PRODUCTS_DB) return json({ message: 'Product storage is not configured.' }, 503);
    const { results } = await env.PRODUCTS_DB.prepare(
      'SELECT id, name FROM categories ORDER BY created_at DESC'
    ).all();
    return json({
      categories: results.map((category) => ({
        id: category.id,
        name: category.name,
        description: '',
      })),
    }, 200, { 'Cache-Control': 'no-store' });
  }

  if (pathname.startsWith('/api/product-images/') && method === 'GET') {
    return serveProductImage(pathname, env);
  }

  if (pathname === '/api/admin/session' && method === 'GET') {
    if (!hasAdminConfiguration(env)) return json({ message: 'Admin access is not configured.' }, 503);
    return await hasAdminSession(request, env)
      ? json({ authenticated: true }, 200, { 'Cache-Control': 'no-store' })
      : json({ authenticated: false }, 401, { 'Cache-Control': 'no-store' });
  }

  if (pathname === '/api/admin/login' && method === 'POST') {
    return login(request, env);
  }

  if (pathname === '/api/admin/categories' && method === 'POST') {
    if (!hasAdminConfiguration(env) || !env.PRODUCTS_DB) {
      return json({ message: 'Product management is not configured.' }, 503);
    }
    if (!isSameOrigin(request)) return json({ message: 'Request origin is not allowed.' }, 403);
    if (!await hasAdminSession(request, env)) return json({ message: 'Please sign in as an administrator.' }, 401);
    return addCategory(request, env);
  }

  if (pathname === '/api/admin/logout' && method === 'POST') {
    if (!isSameOrigin(request)) return json({ message: 'Request origin is not allowed.' }, 403);
    return json({ ok: true }, 200, {
      'Cache-Control': 'no-store',
      'Set-Cookie': clearSessionCookie(request),
    });
  }

  if (pathname === '/api/admin/products' && method === 'POST') {
    if (!hasAdminConfiguration(env) || !env.PRODUCTS_DB || !env.PRODUCT_IMAGES) {
      return json({ message: 'Product management is not configured.' }, 503);
    }
    if (!isSameOrigin(request)) return json({ message: 'Request origin is not allowed.' }, 403);
    if (!await hasAdminSession(request, env)) return json({ message: 'Please sign in as an administrator.' }, 401);
    return addProduct(request, env);
  }

  return json({ message: 'Not found.' }, 404);
}

async function login(request, env) {
  if (!hasAdminConfiguration(env)) return json({ message: 'Admin access is not configured.' }, 503);
  if (!isSameOrigin(request)) return json({ message: 'Request origin is not allowed.' }, 403);
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return json({ message: 'Expected a JSON request.' }, 415);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ message: 'Invalid request body.' }, 400);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      typeof data.password !== 'string' || data.password.length > 256) {
    return json({ message: 'Invalid request body.' }, 400);
  }
  if (!await passwordsMatch(data.password, env.ADMIN_PASSWORD)) {
    return json({ message: 'The password is incorrect.' }, 401);
  }

  const token = await createSessionToken(env.ADMIN_SESSION_SECRET);
  return json({ ok: true }, 200, {
    'Cache-Control': 'no-store',
    'Set-Cookie': sessionCookie(request, token),
  });
}

async function addProduct(request, env) {
  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (contentLength > MAX_IMAGE_BYTES + 128 * 1024) {
    return json({ message: 'The image must be 5 MB or smaller.' }, 413);
  }
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('multipart/form-data')) {
    return json({ message: 'Expected a product form with an image.' }, 415);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ message: 'Could not read the product form.' }, 400);
  }

  const name = form.get('name');
  const overview = form.get('overview');
  const category = form.get('category');
  const image = form.get('image');
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 120) {
    return json({ message: 'Enter a product name up to 120 characters.' }, 400);
  }
  if (typeof overview !== 'string' || !overview.trim() || overview.trim().length > 2000) {
    return json({ message: 'Enter a description up to 2,000 characters.' }, 400);
  }
  if (typeof category !== 'string' || !await isValidCategory(category, env)) {
    return json({ message: 'Choose a valid product category.' }, 400);
  }
  if (!(image instanceof File) || image.size === 0 || image.size > MAX_IMAGE_BYTES) {
    return json({ message: 'Choose an image no larger than 5 MB.' }, 400);
  }

  const imageInfo = await validateImage(image);
  if (!imageInfo) {
    return json({ message: 'Use a valid JPEG, PNG, or WebP image.' }, 415);
  }

  const id = crypto.randomUUID();
  const imageKey = `${id}.${imageInfo.extension}`;
  const imageBytes = await image.arrayBuffer();
  await env.PRODUCT_IMAGES.put(imageKey, imageBytes, {
    httpMetadata: { contentType: imageInfo.contentType, cacheControl: 'public, max-age=31536000, immutable' },
  });

  try {
    await env.PRODUCTS_DB.prepare(
      'INSERT INTO products (id, category, name, overview, image_key, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(id, category, name.trim(), overview.trim(), imageKey, new Date().toISOString()).run();
  } catch (error) {
    try {
      await env.PRODUCT_IMAGES.delete(imageKey);
    } catch (cleanupError) {
      console.error('Failed to clean up product image after database insert failed.', cleanupError);
    }
    console.error('Could not save product record.', error);
    return json({ message: 'Could not save this product. Please try again.' }, 500);
  }

  return json({
    product: {
      id,
      category,
      name: name.trim(),
      overview: overview.trim(),
      image: `/api/product-images/${imageKey}`,
      alt: name.trim(),
    },
  }, 201, { 'Cache-Control': 'no-store' });
}

async function addCategory(request, env) {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return json({ message: 'Expected a JSON request.' }, 415);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ message: 'Invalid request body.' }, 400);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 80) {
    return json({ message: 'Enter a category name between 2 and 80 characters.' }, 400);
  }

  const name = data.name.trim();
  if (STATIC_CATEGORY_NAMES.some((staticName) => staticName.toLowerCase() === name.toLowerCase())) {
    return json({ message: 'That category already exists. Select it from the category list.' }, 409);
  }

  const id = `custom-${slugify(name)}-${crypto.randomUUID().slice(0, 8)}`;
  try {
    await env.PRODUCTS_DB.prepare(
      'INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)'
    ).bind(id, name, new Date().toISOString()).run();
  } catch (error) {
    if (/UNIQUE constraint failed: categories\.name/i.test(String(error?.message || ''))) {
      return json({ message: 'A category with that name already exists.' }, 409);
    }
    console.error('Could not save product category.', error);
    return json({ message: 'Could not save this category. Please try again.' }, 500);
  }

  return json({ category: { id, name, description: '' } }, 201, { 'Cache-Control': 'no-store' });
}

async function isValidCategory(category, env) {
  if (CATEGORIES.has(category)) return true;
  const existing = await env.PRODUCTS_DB.prepare(
    'SELECT id FROM categories WHERE id = ?'
  ).bind(category).first();
  return Boolean(existing);
}

function slugify(value) {
  const slug = value.normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return slug || 'category';
}

async function serveProductImage(pathname, env) {
  if (!env.PRODUCT_IMAGES) return json({ message: 'Product image storage is not configured.' }, 503);
  const key = pathname.slice('/api/product-images/'.length);
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(key)) return json({ message: 'Not found.' }, 404);
  const object = await env.PRODUCT_IMAGES.get(key);
  if (!object) return json({ message: 'Not found.' }, 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  return new Response(object.body, { headers });
}

async function validateImage(file) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: 'image/jpeg', extension: 'jpg' };
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return { contentType: 'image/png', extension: 'png' };
  }
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') {
    return { contentType: 'image/webp', extension: 'webp' };
  }
  return null;
}

function ascii(bytes, start, end) {
  return String.fromCharCode(...bytes.slice(start, end));
}

function hasAdminConfiguration(env) {
  return typeof env.ADMIN_PASSWORD === 'string' && env.ADMIN_PASSWORD.length >= 12 &&
    typeof env.ADMIN_SESSION_SECRET === 'string' && env.ADMIN_SESSION_SECRET.length >= 32;
}

function isSameOrigin(request) {
  return request.headers.get('Origin') === new URL(request.url).origin;
}

async function passwordsMatch(provided, expected) {
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const left = new Uint8Array(providedHash);
  const right = new Uint8Array(expectedHash);
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left[i] ^ right[i];
  return difference === 0;
}

async function createSessionToken(secret) {
  const payload = encodeBase64Url(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS }));
  const key = await importSigningKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return `${payload}.${encodeBase64Url(signature)}`;
}

async function hasAdminSession(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return false;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return false;

  try {
    const key = await importSigningKey(env.ADMIN_SESSION_SECRET);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      decodeBase64Url(signature),
      new TextEncoder().encode(payload)
    );
    if (!valid) return false;
    const claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(payload)));
    return Number.isInteger(claims.exp) && claims.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function importSigningKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function getCookie(request, name) {
  const prefix = `${name}=`;
  const item = (request.headers.get('Cookie') || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return item ? item.slice(prefix.length) : '';
}

function sessionCookie(request, value) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}${secure}`;
}

function clearSessionCookie(request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}

function encodeBase64Url(value) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : new Uint8Array(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', ...extraHeaders },
  });
}
