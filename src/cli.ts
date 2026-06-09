#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Command } from 'commander';
import { createDemoWorkspace } from './demo/workspace.js';
import { runCheck } from './core/check.js';
import { renderConsole } from './report/console.js';
import { renderMarkdown } from './report/markdown.js';

const program = new Command();

program
  .name('mcp-flightcheck')
  .description('CI-friendly live contract checks and drift detection for MCP servers')
  .version('0.1.0');

program
  .command('check')
  .argument('[root]', 'workspace root', '.')
  .option('--no-live', 'skip live stdio initialize + tools/list checks')
  .option('--timeout <ms>', 'per-request timeout in milliseconds', '8000')
  .option('--out <dir>', 'write JSON and Markdown reports')
  .option('--json', 'print JSON to stdout')
  .option('--lockfile <path>', 'lockfile path relative to root', 'mcp-flightcheck.lock.json')
  .option('--update-lockfile', 'write or replace the MCP tool lockfile')
  .action(async (root: string, options: Record<string, unknown>) => {
    const result = await runCheck({
      root,
      live: options.live !== false,
      timeoutMs: Number(options.timeout),
      lockfilePath: String(options.lockfile ?? 'mcp-flightcheck.lock.json'),
      updateLockfile: Boolean(options.updateLockfile)
    });

    if (options.out) {
      await writeReports(String(options.out), result);
    }

    process.stdout.write(options.json ? `${JSON.stringify(result, null, 2)}\n` : renderConsole(result));
    process.exitCode = result.status === 'FAIL' ? 1 : 0;
  });

program
  .command('demo')
  .option('--out <dir>', 'report output directory', 'reports')
  .action(async (options: Record<string, unknown>) => {
    const workspace = path.resolve('demo-workspace');
    await createDemoWorkspace(workspace);
    const result = await runCheck({ root: workspace, live: true, timeoutMs: 3000 });
    await writeReports(String(options.out ?? 'reports'), result);
    process.stdout.write(renderConsole(result));
    process.stdout.write(`\nDemo workspace: ${workspace}\n`);
    process.stdout.write(`Reports: ${path.resolve(String(options.out ?? 'reports'))}\n`);
    process.exitCode = 0;
  });

await program.parseAsync();

async function writeReports(outDir: string, result: Awaited<ReturnType<typeof runCheck>>): Promise<void> {
  const absolute = path.resolve(outDir);
  await mkdir(absolute, { recursive: true });
  await writeFile(path.join(absolute, 'mcp-flightcheck.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  await writeFile(path.join(absolute, 'mcp-flightcheck.md'), renderMarkdown(result), 'utf8');
}
