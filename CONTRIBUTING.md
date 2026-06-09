# Contributing / 贡献指南

## English

Thank you for helping improve `mcp-flightcheck`.

Good first contributions:

- add real-world MCP config fixtures
- improve transport support
- add clearer remediation messages
- add report formats for CI systems
- document agent-specific setup patterns

Development:

```bash
npm install
npm run check
```

Please keep new behavior covered by tests. The CLI is meant to be deterministic, local-first, and safe to run in CI.

## 简体中文

感谢你帮助改进 `mcp-flightcheck`。

适合开始贡献的方向：

- 增加真实 MCP 配置 fixture
- 改进 transport 支持
- 增加更清晰的修复建议
- 增加适合 CI 系统的报告格式
- 补充不同 agent 的配置模式文档

开发命令：

```bash
npm install
npm run check
```

新增行为请配套测试。这个 CLI 的目标是确定性、本地优先，并且适合在 CI 中安全运行。
