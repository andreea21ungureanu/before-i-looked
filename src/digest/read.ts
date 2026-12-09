import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DigestRow, Night, RunStatus } from './types.js';

const NIGHT = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES: readonly RunStatus[] = ['ok', 'retry', 'fail'];

type RunLine = { at: string; job: string; status: RunStatus; owner: string | null; error: string | null };

function parseLine(text: string): RunLine | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const { at, job, status, owner, error } = raw as Record<string, unknown>;
  if (typeof at !== 'string' || typeof job !== 'string') return null;
  if (typeof status !== 'string' || !STATUSES.includes(status as RunStatus)) return null;
  if (Number.isNaN(Date.parse(at))) return null;
  return {
    at,
    job,
    status: status as RunStatus,
    owner: typeof owner === 'string' ? owner : null,
    error: typeof error === 'string' ? error : null,
  };
}

export function readNight(runsDir: string, night: string): Night | null {
  if (!NIGHT.test(night)) return null;
  const file = join(runsDir, `${night}.jsonl`);
  if (!existsSync(file)) return null;

  const counts: Night['counts'] = { ok: 0, retry: 0, fail: 0 };
  const byJob = new Map<string, RunLine[]>();
  let badLines = 0;

  for (const text of readFileSync(file, 'utf8').split('\n')) {
    if (text.trim() === '') continue;
    const line = parseLine(text);
    if (!line) {
      badLines++;
      continue;
    }
    counts[line.status]++;
    byJob.set(line.job, [...(byJob.get(line.job) ?? []), line]);
  }

  const rows: DigestRow[] = [...byJob].map(([job, lines]) => {
    const inTime = [...lines].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    return {
      job,
      owner: lines.findLast((l) => l.owner !== null)?.owner ?? null,
      runs: lines.length,
      retries: lines.filter((l) => l.status === 'retry').length,
      fails: lines.filter((l) => l.status === 'fail').length,
      lastStatus: lines[lines.length - 1].status,
      lastError: lines.findLast((l) => l.error !== null)?.error ?? null,
      firstAt: inTime[0].at,
      lastAt: inTime[inTime.length - 1].at,
    };
  });

  rows.sort((a, b) => (a.job < b.job ? -1 : a.job > b.job ? 1 : 0));
  return { rows, counts, badLines };
}
