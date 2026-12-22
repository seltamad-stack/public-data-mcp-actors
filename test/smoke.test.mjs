import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEntry = path.resolve(__dirname, '../src/index.js');

const EXPECTED_TOOLS = [
  'get_sec_filings',
  'audit_osv_package',
  'get_fda_recalls',
  'get_federal_register_docs',
  'get_tech_signals',
];

function createMcpClient(child) {
  let buffer = '';
  const pending = new Map();

  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    let newlineIdx;
    while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newlineIdx).trim();
      buffer = buffer.slice(newlineIdx + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) {
          reject(new Error(`MCP error ${msg.error.code}: ${msg.error.message}`));
        } else {
          resolve(msg.result);
        }
      }
    }
  });

  function send(msg) {
    child.stdin.write(`${JSON.stringify(msg)}\n`);
  }

  function request(id, method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`Timeout waiting for response to ${method} (id=${id})`));
      }, 25000);

      pending.set(id, {
        resolve: (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      send({ jsonrpc: '2.0', id, method, params });
    });
  }

  function notify(method, params = {}) {
    send({ jsonrpc: '2.0', method, params });
  }

  return { request, notify };
}

async function run() {
  const child = spawn(process.execPath, [serverEntry], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let stderrOut = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (d) => {
    stderrOut += d;
  });

  const client = createMcpClient(child);

  try {
    // 1. initialize
    const initRes = await client.request(1, 'initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'smoke-test', version: '1.1.0' },
    });
    assert.equal(initRes.serverInfo?.name, 'public-data-mcp-actors');
    console.log(`[PASS] initialize -> ${initRes.serverInfo.name}@${initRes.serverInfo.version}`);

    // 2. notifications/initialized
    client.notify('notifications/initialized');

    // 3. tools/list
    const listRes = await client.request(2, 'tools/list');
    const names = (listRes.tools || []).map((t) => t.name);
    for (const expected of EXPECTED_TOOLS) {
      assert.ok(names.includes(expected), `Missing expected tool: ${expected}`);
    }
    console.log(`[PASS] tools/list -> ${names.length} tools (${names.join(', ')})`);

    // 4. tools/call: audit_osv_package on npm:lodash@4.17.20
    const osvRes = await client.request(3, 'tools/call', {
      name: 'audit_osv_package',
      arguments: { ecosystem: 'npm', name: 'lodash', version: '4.17.20' },
    });
    assert.ok(!osvRes.isError, `audit_osv_package returned error: ${osvRes.content?.[0]?.text}`);
    const osvPayload = JSON.parse(osvRes.content[0].text);
    assert.equal(osvPayload.name, 'lodash');
    assert.equal(osvPayload.ecosystem, 'npm');
    assert.ok(osvPayload.vulnerabilityCount > 0, 'Expected lodash@4.17.20 to have known CVEs');
    assert.ok(osvPayload.riskScore > 0, 'Expected positive riskScore');
    console.log(
      `[PASS] tools/call audit_osv_package -> lodash@4.17.20: ${osvPayload.vulnerabilityCount} vulns, risk=${osvPayload.riskLevel} (${osvPayload.riskScore}/100), latest=${osvPayload.latestVersion}`
    );

    // 5. tools/call: get_fda_recalls limit 1
    const fdaRes = await client.request(4, 'tools/call', {
      name: 'get_fda_recalls',
      arguments: { categories: ['food'], limitPerCategory: 1 },
    });
    assert.ok(!fdaRes.isError, `get_fda_recalls returned error: ${fdaRes.content?.[0]?.text}`);
    const fdaPayload = JSON.parse(fdaRes.content[0].text);
    assert.equal(fdaPayload.count, 1);
    assert.equal(fdaPayload.items.length, 1);
    assert.ok(fdaPayload.items[0].recallNumber, 'Expected recallNumber in FDA recall record');
    console.log(
      `[PASS] tools/call get_fda_recalls -> 1 record (${fdaPayload.items[0].recallNumber}, ${fdaPayload.items[0].classification}, ${fdaPayload.items[0].recallingFirm})`
    );

    console.log('ALL MCP SMOKE TESTS PASSED');
  } finally {
    child.kill();
    if (stderrOut.trim()) {
      console.error('Server stderr:', stderrOut.trim());
    }
  }
}

run().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
