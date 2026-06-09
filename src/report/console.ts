import type { CheckResult, FindingSeverity } from '../core/types.js';

export function renderConsole(result: CheckResult): string {
  const lines = [
    'MCP Flightcheck',
    `Status: ${result.status}`,
    `Configs: ${result.summary.configs}`,
    `Servers: ${result.summary.servers}`,
    `Healthy: ${result.summary.ok}`,
    `Warnings: ${result.summary.warned}`,
    `Failed: ${result.summary.failed}`,
    `Skipped: ${result.summary.skipped}`,
    `Tools: ${result.summary.tools}`,
    `Findings: ${result.summary.findings}`
  ];

  for (const server of result.servers) {
    lines.push('');
    lines.push(`${statusIcon(server.status)} ${server.id} (${server.status})`);
    if (server.serverInfo?.name) {
      lines.push(`  server: ${server.serverInfo.name}${server.serverInfo.version ? `@${server.serverInfo.version}` : ''}`);
    }
    if (server.tools.length > 0) {
      lines.push(`  tools: ${server.tools.map((tool) => tool.name).join(', ')}`);
    }
    for (const finding of server.findings) {
      lines.push(`  ${severityLabel(finding.severity)} ${finding.title}`);
      lines.push(`    ${finding.message}`);
      lines.push(`    fix: ${finding.recommendation}`);
    }
  }

  const driftFindings = result.findings.filter((finding) => !finding.sourceFile);
  if (driftFindings.length > 0) {
    lines.push('');
    lines.push('Lockfile drift');
    for (const finding of driftFindings) {
      lines.push(`  ${severityLabel(finding.severity)} ${finding.message}`);
    }
  }

  return `${lines.join('\n')}\n`;
}

function statusIcon(status: string): string {
  if (status === 'ok') return '[ok]';
  if (status === 'warn') return '[warn]';
  if (status === 'skipped') return '[skip]';
  return '[fail]';
}

function severityLabel(severity: FindingSeverity): string {
  return severity.toUpperCase();
}
