import { mkdirSync, writeFileSync } from 'node:fs';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

// One self-contained HTML file of a digest page, lane banner included (ADR 0001, ADR 0003).
const night = process.argv[2] ?? '2026-10-28';
const res = await createApp(loadConfig()).request(`/digest/${night}`);
if (res.status !== 200) throw new Error(`/digest/${night} answered ${res.status}`);

mkdirSync('dist', { recursive: true });
writeFileSync(`dist/digest-${night}.html`, await res.text());
console.log(`dist/digest-${night}.html`);
