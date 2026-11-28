// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { chunkRange } from './chunk';
import worker from './worker';

describe('chunkRange', () => {
  it.each([
    ['0', [1, 80]],
    ['1', [81, 160]],
    ['3', [241, 320]],
  ])('Project %s gồm các dòng %j', (project, range) => {
    expect(chunkRange(project)).toEqual(range);
  });

  it.each([undefined, '', '-1', '4', '1.5', '01', 'abc', '1 or 1=1'])('từ chối %j', (project) => {
    expect(chunkRange(project)).toBeNull();
  });
});

describe('địa chỉ đọc theo Project', () => {
  const env = { HYPERDRIVE: { connectionString: 'khong-hop-le' }, PROBE_TOKEN: 'dung' };
  const context = { waitUntil: () => {}, passThroughOnException: () => {}, props: {} };
  const get = (path: string, token = 'dung') =>
    worker.request(path, { headers: { 'x-probe-token': token } }, env, context);
  const paths = ['/read-chunk', '/read-chunk-json'];

  it.each(paths)('%s sai token thì 401', async (path) => {
    expect((await get(`${path}?project=0`, 'sai')).status).toBe(401);
  });

  it.each(paths)('%s tham số sai thì 400, chưa nối DB', async (path) => {
    expect((await get(`${path}?project=9`)).status).toBe(400);
  });

  it('/read-json sai token thì 401', async () => {
    expect((await get('/read-json', 'sai')).status).toBe(401);
  });
});
