export type RunStatus = 'ok' | 'retry' | 'fail';

export type DigestRow = {
  job: string;
  owner: string | null;
  runs: number;
  retries: number;
  lastStatus: RunStatus;
  lastError: string | null;
  firstAt: string;
  lastAt: string;
};

export type Night = {
  rows: DigestRow[];
  counts: Record<RunStatus, number>;
  badLines: number;
};

// Returns null when the night has no file in runsDir.
export declare function readNight(runsDir: string, night: string): Night | null;
