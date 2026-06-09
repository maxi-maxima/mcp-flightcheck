import { createHash } from 'node:crypto';
import type { Finding, FlightcheckLockfile, LockfileTool, ServerProbeResult, ToolDefinition } from './types.js';

export function fingerprintTool(tool: ToolDefinition): LockfileTool {
  const description = tool.description ?? '';
  const schema = tool.inputSchema ?? {};
  return {
    name: tool.name,
    descriptionHash: sha256(description),
    schemaHash: sha256(stableStringify(schema)),
    fullHash: sha256(stableStringify({ name: tool.name, description, inputSchema: schema }))
  };
}

export function createLockfileSnapshot(results: ServerProbeResult[]): FlightcheckLockfile {
  return {
    version: 1,
    servers: results
      .filter((result) => result.status === 'ok' || result.status === 'warn')
      .map((result) => ({
        id: result.id,
        sourceFile: result.sourceFile,
        serverInfo: result.serverInfo,
        tools: result.tools.map(fingerprintTool).sort((a, b) => a.name.localeCompare(b.name))
      }))
      .sort((a, b) => a.id.localeCompare(b.id))
  };
}

export function compareLockfile(previous: FlightcheckLockfile, current: FlightcheckLockfile): Finding[] {
  const findings: Finding[] = [];
  const previousServers = new Map(previous.servers.map((server) => [server.id, server]));
  const currentServers = new Map(current.servers.map((server) => [server.id, server]));

  for (const [serverId, oldServer] of previousServers) {
    const newServer = currentServers.get(serverId);
    if (!newServer) {
      findings.push(lockFinding('server-removed', 'fail', serverId, `MCP server ${serverId} is missing from the current check.`));
      continue;
    }

    const oldTools = new Map(oldServer.tools.map((tool) => [tool.name, tool]));
    const newTools = new Map(newServer.tools.map((tool) => [tool.name, tool]));

    for (const toolName of oldTools.keys()) {
      if (!newTools.has(toolName)) {
        findings.push(lockFinding('tool-removed', 'fail', serverId, `${serverId}.${toolName} was removed.`));
      }
    }

    for (const [toolName, tool] of newTools) {
      const oldTool = oldTools.get(toolName);
      if (!oldTool) {
        findings.push(lockFinding('tool-added', 'warn', serverId, `${serverId}.${toolName} was added.`));
      } else if (oldTool.fullHash !== tool.fullHash) {
        findings.push(lockFinding('tool-changed', 'warn', serverId, `${serverId}.${toolName} changed its description or input schema.`));
      }
    }
  }

  for (const serverId of currentServers.keys()) {
    if (!previousServers.has(serverId)) {
      findings.push(lockFinding('server-added', 'warn', serverId, `MCP server ${serverId} was added.`));
    }
  }

  return findings;
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${stableStringify(entryValue)}`).join(',')}}`;
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 16);
}

function lockFinding(id: string, severity: Finding['severity'], serverId: string, message: string): Finding {
  return {
    id,
    severity,
    serverId,
    title: 'MCP tool surface drift',
    message,
    recommendation: 'Review the changed tool surface. If it is expected, update mcp-flightcheck.lock.json in the same pull request.'
  };
}
