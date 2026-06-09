import { describe, expect, test } from 'vitest';
import { compareLockfile, createLockfileSnapshot, fingerprintTool } from '../src/core/lockfile.js';

describe('tool fingerprints and lockfile drift', () => {
  test('fingerprints tool schemas deterministically', () => {
    const first = fingerprintTool({
      name: 'search',
      description: 'Search files',
      inputSchema: { type: 'object', properties: { q: { type: 'string' } } }
    });
    const second = fingerprintTool({
      inputSchema: { properties: { q: { type: 'string' } }, type: 'object' },
      description: 'Search files',
      name: 'search'
    });

    expect(first.schemaHash).toBe(second.schemaHash);
    expect(first.fullHash).toBe(second.fullHash);
  });

  test('reports added, removed, and changed tools against a lockfile', () => {
    const previous = createLockfileSnapshot([
      {
        id: 'demo',
        sourceFile: '/repo/.mcp.json',
        status: 'ok',
        serverInfo: { name: 'demo', version: '1.0.0' },
        tools: [
          { name: 'old_tool', description: 'Old', inputSchema: { type: 'object' } },
          { name: 'same_name', description: 'Before', inputSchema: { type: 'object' } }
        ],
        findings: []
      }
    ]);
    const current = createLockfileSnapshot([
      {
        id: 'demo',
        sourceFile: '/repo/.mcp.json',
        status: 'ok',
        serverInfo: { name: 'demo', version: '1.0.1' },
        tools: [
          { name: 'new_tool', description: 'New', inputSchema: { type: 'object' } },
          {
            name: 'same_name',
            description: 'After',
            inputSchema: { type: 'object', properties: { id: { type: 'string' } } }
          }
        ],
        findings: []
      }
    ]);

    const drift = compareLockfile(previous, current);

    expect(drift.map((item) => item.id)).toEqual([
      'tool-removed',
      'tool-added',
      'tool-changed'
    ]);
  });
});
