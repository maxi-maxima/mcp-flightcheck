<div align="center">

# MCP Flightcheck

**面向 CI 的 MCP 服务器 live contract 检查器与工具面漂移检测器。**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-brightgreen)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![MCP](https://img.shields.io/badge/MCP-live%20checks-blue)](https://modelcontextprotocol.io)

[English](README.md)

</div>

AI 编程代理越来越依赖 MCP 服务器。真正容易出问题的不只是“配置安不安全”，还有这些更日常的问题：

- 这个 server command 在 CI 使用的 shell 里能启动吗？
- 配置里引用的环境变量真的存在吗？
- server 能完成 MCP `initialize` 握手吗？
- `tools/list` 暴露的工具有没有突然新增、删除或改 schema？
- 能不能在队友的 agent 看到变化之前，就在 PR 里发现漂移？

`mcp-flightcheck` 把这些问题变成一个本地、确定性、适合 CI 的 CLI 检查。

不需要 API key。不调用模型。不收集遥测。

## 30 秒 Demo

```bash
npx mcp-flightcheck demo
```

示例输出：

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

Demo 会写出：

- `reports/mcp-flightcheck.json`
- `reports/mcp-flightcheck.md`

Demo 内置一个健康的假 MCP server 和一个故意损坏的 server，所以你能同时看到成功和失败报告。

## 检查工作区

```bash
npx mcp-flightcheck check .
```

常用变体：

```bash
# 只做静态配置检查
npx mcp-flightcheck check . --no-live

# 写出报告
npx mcp-flightcheck check . --out reports

# 输出 JSON
npx mcp-flightcheck check . --json

# 创建或刷新工具面 lockfile
npx mcp-flightcheck check . --update-lockfile
```

退出码：

- `0`：通过，或只有 warning
- `1`：存在 fail 级发现
- `2`：CLI 或运行时错误

## 检查内容

| 检查 | 为什么重要 |
| --- | --- |
| 配置发现 | 查找 `.mcp.json`、`mcp.json`、`.vscode/mcp.json`、`.cursor/mcp.json` 和 `*.mcp.json`。 |
| 命令可用性 | 发现“某个人机器上能跑，但 CI 或队友 shell 里跑不了”的 MCP server。 |
| 环境变量引用 | 报告缺失的 `${ENV_VAR}`，但不会打印 secret 值。 |
| Stdio 握手 | 对 stdio server 执行 MCP `initialize` 和 `tools/list`。 |
| 工具面漂移 | 把工具描述和 input schema 的哈希写入 `mcp-flightcheck.lock.json`。 |
| 报告 | 写出 JSON 和 Markdown，方便 CI artifact 和 PR 审阅。 |

## Lockfile 漂移检测

生成第一版 lockfile：

```bash
npx mcp-flightcheck check . --update-lockfile
```

提交 `mcp-flightcheck.lock.json`。

之后每次运行时，`mcp-flightcheck` 会把 live tool surface 和 lockfile 对比，并报告：

- 新增 MCP server
- 删除 MCP server
- 新增 tool
- 删除 tool
- tool 描述或 input schema 变化

如果变化是预期内的，运行 `--update-lockfile`，并把 lockfile 改动放在同一个 PR 里提交。

## GitHub Action

把 `templates/github-action.yml` 复制到 `.github/workflows/mcp-flightcheck.yml`：

```yaml
- name: Run MCP Flightcheck
  run: npx mcp-flightcheck check . --out reports
```

## 和相邻工具有什么区别

`mcp-flightcheck` 不是 MCP Inspector 的替代品。Inspector 更适合交互式调试。

它也不是 prompt injection 扫描器，也不是 agent context 预算工具。这些工具有用，但回答的是不同问题。

`mcp-flightcheck` 专门解决一个很普通但很痛的问题：某个 MCP server 在编辑器里看起来没问题，但在 CI 里启动不了、握手失败，或者暴露的工具面已经变了。

## 支持的配置格式

Claude/Cursor 风格：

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

VS Code 风格：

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

## 当前范围

`0.1.0` 版本会 live-check stdio MCP servers。SSE 和 streamable HTTP 配置会被发现并报告，但不会做 live transport probing，这部分留给后续版本。

这个范围是故意收窄的：很多本地开发者 MCP server 仍然使用 stdio，而 command、PATH、cwd、环境变量漂移也最容易在 stdio server 上暴露。

## 开发

```bash
npm install
npm run check
npm run dev -- demo
```

## 调研说明

这个项目是根据当前 MCP 生态采用情况设计的：

- MCP 正在成为模型和 agent 连接外部工具、数据源的通用协议。
- 官方 MCP Inspector 偏交互式调试，因此仍然需要一个轻量的 CI 检查器。
- GitHub Copilot、VS Code、Cursor、Claude 风格 MCP 配置，以及 AGENTS.md 风格的 agent guidance，正在让 agent setup 变成仓库级工程表面。

调研来源见 `docs/research.md`。

## 许可证

MIT
