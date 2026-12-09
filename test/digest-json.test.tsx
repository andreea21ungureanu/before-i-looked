import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { DigestRow } from '../src/digest/types.js';

const config = { adapter: 'shim', installed: '2026-10-29T14:06:00+01:00', beatEverySeconds: 60, runsDir: 'runs' };

describe('digest json', () => {
  it('returns the same jobs, in the same order, as the page', async () => {
    const app = createApp(config);
    const res = await app.request('/api/digest/2026-10-28');
    expect(res.status).toBe(200);
    const rows = (await res.json()) as DigestRow[];
    const html = await (await app.request('/digest/2026-10-28')).text();
    const pageOrder = rows.map((r) => html.indexOf(`<td>${r.job}</td>`));
    expect(pageOrder.every((p) => p > 0)).toBe(true);
    expect([...pageOrder].sort((a, b) => a - b)).toEqual(pageOrder);
    expect(rows.map((r) => r.job)).toEqual([
      'digest/render',
      'fixtures/refresh',
      'lane/sync',
      'notes/backup',
      'rig/rotate-logs',
    ]);
  });

  it('keeps a null owner as null in the JSON', async () => {
    const rows = (await (await createApp(config).request('/api/digest/2026-10-28')).json()) as DigestRow[];
    expect(rows.find((r) => r.job === 'digest/render')?.owner).toBeNull();
  });

  it('returns 404 for a night with no file', async () => {
    const res = await createApp(config).request('/api/digest/2026-01-01');
    expect(res.status).toBe(404);
  });
});
