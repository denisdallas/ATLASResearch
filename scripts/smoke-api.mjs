import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {setTimeout as delay} from 'node:timers/promises';

async function reservePort() {
  const probe = createServer();
  await new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolve);
  });
  const address = probe.address();
  if (!address || typeof address === 'string') {
    throw new Error('Could not reserve a local test port.');
  }
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));
  return address.port;
}

const port = await reservePort();
const baseUrl = `http://127.0.0.1:${port}`;
const isWindows = process.platform === 'win32';
const server = spawn(isWindows ? 'bun.cmd' : 'bun', ['run', 'start'], {
  env: {
    ...process.env,
    GEMINI_API_KEY: '',
    NODE_ENV: 'production',
    PORT: String(port),
  },
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
  shell: isWindows,
});
let output = '';
let exited = false;
for (const stream of [server.stdout, server.stderr]) {
  stream?.on('data', (chunk) => {
    if (output.length < 4000) output += chunk.toString();
  });
}
server.once('exit', () => {
  exited = true;
});

async function getReadyResponse(path, init) {
  const deadline = Date.now() + 15000;
  let lastError;
  while (Date.now() < deadline) {
    if (exited) throw new Error(`Server exited before becoming ready.\n${output}`);
    try {
      return await fetch(`${baseUrl}${path}`, init);
    } catch (error) {
      lastError = error;
      await delay(250);
    }
  }
  throw new Error(`Server did not become ready: ${lastError?.message ?? 'timeout'}\n${output}`);
}

try {
  const page = await getReadyResponse('/');
  assert.equal(page.status, 200, 'production build should serve the app shell');

  const healthResponse = await getReadyResponse('/api/health');
  assert.equal(healthResponse.status, 200);
  assert.deepEqual(await healthResponse.json(), {ok: true, service: 'atlas-backend'});

  const statusResponse = await getReadyResponse('/api/ai/status');
  assert.equal(statusResponse.status, 200);
  const status = await statusResponse.json();
  assert.equal(status.connected, false, 'smoke test must run without a Gemini key');

  const analyzeResponse = await getReadyResponse('/api/ai/analyze', {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({imageBase64: 'AQID', mimeType: 'image/png'}),
  });
  assert.equal(analyzeResponse.status, 503);
  assert.equal((await analyzeResponse.json()).error, 'GEMINI_NOT_CONFIGURED');

  console.log('Production API smoke checks passed.');
} finally {
  if (server.exitCode === null) {
    server.kill('SIGTERM');
    await Promise.race([
      new Promise((resolve) => server.once('exit', resolve)),
      delay(3000),
    ]);
    if (server.exitCode === null) server.kill('SIGKILL');
  }
}
