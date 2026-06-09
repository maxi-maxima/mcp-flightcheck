import { describe, expect, test } from 'vitest';
import { discoverMcpConfigs, parseMcpConfig } from '../src/core/discover.js';

describe('MCP config discovery', () => {
  test('parses Claude and Cursor style mcpServers entries', () => {
    const servers = parseMcpConfig(
      {
        mcpServers: {
          filesystem: {
            command: 'node',
            args: ['server.js'],
            env: { FILE_ROOT: '${FILE_ROOT}' }
          }
        }
      },
      '/repo/.mcp.json'
    );

    expect(servers).toEqual([
      {
        id: 'filesystem',
        sourceFile: '/repo/.mcp.json',
        transport: 'stdio',
        command: 'node',
        args: ['server.js'],
        env: { FILE_ROOT: '${FILE_ROOT}' },
        cwd: '/repo'
      }
    ]);
  });

  test('parses VS Code style servers entries', () => {
    const servers = parseMcpConfig(
      {
        servers: {
          github: {
            type: 'stdio',
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-github']
          }
        }
      },
      '/repo/.vscode/mcp.json'
    );

    expect(servers[0]).toMatchObject({
      id: 'github',
      transport: 'stdio',
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github'],
      cwd: '/repo/.vscode'
    });
  });

  test('discovers common repo-local MCP config files', async () => {
    const configs = await discoverMcpConfigs('tests/fixtures/discovery');
    expect(configs.map((config) => config.relativePath)).toEqual([
      '.cursor/mcp.json',
      '.mcp.json'
    ]);
  });
});
