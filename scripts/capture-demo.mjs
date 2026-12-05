import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createMedTriageServer } from '../src/server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEMO = path.join(ROOT, 'demo');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function runChrome(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(CHROME, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d.toString()));
    p.on('close', (c) => (c === 0 ? resolve() : reject(new Error(`Chrome ${c}: ${err.slice(-300)}`))));
  });
}

async function main() {
  fs.mkdirSync(DEMO, { recursive: true });
  const srv = createMedTriageServer();
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    await runChrome([
      '--headless=new', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1', '--window-size=1280,720',
      '--virtual-time-budget=2500', `--screenshot=${path.join(DEMO, '01-medtriage-acs.png')}`,
      `${base}/`,
    ]);
    console.log('Captured 01-medtriage-acs.png');
  } finally {
    srv.closeAllConnections?.();
    srv.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
