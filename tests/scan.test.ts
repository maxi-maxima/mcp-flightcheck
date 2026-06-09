import { mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, test } from 'vitest';
import { createDemoWorkspace } from '../src/demo/workspace.js';
import { runCheck } from '../src/core/check.js';

describe('workspace checks', () => {
  test('demo workspace produces one healthy server and one failed server', async () => {
    const workspace = await mkdtemp(join(tmpdir(), 'mcp-flightcheck-demo-'));
    await createDemoWorkspace(workspace);

    const result = await runCheck({
      root: workspace,
      live: true,
      timeoutMs: 3000
    });

    expect(result.summary.servers).toBe(2);
    expect(result.summary.ok).toBe(1);
    expect(result.summary.failed).toBe(1);
    expect(result.status).toBe('FAIL');
    expect(result.findings.map((finding) => finding.id)).toContain('command-not-found');
  });
});
