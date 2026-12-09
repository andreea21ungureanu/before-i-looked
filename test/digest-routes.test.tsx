import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

// Fixtures live in a temp dir: runs/ holds real nights and is read-only.
const runsDir = mkdtempSync(join(tmpdir(), 'digest-routes-'));
writeFileSync(join(runsDir, '2026-11-01.jsonl'), '');
writeFileSync(
  join(runsDir, '2026-11-02.jsonl'),
  [
    '{"at":"2026-11-02T01:00:00+01:00","job":"lane/sync","status":"ok","owner":"rook"}',
    'not json at all',
    '{"at":"2026-11-02T02:00:00+01:00","job":"lane/sync","status":"fail","owner":"rook","error":"boom"}',
    '',
  ].join('\n'),
);

const app = createApp({ adapter: 'shim', installed: '2026-10-29T14:06:00+01:00', beatEverySeconds: 60, runsDir });

describe('digest routes', () => {
  it('200 for a night with runs, page and JSON', async () => {
    expect((await app.request('/digest/2026-11-02')).status).toBe(200);
    expect((await app.request('/api/digest/2026-11-02')).status).toBe(200);
  });

  it('404 for a night with no file, page and JSON', async () => {
    expect((await app.request('/digest/2026-12-25')).status).toBe(404);
    expect((await app.request('/api/digest/2026-12-25')).status).toBe(404);
  });

  it('empty night renders "nothing ran" and an empty JSON list', async () => {
    const page = await app.request('/digest/2026-11-01');
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('nothing ran');
    expect(await (await app.request('/api/digest/2026-11-01')).json()).toEqual([]);
  });

  it('a night with a bad line still renders, and the bad line is not a row', async () => {
    const page = await app.request('/digest/2026-11-02');
    const html = await page.text();
    expect(page.status).toBe(200);
    expect(html).toContain('<td>lane/sync</td>');
    expect(html).toContain('boom');
    const rows = await (await app.request('/api/digest/2026-11-02')).json();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ job: 'lane/sync', runs: 2, fails: 1, lastStatus: 'fail' });
  });

  it('rejects a night name that is not a date', async () => {
    expect((await app.request('/digest/..%2Fpackage')).status).toBe(404);
    expect((await app.request('/api/digest/..%2Fpackage')).status).toBe(404);
  });
});
