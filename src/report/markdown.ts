import type { CheckResult } from '../core/types.js';

export function renderMarkdown(result: CheckResult): string {
  const lines = [
    '# MCP Flightcheck Report',
    '',
    `Status: **${result.status}**`,
    '',
    '| Metric | Value |',
    '| --- | ---: |',
    `| Configs | ${result.summary.configs} |`,
    `| Servers | ${result.summary.servers} |`,
    `| Healthy | ${result.summary.ok} |`,
    `| Warnings | ${result.summary.warned} |`,
    `| Failed | ${result.summary.failed} |`,
    `| Skipped | ${result.summary.skipped} |`,
    `| Tools | ${result.summary.tools} |`,
    `| Findings | ${result.summary.findings} |`,
    '',
    '## Servers',
    ''
  ];

  for (const server of result.servers) {
    lines.push(`### ${server.id}`);
    lines.push('');
    lines.push(`- Status: ${server.status}`);
    lines.push(`- Source: ${server.sourceFile}`);
    if (server.serverInfo?.name) {
      lines.push(`- Server: ${server.serverInfo.name}${server.serverInfo.version ? `@${server.serverInfo.version}` : ''}`);
    }
    lines.push(`- Tools: ${server.tools.length === 0 ? 'none' : server.tools.map((tool) => tool.name).join(', ')}`);
    if (server.findings.length > 0) {
      lines.push('');
      lines.push('| Severity | Finding | Recommendation |');
      lines.push('| --- | --- | --- |');
      for (const finding of server.findings) {
        lines.push(`| ${finding.severity} | ${escapeMd(finding.message)} | ${escapeMd(finding.recommendation)} |`);
      }
    }
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

function escapeMd(value: string): string {
  return value.replaceAll('|', '\\|');
}
