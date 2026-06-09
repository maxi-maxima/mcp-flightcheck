# Security / 安全说明

## English

`mcp-flightcheck` launches configured stdio MCP servers during live checks. Review your MCP configuration before running it against untrusted repositories.

Current safety choices:

- Secret values are not printed in findings.
- Demo servers are local and fake.
- The CLI performs no model calls and sends no telemetry.
- Live checks can be disabled with `--no-live`.

Report vulnerabilities or risky behavior privately through the GitHub repository security channel when available.

## 简体中文

`mcp-flightcheck` 在 live check 时会启动配置中的 stdio MCP server。对不可信仓库运行前，请先审阅 MCP 配置。

当前安全设计：

- finding 中不会打印 secret 值。
- Demo server 是本地假的 server。
- CLI 不调用模型，也不发送遥测。
- 可以用 `--no-live` 关闭 live check。

如发现漏洞或危险行为，请优先通过 GitHub 仓库的 security channel 私下报告。
