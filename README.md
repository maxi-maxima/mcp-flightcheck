<div align="center">

# MCP Flightcheck

**A CI-friendly live contract checker and drift detector for MCP servers.**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-brightgreen)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![MCP](https://img.shields.io/badge/MCP-live%20checks-blue)](https://modelcontextprotocol.io)

[简体中文](README.zh-CN.md)

</div>

AI coding agents increasingly depend on MCP servers. The risky moment is not only "is my config safe?" It is also:

- will the server command start from the same shell CI uses?
- are required environment variables actually present?
- does the server complete the MCP `initialize` handshake?
- did `tools/list` suddenly add, remove, or change a tool schema?
- can I catch that drift before a teammate's agent sees it?

`mcp-flightcheck` turns those questions into a local, deterministic CLI check.

No API keys required. No model calls. No telemetry.

## 30 Second Demo

```bash
npx mcp-flightcheck demo
```

Example output:

```text
MCP Flightcheck
Status: FAIL
Configs: 1
Servers: 2
Healthy: 1
Failed: 1
Tools: 1
Findings: 1
```

The demo writes:

- `reports/mcp-flightcheck.json`
- `reports/mcp-flightcheck.md`

The demo includes one healthy fake MCP server and one intentionally broken server, so you can see both sides of the report.

## Check A Workspace

```bash
npx mcp-flightcheck check .
```

Useful variants:

```bash
# Static config checks only
npx mcp-flightcheck check . --no-live

# Write reports
npx mcp-flightcheck check . --out reports

# Print machine-readable output
npx mcp-flightcheck check . --json

# Create or refresh the tool-surface lockfile
npx mcp-flightcheck check . --update-lockfile
```

Exit codes:

- `0`: pass or warning-only result
- `1`: at least one failing finding
- `2`: CLI/runtime error

## What It Checks

| Check | Why it matters |
| --- | --- |
| Config discovery | Finds `.mcp.json`, `mcp.json`, `.vscode/mcp.json`, `.cursor/mcp.json`, and `*.mcp.json`. |
| Command availability | Catches MCP servers that work on one machine but not in CI or a teammate's shell. |
| Environment references | Reports missing `${ENV_VAR}` references without printing secret values. |
| Stdio handshake | Runs MCP `initialize` and `tools/list` against stdio servers. |
| Tool drift | Stores hashed tool descriptions and input schemas in `mcp-flightcheck.lock.json`. |
| Reports | Writes JSON and Markdown output for CI artifacts and pull-request review. |

## Lockfile Drift

Generate the first lockfile:

```bash
npx mcp-flightcheck check . --update-lockfile
```

Commit `mcp-flightcheck.lock.json`.

On later runs, `mcp-flightcheck` compares the live tool surface against the lockfile and reports:

- added MCP servers
- removed MCP servers
- added tools
- removed tools
- changed tool descriptions or input schemas

If the change is expected, run `--update-lockfile` and commit the lockfile change in the same pull request.

## GitHub Action

Copy `templates/github-action.yml` to `.github/workflows/mcp-flightcheck.yml`:

```yaml
- name: Run MCP Flightcheck
  run: npx mcp-flightcheck check . --out reports
```

## How This Differs From Nearby Tools

`mcp-flightcheck` is not a replacement for MCP Inspector. Inspector is great for interactive debugging.

It is also not a prompt-injection scanner or an agent-context budget tool. Those are useful, but they answer different questions.

`mcp-flightcheck` is for the boring failure that breaks real teams: "this MCP server looked fine in someone's editor, but it does not start, handshake, or expose the same tools in CI."

## Supported Config Shapes

Claude/Cursor style:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "."],
      "env": {
        "EXAMPLE_TOKEN": "${EXAMPLE_TOKEN}"
      }
    }
  }
}
```

VS Code style:

```json
{
  "servers": {
    "github": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"]
    }
  }
}
```

## Current Scope

Version `0.1.0` live-checks stdio MCP servers. SSE and streamable HTTP entries are discovered and reported, but live transport probing is intentionally left for later versions.

This keeps the first release small and useful: most local developer MCP servers still use stdio, and stdio is the place where command, PATH, cwd, and environment drift hurt most.

## Development

```bash
npm install
npm run check
npm run dev -- demo
```

## Research Notes

This project was designed around current MCP adoption patterns:

- MCP defines a common protocol for connecting models and agents to external tools and data sources.
- The official MCP Inspector is interactive, which leaves room for a small CI-oriented checker.
- GitHub Copilot, VS Code, Cursor, Claude-style configs, and AGENTS.md-style agent guidance are making agent setup a repo-level surface.

See `docs/research.md` for the source links used while scoping the project.

## License

MIT
