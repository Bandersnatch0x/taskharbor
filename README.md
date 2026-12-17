<p align="center"><img src="assets/taskharbor-icon.svg" width="80" alt="TaskHarbor" /></p>

<h1 align="center">TaskHarbor</h1>
<p align="center"><strong>把任务放回正确的工作区，把 Agent 结果交给人验收。</strong></p>
<p align="center">Orca 本地任务插件 · 中文 / English · MIT</p>
<p align="center">
  <img alt="TaskHarbor v0.0.6-preview" src="https://img.shields.io/badge/version-v0.0.6--preview-365f50?style=flat-square" />
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-365f50?style=flat-square" /></a>
  <a href="docs/README.md"><img alt="Documentation" src="https://img.shields.io/badge/docs-guide-365f50?style=flat-square" /></a>
</p>

TaskHarbor 在 Orca 侧边栏管理任务、工作区、期限和 Agent 结果。开始前可预览目标和提示词，再启动新对话；任务、活动与备份保存在本机。

![TaskHarbor 任务与人工验收](assets/taskharbor-panel.png)

> **0.0.6 发布候选。** 当前已发布版本为 0.0.5。截图使用隔离视觉夹具和虚构数据。生成方式和图片指纹见[截图回执](docs/SCREENSHOT-RECEIPT.json)。

## 功能

| 工作 | 能力 |
| --- | --- |
| 记录和整理 | Markdown 正文、检查清单、优先级、标签、多列表、日期或精确期限 |
| 绑定和执行 | 绑定 Project 与 Workspace，核对主机、目录和提示词后启动新 Agent 对话 |
| 提醒和验收 | 提前与到期提醒、稍后提醒、免打扰；Agent 结束、等待验收和任务完成分别记录 |
| 回顾和恢复 | 月历、活动日报/周报、Markdown 与 JSON 导出、备份、导入和失败恢复 |

从 Orca 命令面板可直达今天到期的任务、待验收队列和回顾。重复旧任务 ID 阻止普通完整备份时，可保存救援备份，并在空台账中确认恢复。

0.0.6 在新增弹窗中提供「快速录入」。输入 `修复登录跳转 明天18:00 #bug !高 提前15m`，编辑预览后确认创建。列表、项目和工作区候选需手动选择。估时标记如 `~2h` 保留在任务文字中并显示提示。语法和字段规则见[交互设计](docs/DESIGN.md#快速录入)。

底部状态栏显示 **TaskHarbor**：空列表显示 Ready，开放任务显示计数；待验收、紧急、临近期限、逾期有文字提示。读取失败显示 Unavailable。点击打开任务面板。

<details>
<summary>日历与回顾</summary>

![TaskHarbor 月历](assets/taskharbor-calendar.png)

![TaskHarbor 回顾](assets/taskharbor-review.png)

月历按截止日期展示；回顾报告根据本机保存的活动生成，不推测工时或 Agent 摘要。插件不提供云同步、ICS 或自动发送日报；Automation 尚未交付。
</details>

## 安装与开始

插件清单声明 **Orca ≥ 1.4.248**。运行以下命令可安装最新已发布版本。

```powershell
orca plugin install Bandersnatch0x/taskharbor
```

Orca 会显示所需权限。确认来源和权限后按宿主提示批准。首次自动索引可能延迟，可查看[插件索引状态](https://www.onorca.dev/plugins/Bandersnatch0x/taskharbor)。

如需从本地安装，解压 `taskharbor-plugin.zip`，再运行以下命令。已发布版本的运行包可在发行页下载。[发行附件](https://github.com/Bandersnatch0x/taskharbor/releases)

```powershell
orca plugin check ./taskharbor-plugin
orca plugin install ./taskharbor-plugin
```

在 Orca 插件列表启用并打开 TaskHarbor。点击「添加」或按 **Ctrl / ⌘ + Alt + /** 打开新增表单。使用 0.0.6 本地候选时，可切换到「快速录入」。安装身份以 Orca 回执为准。

新插件使用独立存储；按[迁移说明](docs/TASKHARBOR-MIGRATION.md)导入旧数据前，先导出备份。

## 数据与权限

- 完整 JSON v2 包含任务、列表、活动和启动历史，支持旧 v1/v2；设置、草稿和通知投递状态不在备份内。
- 写入失败恢复、分块备份、条件撤销和导入去重；未知启动结果不会自动重复启动。导入历史不能恢复执行。
- Agent inbox 为 `~/.taskharbor/inbox.md`，成功保存后才确认消费。
- Agent skill 为 opt-in，**默认关闭**。只有在插件设置中开启 **Let agents add to-dos**（`agentSkill`）后，才会写入 `~/.agents/skills/taskharbor/SKILL.md`；若 `~/.claude/skills` 已存在，还会在 `~/.claude/skills/taskharbor` 建立指向该 skill 目录的目录符号链接（Windows 也使用符号链接，不使用 junction）。
- 关闭该设置会移除插件自己创建且内容仍匹配所有权回执的 skill 与链接。用户自行安装或修改过的同名 skill 不会被覆盖或删除。卸载 Orca 插件不会自动删除插件存储之外的文件，**卸载前应先关闭该设置**。
- 使用本机存储、设置、工作区读取/定位、Agent 读取/新建和通知权限。CLI 以当前用户身份运行；远端环境需要已有配对。
- 不提供云同步、工时统计、ICS 或自动发送日报。

## 开发

需要 Node.js ≥ 22.12、npm、TypeScript 5.9、Python ≥ 3.11、Playwright 和 Orca CLI。

```powershell
npm ci --ignore-scripts
python -m pip install playwright==1.63.0
python -m playwright install chromium
orca plugin types .
orca plugin check .
python -B scripts/verify-project.py
python -B scripts/package-release.py
```

TypeScript 编译器需可通过 `tsc` 调用。Orca CLI 不在 PATH 时，设置 `ORCA_CLI_COMMAND` 指向本机可执行文件。构建和完整日志写入本地忽略目录；发布脚本生成干净源码包与运行包。

[产品边界](PRODUCT.md) · [架构](docs/ARCHITECTURE.md) · [验证](docs/VERIFICATION.md) · [发布](docs/RELEASE.md) · [文档索引](docs/README.md)

## 来源与许可

TaskHarbor 按 [MIT 许可](LICENSE)分发。上游来源和 Orca、React、Radix、Tailwind CSS 与 Geist 的完整声明见[第三方归属](docs/THIRD-PARTY-NOTICES.md)。TaskHarbor 独立维护，不代表 Orca 官方发行。

## 致谢

感谢 Celal Savur 提供最初的开源任务插件基础 [simple-todo](https://github.com/csavur/simple-todo)，感谢 Orca / Lovecast 的插件平台、React 与 Radix 的交互基础、Tailwind CSS 和 Geist 字体。各项目来源及完整许可见[第三方归属](docs/THIRD-PARTY-NOTICES.md)。独立维护与发布不改变已有代码的版权归属。
