const VIDEO_KEYS = new Set([
  'company-walkthrough.mp4',
  'iti-lab-walkthrough.mp4',
]);

export async function serveVideo(request, env) {
  const key = new URL(request.url).pathname.slice('/videos/'.length);
  if (!VIDEO_KEYS.has(key)) return new Response('Not found.', { status: 404 });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed.', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  if (!env.SITE_VIDEOS) return new Response('Video storage is not configured.', { status: 503 });

  const metadata = await env.SITE_VIDEOS.head(`videos/${key}`);
  if (!metadata) return new Response('Not found.', { status: 404 });
  const range = parseRange(request.headers.get('Range'), metadata.size);
  if (range === false) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${metadata.size}`, 'Accept-Ranges': 'bytes' },
    });
  }

  const headers = new Headers({
    'Accept-Ranges': 'bytes',
    'Content-Type': 'video/mp4',
    'Cache-Control': 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  });
  let status = 200;
  if (range) {
    const length = range.end - range.start + 1;
    const object = await env.SITE_VIDEOS.get(`videos/${key}`, {
      range: { offset: range.start, length },
    });
    if (!object) return new Response('Not found.', { status: 404 });
    status = 206;
    headers.set('Content-Length', String(length));
    headers.set('Content-Range', `bytes ${range.start}-${range.end}/${metadata.size}`);
    return new Response(request.method === 'HEAD' ? null : object.body, { status, headers });
  }

  headers.set('Content-Length', String(metadata.size));
  if (request.method === 'HEAD') return new Response(null, { headers });
  const object = await env.SITE_VIDEOS.get(`videos/${key}`);
  if (!object) return new Response('Not found.', { status: 404 });
  return new Response(object.body, { headers });
}

function parseRange(value, size) {
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim());
  if (!match || size <= 0) return false;
  const startValue = match[1] ? Number(match[1]) : null;
  const endValue = match[2] ? Number(match[2]) : null;
  if (startValue === null && endValue === null) return false;

  const start = startValue === null ? Math.max(size - endValue, 0) : startValue;
  const end = startValue === null ? size - 1 : Math.min(endValue ?? size - 1, size - 1);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) return false;
  return { start, end };
}
