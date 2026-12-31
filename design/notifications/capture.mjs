/* Local screenshot and interaction check with the installed Chrome. No npm packages or server. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = join(here, 'screenshots');
const pageUrl = new URL('index.html', import.meta.url);
const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(join(tmpdir(), 'jd-notification-preview-'));
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-allow-origins=*',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);
let ws;
let nextId = 0;
const pending = new Map();
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function portFromChrome() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const [port] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n');
      if (port) return Number(port);
    } catch {
      /* Chrome has not opened its debugging port yet. */
    }
    if (chrome.exitCode !== null)
      throw new Error('Chrome exited before opening its debugging port.');
    await pause(100);
  }
  throw new Error('Timed out waiting for Chrome.');
}

function command(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const response = await command('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
  return response.result.value;
}

async function navigate(query, width, height) {
  await command('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width <= 540,
  });
  const url = new URL(pageUrl);
  url.search = query;
  await command('Page.navigate', { url: url.href });
  for (let i = 0; i < 60; i += 1) {
    if (
      await evaluate(
        'document.readyState === "complete" && !!document.getElementById("notification-panel")',
      )
    )
      break;
    await pause(100);
  }
  await pause(250);
}

async function screenshot(name, query, width, height) {
  await navigate(query, width, height);
  const size = await evaluate(
    '(() => { const panel = document.getElementById("notification-panel").getBoundingClientRect(); return { width: innerWidth, scrollWidth: document.documentElement.scrollWidth, panelLeft: panel.left, panelTop: panel.top, panelWidth: panel.width, panelHeight: panel.height }; })()',
  );
  assert.equal(size.width, width, `${name}: wrong viewport width`);
  assert.ok(
    size.scrollWidth <= width,
    `${name}: page scrolls sideways (${size.scrollWidth} > ${width})`,
  );
  if (query !== '?open=0') {
    assert.ok(size.panelWidth <= width, `${name}: panel is wider than the viewport`);
    assert.ok(
      Math.abs(size.panelLeft - (width - size.panelWidth) / 2) <= 1,
      `${name}: panel is not horizontally centered`,
    );
    assert.ok(
      Math.abs(size.panelTop - (height - size.panelHeight) / 2) <= 1,
      `${name}: panel is not vertically centered`,
    );
  }
  const result = await command('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
  });
  await writeFile(join(out, name), Buffer.from(result.data, 'base64'));
  console.log(`Captured ${name} at ${width} × ${height}`);
}

try {
  await mkdir(out, { recursive: true });
  const port = await portFromChrome();
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find((target) => target.type === 'page');
  assert.ok(page, 'Chrome has no page target');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    if (!message.id) return;
    const waiter = pending.get(message.id);
    if (!waiter) return;
    pending.delete(message.id);
    if (message.error) waiter.reject(new Error(message.error.message));
    else waiter.resolve(message.result);
  });
  await command('Page.enable');
  await command('Runtime.enable');

  await screenshot('desktop-day.png', '', 1440, 900);
  await screenshot('desktop-bell.png', '?open=0', 1440, 900);
  await screenshot('desktop-night.png', '?mode=night', 1440, 900);
  await screenshot('tablet-day.png', '', 768, 1024);
  await screenshot('tablet-night.png', '?mode=night', 768, 1024);
  await screenshot('phone-day.png', '', 390, 844);
  await screenshot('phone-night.png', '?mode=night', 390, 844);
  await screenshot('phone-empty.png', '?state=empty', 390, 844);
  await screenshot('phone-error.png', '?state=error', 390, 844);
  await screenshot('phone-320.png', '', 320, 780);

  await navigate('', 390, 844);
  const initial = await evaluate(
    '({ urgent: document.getElementById("bell-badge").classList.contains("high"), task: document.getElementById("task-status").textContent })',
  );
  assert.deepEqual(initial, { urgent: true, task: '1 open' });
  await evaluate('document.querySelector("[data-id=interview] [data-action=read]").click()');
  const read = await evaluate(
    '({ urgent: document.getElementById("bell-badge").classList.contains("high"), task: document.getElementById("task-status").textContent })',
  );
  assert.deepEqual(
    read,
    { urgent: true, task: '1 open' },
    'reading must not complete the task or clear urgency',
  );
  await evaluate('document.getElementById("mark-all").click()');
  assert.equal(await evaluate('document.getElementById("unread-summary").textContent'), '0 unread');
  assert.equal(
    await evaluate('document.getElementById("bell-badge").classList.contains("high")'),
    true,
  );
  await evaluate(
    'document.getElementById("close-panel").click(); document.getElementById("confirm-task").click()',
  );
  const done = await evaluate(
    '({ urgent: document.getElementById("bell-badge").classList.contains("high"), task: document.getElementById("task-status").textContent })',
  );
  assert.deepEqual(done, { urgent: false, task: 'All done' });
  await evaluate(
    'document.getElementById("member").click(); document.getElementById("bell").click()',
  );
  const privacy = await evaluate(
    '({ tabHidden: document.getElementById("tab-organization").hidden, orgRows: document.querySelectorAll(".notification[data-id=drive], .notification[data-id=workshop]").length })',
  );
  assert.deepEqual(privacy, { tabHidden: true, orgRows: 0 });
  console.log(
    'Interaction checks passed: read state, task state, badge priority, organization visibility.',
  );
} finally {
  ws?.close();
  chrome.kill('SIGTERM');
  await pause(300);
  await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
}
