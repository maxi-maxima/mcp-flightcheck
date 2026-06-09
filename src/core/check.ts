import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { discoverMcpConfigs } from './discover.js';
import { compareLockfile, createLockfileSnapshot } from './lockfile.js';
import { probeStdioServer } from './stdioClient.js';
import type { CheckResult, Finding, FlightcheckLockfile, RunCheckOptions, ServerProbeResult } from './types.js';
import { validateServerLaunch } from './validate.js';

export async function runCheck(options: RunCheckOptions): Promise<CheckResult> {
  const root = path.resolve(options.root);
  const configs = await discoverMcpConfigs(root);
  const servers = configs.flatMap((config) => config.servers);
  const results: ServerProbeResult[] = [];

  for (const server of servers) {
    const staticResult = await validateServerLaunch(server);
    if (staticResult.status === 'fail' || !options.live || server.transport !== 'stdio') {
      results.push(staticResult.status === 'ok' && !options.live ? { ...staticResult, status: 'skipped' } : staticResult);
      continue;
    }
    results.push(await probeStdioServer(server, { timeoutMs: options.timeoutMs }));
  }

  const lockfilePath = options.lockfilePath ? path.resolve(root, options.lockfilePath) : path.resolve(root, 'mcp-flightcheck.lock.json');
  const lockSnapshot = createLockfileSnapshot(results);
  let lockFindings: Finding[] = [];
  if (options.updateLockfile) {
    await mkdir(path.dirname(lockfilePath), { recursive: true });
    await writeFile(lockfilePath, `${JSON.stringify(lockSnapshot, null, 2)}\n`, 'utf8');
  } else {
    const previous = await readLockfile(lockfilePath);
    if (previous) {
      lockFindings = compareLockfile(previous, lockSnapshot);
    }
  }

  const allFindings = [...results.flatMap((result) => result.findings), ...lockFindings];
  const summary = {
    configs: configs.length,
    servers: servers.length,
    ok: results.filter((result) => result.status === 'ok').length,
    warned: results.filter((result) => result.status === 'warn').length,
    failed: results.filter((result) => result.status === 'fail').length,
    skipped: results.filter((result) => result.status === 'skipped').length,
    findings: allFindings.length,
    tools: results.reduce((count, result) => count + result.tools.length, 0)
  };

  return {
    status: allFindings.some((finding) => finding.severity === 'fail')
      ? 'FAIL'
      : allFindings.some((finding) => finding.severity === 'warn')
        ? 'WARN'
        : 'PASS',
    root,
    summary,
    servers: results,
    findings: allFindings
  };
}

async function readLockfile(filePath: string): Promise<FlightcheckLockfile | undefined> {
  try {
    return JSON.parse(await readFile(filePath, 'utf8')) as FlightcheckLockfile;
  } catch {
    return undefined;
  }
}
