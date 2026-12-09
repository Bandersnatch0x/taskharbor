# TaskHarbor 术语表

本表只描述已有领域含义，不增加功能或变更协议。设计目标与当前能力分别以 [产品设计](docs/DESIGN.md) 和 [README](README.md) 为准。

| Term | 定义 | 依据 |
| --- | --- | --- |
| Todo | 插件拥有的待办记录。`id` 跨列表保持不变，正文、期限和完成状态属于用户。不是 Orca Orchestration Task。 | [领域参考](docs/DOMAIN.md) |
| List | 插件内的待办列表。每个 Todo 属于一个 List；缺少 `list` 表示 `default`。不是 Project。 | [领域参考](docs/DOMAIN.md) |
| Scope | 列表查询的位置范围，可选择全部、当前工作区、Project、Workspace 或未绑定。当前工作区身份不可核实时不退回全部。 | [产品设计](docs/DESIGN.md#侧边栏与主操作) |
| Review | 当前 Agent 轮次结果的人工验收，可通过并完成或标记需要修改。日报与周报的“回顾”是独立的活动统计用途。 | [产品设计](docs/DESIGN.md#侧边栏与主操作)、[产品规划](docs/PRODUCT-PLAN.md#c-日报与周报-v1) |
| Launch | 经预览与明确确认后，在已核实目标启动新 Agent 对话的一次操作。启动结果可为未知，启动成功不等于 Todo 完成。 | [产品设计](docs/DESIGN.md#新建-agent-对话)、[架构](docs/ARCHITECTURE.md) |
| Binding | Todo 对 Project 或 Workspace 的显式引用。每条 Todo 最多一个当前绑定，名称或路径不能代替身份。 | [领域参考](docs/DOMAIN.md) |
| Project | Orca 拥有的项目，身份为 `(hostId, projectId)`，种类为 `git` 或 `folder`。 | [领域参考](docs/DOMAIN.md) |
| Workspace | Orca 中可实际打开的位置，身份为 `(hostId, projectId, workspaceId)`。Worktree 是其中一种 Git 检出位置。 | [领域参考](docs/DOMAIN.md) |
| Activity | 插件实际观察到的任务变化记录，保存时间、操作者、当时名称与目标及可核实轮次。不从导入的完成时间虚构历史。 | [产品设计](docs/DESIGN.md#数据权限与兼容) |
| Archive | Todo 的归档状态，保留正文和绑定，不再参与开放任务计数和提醒。不删除宿主工作区或 Agent 会话。 | [产品设计](docs/DESIGN.md#侧边栏与主操作)、[领域参考](docs/DOMAIN.md) |
| Preserved record | 无法解码为 Todo 的原始记录，保留原文且不参与任务操作。完整 JSON v2 备份通过独立 `preserved` 数组导出和恢复。 | [备份规则](docs/DESIGN.md#数据权限与兼容) |

未发现本表与现有领域定义之间的冲突。不将尚未交付的设计目标写成实现承诺。
