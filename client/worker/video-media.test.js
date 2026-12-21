import assert from 'node:assert/strict';
import test from 'node:test';
import { serveVideo } from './video-media.js';

const bytes = new Uint8Array([0, 1, 2, 3, 4, 5]);
const env = {
  SITE_VIDEOS: {
    async head() { return { size: bytes.length }; },
    async get(_key, options) {
      const selected = options?.range
        ? bytes.slice(options.range.offset, options.range.offset + options.range.length)
        : bytes;
      return { body: new Blob([selected]).stream() };
    },
  },
};

test('streams byte ranges for video seeking', async () => {
  const response = await serveVideo(new Request('https://industrial.test/videos/company-walkthrough.mp4', {
    headers: { Range: 'bytes=2-4' },
  }), env);
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Range'), 'bytes 2-4/6');
  assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), new Uint8Array([2, 3, 4]));
});

test('rejects invalid ranges and unknown video keys', async () => {
  const invalidRange = await serveVideo(new Request('https://industrial.test/videos/company-walkthrough.mp4', {
    headers: { Range: 'bytes=99-' },
  }), env);
  assert.equal(invalidRange.status, 416);
  assert.equal(invalidRange.headers.get('Content-Range'), 'bytes */6');

  const unknown = await serveVideo(new Request('https://industrial.test/videos/private.mp4'), env);
  assert.equal(unknown.status, 404);
});
