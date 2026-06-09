import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, test } from 'vitest';
import { probeStdioServer } from '../src/core/stdioClient.js';

describe('stdio MCP probing', () => {
  test('initializes a stdio server and lists tools', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mcp-flightcheck-'));
    const serverPath = join(dir, 'server.mjs');
    await writeFile(
      serverPath,
      `
import readline from 'node:readline';
const rl = readline.createInterface({ input: process.stdin });
function send(message) { process.stdout.write(JSON.stringify(message) + '\\n'); }
rl.on('line', (line) => {
  const message = JSON.parse(line);
  if (message.method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id: message.id,
      result: {
        protocolVersion: message.params.protocolVersion,
        capabilities: { tools: { listChanged: true } },
        serverInfo: { name: 'fixture-server', version: '1.0.0' }
      }
    });
  }
  if (message.method === 'tools/list') {
    send({
      jsonrpc: '2.0',
      id: message.id,
      result: {
        tools: [
          {
            name: 'echo',
            description: 'Echo input',
            inputSchema: { type: 'object', properties: { text: { type: 'string' } } }
          }
        ]
      }
    });
  }
});
`,
      'utf8'
    );

    const result = await probeStdioServer({
      id: 'fixture',
      sourceFile: join(dir, '.mcp.json'),
      transport: 'stdio',
      command: process.execPath,
      args: [serverPath],
      env: {},
      cwd: dir
    });

    expect(result.status).toBe('ok');
    expect(result.serverInfo).toEqual({ name: 'fixture-server', version: '1.0.0' });
    expect(result.tools.map((tool) => tool.name)).toEqual(['echo']);
  });
});
