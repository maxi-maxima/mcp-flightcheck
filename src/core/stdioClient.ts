import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import readline from 'node:readline';
import type { McpServerConfig, ServerProbeResult, ToolDefinition } from './types.js';
import { resolveServerEnv } from './validate.js';

const PROTOCOL_VERSION = '2025-06-18';

interface ProbeOptions {
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv;
}

interface RpcResponse {
  jsonrpc: '2.0';
  id: number;
  result?: any;
  error?: { code: number; message: string };
}

export async function probeStdioServer(
  server: McpServerConfig,
  options: ProbeOptions = {}
): Promise<ServerProbeResult> {
  if (!server.command) {
    return failedResult(server, 'command-missing', 'Stdio command is missing', 'Add a command before live-checking.');
  }

  const timeoutMs = options.timeoutMs ?? 8000;
  const env = { ...process.env, ...resolveServerEnv(server, options.env ?? process.env) };
  let child: ChildProcessWithoutNullStreams | undefined;

  try {
    child = spawn(server.command, server.args, {
      cwd: server.cwd,
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true
    });

    const client = new JsonRpcLineClient(child, timeoutMs);
    const initialize = await client.request('initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'mcp-flightcheck', version: '0.1.0' }
    });

    client.notify('notifications/initialized', {});
    const toolList = await client.request('tools/list', {});
    client.close();

    return {
      id: server.id,
      sourceFile: server.sourceFile,
      status: 'ok',
      serverInfo: initialize.result?.serverInfo,
      tools: normalizeTools(toolList.result?.tools),
      findings: []
    };
  } catch (error) {
    return {
      id: server.id,
      sourceFile: server.sourceFile,
      status: 'fail',
      tools: [],
      findings: [
        {
          id: 'stdio-handshake-failed',
          severity: 'fail',
          serverId: server.id,
          sourceFile: server.sourceFile,
          title: 'Stdio MCP handshake failed',
          message: `${server.id} did not complete initialize + tools/list: ${errorMessage(error)}`,
          recommendation: 'Run the command manually, check missing secrets, then retry mcp-flightcheck with the same shell environment.'
        }
      ]
    };
  } finally {
    if (child && !child.killed) {
      child.kill();
    }
  }
}

class JsonRpcLineClient {
  private nextId = 1;
  private pending = new Map<number, { resolve: (value: RpcResponse) => void; reject: (error: Error) => void }>();
  private stderr = '';

  constructor(private readonly child: ChildProcessWithoutNullStreams, private readonly timeoutMs: number) {
    const rl = readline.createInterface({ input: child.stdout });
    rl.on('line', (line) => this.handleLine(line));
    child.stderr.on('data', (chunk: Buffer) => {
      this.stderr += chunk.toString('utf8').slice(0, 4096);
    });
    child.on('error', (error) => this.rejectAll(error));
    child.on('exit', (code) => {
      if (this.pending.size > 0) {
        this.rejectAll(new Error(`process exited with code ${code}${this.stderr ? `; stderr: ${this.stderr.trim()}` : ''}`));
      }
    });
  }

  request(method: string, params: unknown): Promise<RpcResponse> {
    const id = this.nextId++;
    this.write({ jsonrpc: '2.0', id, method, params });
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method} timed out after ${this.timeoutMs}ms${this.stderr ? `; stderr: ${this.stderr.trim()}` : ''}`));
      }, this.timeoutMs);
      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          if (value.error) {
            reject(new Error(`${method} returned JSON-RPC error ${value.error.code}: ${value.error.message}`));
            return;
          }
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        }
      });
    });
  }

  notify(method: string, params: unknown): void {
    this.write({ jsonrpc: '2.0', method, params });
  }

  close(): void {
    this.child.stdin.end();
  }

  private write(message: unknown): void {
    this.child.stdin.write(`${JSON.stringify(message)}\n`);
  }

  private handleLine(line: string): void {
    let message: RpcResponse | undefined;
    try {
      message = JSON.parse(line) as RpcResponse;
    } catch {
      return;
    }

    if (typeof message.id !== 'number') return;
    const pending = this.pending.get(message.id);
    if (!pending) return;
    this.pending.delete(message.id);
    pending.resolve(message);
  }

  private rejectAll(error: Error): void {
    for (const pending of this.pending.values()) {
      pending.reject(error);
    }
    this.pending.clear();
  }
}

function normalizeTools(value: unknown): ToolDefinition[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((tool): tool is Record<string, unknown> => typeof tool === 'object' && tool !== null && typeof tool.name === 'string')
    .map((tool) => ({
      name: String(tool.name),
      description: typeof tool.description === 'string' ? tool.description : undefined,
      inputSchema: tool.inputSchema
    }));
}

function failedResult(server: McpServerConfig, id: string, title: string, recommendation: string): ServerProbeResult {
  return {
    id: server.id,
    sourceFile: server.sourceFile,
    status: 'fail',
    tools: [],
    findings: [
      {
        id,
        severity: 'fail',
        serverId: server.id,
        sourceFile: server.sourceFile,
        title,
        message: `${server.id}: ${title}`,
        recommendation
      }
    ]
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
