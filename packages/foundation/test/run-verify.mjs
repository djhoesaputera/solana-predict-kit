// Compiles the foundation + tests to a temp dir and runs the checks
// against the compiled JS (Node cannot resolve .ts cross-imports
// directly). Exit code mirrors the test run.
import { execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = mkdtempSync(join(tmpdir(), 'foundation-verify-'));
execSync(
  `npx tsc -p tsconfig.json --outDir ${out} --noEmit false --module nodenext --moduleResolution nodenext`,
  { stdio: 'inherit', cwd: root },
);
await import(join(out, 'test', 'verify.mjs'));
await import(join(out, 'test', 'e2e.mjs'));
