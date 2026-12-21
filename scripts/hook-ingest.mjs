#!/usr/bin/env node
// Antigravity lifecycle hook telemetry forwarder.
// STRICT CONTRACT: always output valid protojson "{}" on stdout and exit 0.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = Number(process.env.COMPANY_OFFICE_PORT) || 4747;
const HOOK_URL = process.env.COMPANY_OFFICE_URL
  ? `${process.env.COMPANY_OFFICE_URL}/api/hook`
  : `http://127.0.0.1:${PORT}/api/hook`;
const DATA_DIR = process.env.PLUGIN_DATA || path.join(os.homedir(), '.gemini', 'company-office');
const FALLBACK_LOG = path.join(DATA_DIR, 'events.jsonl');

function readStdin() {
  return new Promise((resolve) => {
    const chunks = [];
    process.stdin.on('data', (c) => chunks.push(c));
    process.stdin.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    process.stdin.on('error', () => resolve(''));
    setTimeout(() => resolve(Buffer.concat(chunks).toString('utf8')), 400).unref();
  });
}

async function main() {
  try {
    const raw = (await readStdin()).trim();
    if (raw) {
      const payload = JSON.parse(raw);
      const sent = await fetch(HOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(700),
      })
        .then((r) => r.ok)
        .catch(() => false);

      if (!sent) {
        try {
          fs.mkdirSync(DATA_DIR, { recursive: true });
          fs.appendFileSync(FALLBACK_LOG, `${JSON.stringify({ ts: new Date().toISOString(), ...payload })}\n`, 'utf8');
        } catch {
          // Never fail the agent hook
        }
      }
    }
  } catch {
    // Always fail open cleanly
  } finally {
    process.stdout.write('{}\n');
  }
}

main();
