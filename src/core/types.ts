export type TransportKind = 'stdio' | 'sse' | 'streamable-http' | 'unknown';

export type FindingSeverity = 'info' | 'warn' | 'fail';

export interface McpServerConfig {
  id: string;
  sourceFile: string;
  transport: TransportKind;
  command?: string;
  args: string[];
  env: Record<string, string>;
  cwd: string;
  url?: string;
}

export interface McpConfigFile {
  filePath: string;
  relativePath: string;
  servers: McpServerConfig[];
}

export interface Finding {
  id: string;
  severity: FindingSeverity;
  serverId?: string;
  sourceFile?: string;
  title: string;
  message: string;
  recommendation: string;
}

export interface ToolDefinition {
  name: string;
  description?: string;
  inputSchema?: unknown;
}

export interface ServerInfo {
  name?: string;
  version?: string;
}

export interface ServerProbeResult {
  id: string;
  sourceFile: string;
  status: 'ok' | 'warn' | 'fail' | 'skipped';
  serverInfo?: ServerInfo;
  tools: ToolDefinition[];
  findings: Finding[];
}

export interface CheckSummary {
  configs: number;
  servers: number;
  ok: number;
  warned: number;
  failed: number;
  skipped: number;
  findings: number;
  tools: number;
}

export interface CheckResult {
  status: 'PASS' | 'WARN' | 'FAIL';
  root: string;
  summary: CheckSummary;
  servers: ServerProbeResult[];
  findings: Finding[];
}

export interface RunCheckOptions {
  root: string;
  live: boolean;
  timeoutMs: number;
  lockfilePath?: string;
  updateLockfile?: boolean;
}

export interface LockfileTool {
  name: string;
  descriptionHash: string;
  schemaHash: string;
  fullHash: string;
}

export interface LockfileServer {
  id: string;
  sourceFile: string;
  serverInfo?: ServerInfo;
  tools: LockfileTool[];
}

export interface FlightcheckLockfile {
  version: 1;
  servers: LockfileServer[];
}
