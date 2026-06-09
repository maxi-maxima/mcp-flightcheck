import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export async function createDemoWorkspace(root: string): Promise<void> {
  await mkdir(root, { recursive: true });
  await writeFile(
    path.join(root, 'healthy-server.mjs'),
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
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'demo-healthy-server', version: '1.0.0' }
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
            description: 'Echo a message back to the caller',
            inputSchema: {
              type: 'object',
              properties: { text: { type: 'string' } },
              required: ['text']
            }
          }
        ]
      }
    });
  }
});
`,
    'utf8'
  );

  await writeFile(
    path.join(root, '.mcp.json'),
    JSON.stringify(
      {
        mcpServers: {
          healthy: {
            command: process.execPath,
            args: ['healthy-server.mjs']
          },
          broken: {
            command: 'definitely-not-a-command-for-flightcheck',
            args: []
          }
        }
      },
      null,
      2
    ),
    'utf8'
  );
}
