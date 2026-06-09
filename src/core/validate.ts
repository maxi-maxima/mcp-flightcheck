import { access } from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { Finding, McpServerConfig, ServerProbeResult } from './types.js';

interface ValidateOptions {
  env?: NodeJS.ProcessEnv;
}

export async function validateServerLaunch(
  server: McpServerConfig,
  options: ValidateOptions = {}
): Promise<ServerProbeResult> {
  const env = options.env ?? process.env;
  const findings: Finding[] = [];

  if (server.transport !== 'stdio') {
    findings.push({
      id: 'transport-not-supported',
      severity: 'warn',
      serverId: server.id,
      sourceFile: server.sourceFile,
      title: 'Transport is not live-checked yet',
      message: `${server.id} uses ${server.transport}. This version live-checks stdio servers only.`,
      recommendation: 'Keep this server in the config, but verify it with a client that supports its transport.'
    });
  }

  if (!server.command && server.transport === 'stdio') {
    findings.push({
      id: 'command-missing',
      severity: 'fail',
      serverId: server.id,
      sourceFile: server.sourceFile,
      title: 'Stdio command is missing',
      message: `${server.id} is a stdio MCP server but has no command.`,
      recommendation: 'Add the server command, or switch the config to the correct non-stdio transport.'
    });
  }

  for (const value of Object.values(server.env)) {
    const referenced = extractEnvReference(value);
    if (referenced && !env[referenced]) {
      findings.push({
        id: 'env-var-missing',
        severity: 'fail',
        serverId: server.id,
        sourceFile: server.sourceFile,
        title: 'Environment variable is not set',
        message: `${server.id} references ${referenced}, but it is not available in the current environment.`,
        recommendation: `Set ${referenced} before launching the agent, or replace the reference with a reviewed secret manager entry.`
      });
    }
  }

  if (server.command) {
    const exists = await commandExists(server.command, env);
    if (!exists) {
      findings.push({
        id: 'command-not-found',
        severity: 'fail',
        serverId: server.id,
        sourceFile: server.sourceFile,
        title: 'Command was not found',
        message: `${server.id} launches "${server.command}", but that command is not on PATH from this shell.`,
        recommendation: 'Install the command, use an absolute path, or run the check from the same shell your agent uses.'
      });
    }
  }

  return {
    id: server.id,
    sourceFile: server.sourceFile,
    status: statusFromFindings(findings),
    tools: [],
    findings
  };
}

export function resolveServerEnv(server: McpServerConfig, env: NodeJS.ProcessEnv = process.env): Record<string, string> {
  const resolved: Record<string, string> = {};
  for (const [name, value] of Object.entries(server.env)) {
    const referenced = extractEnvReference(value);
    resolved[name] = referenced ? env[referenced] ?? '' : value;
  }
  return resolved;
}

function extractEnvReference(value: string): string | undefined {
  const match = value.match(/^\$\{([A-Za-z_][A-Za-z0-9_]*)\}$/);
  return match?.[1];
}

async function commandExists(command: string, env: NodeJS.ProcessEnv): Promise<boolean> {
  if (isPathLike(command)) {
    try {
      await access(path.resolve(command));
      return true;
    } catch {
      return false;
    }
  }

  const lookup = process.platform === 'win32' ? 'where.exe' : 'sh';
  const args = process.platform === 'win32' ? [command] : ['-lc', `command -v ${shellQuote(command)}`];

  return new Promise((resolve) => {
    const child = spawn(lookup, args, { env, stdio: 'ignore' });
    child.on('error', () => resolve(false));
    child.on('exit', (code) => resolve(code === 0));
  });
}

function isPathLike(command: string): boolean {
  return path.isAbsolute(command) || command.includes('/') || command.includes('\\');
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function statusFromFindings(findings: Finding[]): ServerProbeResult['status'] {
  if (findings.some((finding) => finding.severity === 'fail')) return 'fail';
  if (findings.some((finding) => finding.severity === 'warn')) return 'warn';
  return 'ok';
}
