# Research Notes / 调研说明

## English

The project direction was chosen after checking the local repository inventory and current MCP/tooling signals.

Local non-duplication findings:

- `E:\Projects\开源前10\mcp-fire-drill` already covers local-first MCP and AI-agent security drills.
- `E:\Projects\开源前10-1` already contains `context-cal`, a context budget auditor for agent instructions and MCP menus.
- Existing local projects also cover proxy/admin tooling, video generation, novel generation, and competition demos.

So `mcp-flightcheck` deliberately targets a different gap: live startup, handshake, `tools/list`, and tool-surface drift checks for MCP servers.

Research sources used while scoping:

- Model Context Protocol official site: https://modelcontextprotocol.io/
- MCP specification and concepts: https://modelcontextprotocol.io/docs/
- MCP Inspector repository: https://github.com/modelcontextprotocol/inspector
- GitHub Copilot MCP and custom instructions documentation: https://docs.github.com/en/copilot
- VS Code MCP server documentation: https://code.visualstudio.com/docs/copilot/chat/mcp-servers
- AGENTS.md open format: https://agents.md/

Design conclusion:

Interactive MCP debugging exists, but teams still need a small command that can run in CI, fail predictably, write artifacts, and detect contract drift. That is the niche for this first release.

## 简体中文

项目方向是在检查本机已有仓库和当前 MCP/agent 工具趋势后确定的。

本机去重结论：

- `E:\Projects\开源前10\mcp-fire-drill` 已经覆盖本地优先的 MCP 与 AI-agent 安全演练。
- `E:\Projects\开源前10-1` 已经有 `context-cal`，用于 agent instructions 和 MCP 菜单的上下文预算审计。
- 其他已有项目还覆盖了代理/后台、视频生成、小说生成、比赛演示等方向。

所以 `mcp-flightcheck` 故意选择了另一个空白点：对 MCP server 做 live 启动、握手、`tools/list` 和工具面漂移检测。

调研时使用的来源：

- Model Context Protocol 官方站点：https://modelcontextprotocol.io/
- MCP 规范与概念文档：https://modelcontextprotocol.io/docs/
- MCP Inspector 仓库：https://github.com/modelcontextprotocol/inspector
- GitHub Copilot MCP 与 custom instructions 文档：https://docs.github.com/en/copilot
- VS Code MCP server 文档：https://code.visualstudio.com/docs/copilot/chat/mcp-servers
- AGENTS.md 开放格式：https://agents.md/

设计结论：

交互式 MCP 调试工具已经存在，但团队仍然需要一个能在 CI 里运行、可预测失败、写出 artifact、并检测工具 contract 漂移的小命令。这就是第一版的定位。
