import { describe, expect, test } from 'vitest';
import { validateServerLaunch } from '../src/core/validate.js';

describe('server launch validation', () => {
  test('reports a missing command before trying a live handshake', async () => {
    const result = await validateServerLaunch({
      id: 'missing',
      sourceFile: '/repo/.mcp.json',
      transport: 'stdio',
      command: 'definitely-not-a-command-for-flightcheck',
      args: [],
      env: {},
      cwd: '/repo'
    });

    expect(result.findings).toEqual([
      expect.objectContaining({
        id: 'command-not-found',
        severity: 'fail',
        serverId: 'missing'
      })
    ]);
  });

  test('detects unresolved environment variable references without leaking values', async () => {
    const result = await validateServerLaunch(
      {
        id: 'needs-token',
        sourceFile: '/repo/.mcp.json',
        transport: 'stdio',
        command: process.execPath,
        args: ['server.mjs'],
        env: {
          SECRET_TOKEN: '${MCP_FLIGHTCHECK_MISSING_SECRET}'
        },
        cwd: '/repo'
      },
      { env: {} }
    );

    expect(result.findings).toEqual([
      expect.objectContaining({
        id: 'env-var-missing',
        message: expect.stringContaining('MCP_FLIGHTCHECK_MISSING_SECRET')
      })
    ]);
    expect(JSON.stringify(result)).not.toContain('${MCP_FLIGHTCHECK_MISSING_SECRET}');
  });
});
