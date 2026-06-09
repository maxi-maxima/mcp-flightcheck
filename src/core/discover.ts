import { readFile } from 'node:fs/promises';
import path from 'node:path';
import fg from 'fast-glob';
import { z } from 'zod';
import type { McpConfigFile, McpServerConfig, TransportKind } from './types.js';

const serverSchema = z
  .object({
    command: z.string().optional(),
    args: z.array(z.string()).optional(),
    env: z.record(z.string(), z.string()).optional(),
    cwd: z.string().optional(),
    type: z.string().optional(),
    transport: z.string().optional(),
    url: z.string().optional()
  })
  .passthrough();

const configSchema = z
  .object({
    mcpServers: z.record(z.string(), serverSchema).optional(),
    servers: z.record(z.string(), serverSchema).optional()
  })
  .passthrough();

const DISCOVERY_PATTERNS = ['.mcp.json', 'mcp.json', '.vscode/mcp.json', '.cursor/mcp.json', '**/*.mcp.json'];

const IGNORED_DIRECTORIES = [
  '**/node_modules/**',
  '**/dist/**',
  '**/build/**',
  '**/coverage/**',
  '**/.git/**',
  '**/.next/**',
  '**/.turbo/**',
  '**/.venv/**',
  '**/reports/**'
];

export async function discoverMcpConfigs(root: string): Promise<McpConfigFile[]> {
  const files = await fg(DISCOVERY_PATTERNS, {
    cwd: root,
    dot: true,
    onlyFiles: true,
    unique: true,
    ignore: IGNORED_DIRECTORIES
  });

  const configs: McpConfigFile[] = [];
  for (const relativePath of files.sort()) {
    const filePath = path.resolve(root, relativePath);
    const raw = await readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    configs.push({
      filePath,
      relativePath: normalizePath(relativePath),
      servers: parseMcpConfig(parsed, filePath)
    });
  }

  return configs;
}

export function parseMcpConfig(input: unknown, sourceFile: string): McpServerConfig[] {
  const config = configSchema.parse(input);
  const root = path.dirname(sourceFile);
  const entries = {
    ...(config.mcpServers ?? {}),
    ...(config.servers ?? {})
  };

  return Object.entries(entries).map(([id, server]) => {
    const transport = normalizeTransport(server.transport ?? server.type, server.command, server.url);
    const normalized: McpServerConfig = {
      id,
      sourceFile,
      transport,
      command: server.command,
      args: server.args ?? [],
      env: server.env ?? {},
      cwd: resolveCwd(root, server.cwd ?? '.')
    };
    if (server.url) normalized.url = server.url;
    return normalized;
  });
}

function normalizeTransport(value: string | undefined, command: string | undefined, url: string | undefined): TransportKind {
  const lower = value?.toLowerCase();
  if (lower === 'stdio') return 'stdio';
  if (lower === 'sse') return 'sse';
  if (lower === 'streamable-http' || lower === 'http') return 'streamable-http';
  if (command) return 'stdio';
  if (url) return 'streamable-http';
  return 'unknown';
}

function normalizePath(value: string): string {
  return value.split(path.sep).join('/');
}

function resolveCwd(root: string, cwd: string): string {
  if (path.isAbsolute(cwd)) return cwd;
  if (root.startsWith('/')) {
    return path.posix.normalize(path.posix.join(root, cwd));
  }
  return path.resolve(root, cwd);
}
