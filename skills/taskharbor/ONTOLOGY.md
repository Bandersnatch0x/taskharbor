# TaskHarbor 的对象和操作权限

这是仓库里的领域参考，不是调用外部工具的许可。用户在侧边栏手动创建 Todo。Agent 通过 inbox 仅能追加文本；`@name` 是显示标签，不是绑定指令。自动安装的 TaskHarbor `SKILL.md` 描述这个追加入口，不能据此读取、修改或删除用户已有待办。

## 谁拥有哪条事实

| 对象 | 所有者 | 身份或含义 |
| --- | --- | --- |
| Todo | 插件 | `Todo.id` 跨列表保持不变。正文、优先级、标签、期限、完成状态属于用户。不是 Orca Orchestration Task。 |
| List | 插件 | 一个 Todo 属于一个待办列表。缺少 `list` 表示 `default`；待办列表不是 Project。 |
| Project | Orca | `project.list` 的行。身份为 `(hostId, projectId)`，其中 `projectId` 来自行的 `id`。种类是 `git` 或 `folder`。显示名和路径可变。 |
| Workspace | Orca | 可实际打开的位置。身份按 `(hostId, projectId, workspaceId)` 比对，`workspaceId` 来自 `workspace.list` 的 `id`。只有行上的 `projectId` 和主机都匹配时才认作某 Project 的子项。 |
| Worktree | Orca | `Workspace.kind = worktree`，表示一个 Git 检出。分支名不是身份。`kind = folder` 是文件夹工作区，不要求分支。 |
| Binding | 插件 | 某个 Todo 对 Project 或 Workspace 的显式引用。每条 Todo 最多有一个当前绑定。绑定被移除或离线不影响正文所有权。 |
| Deadline / Reminder | 插件 | 截止点规定何时逾期；提醒规定何时通知。稍后提醒不能移动截止点。`due` 的旧值仅表示本地日历日期。 |
| Agent session / Terminal | Orca | 一次启动产生的新会话或终端。只关联宿主回执明确给出的标识；`terminalId`、`sessionId`、`operationId` 的用途不同。 |
| Agent 活动关联 | 插件 | 从 Todo 指向某次启动时的目标及回执。不能把工作区内所有活跃 Agent 都视为处理该待办。 |

## 身份规则

- `Todo.project` 可能只是人手填的项目名。无绑定就是无绑定。不能用名称、当前目录、分支、路径前缀或第一个候选推算 ID。
- `hostId` 是 Host API 的主机标识。CLI `environmentId` 是配对运行环境的标识。二者不是等价字符串；未知或 `null` 都不代表 `local`。
- 身份比较按字段精确匹配。两个主机即使有相同的 Project ID、Workspace ID 和目录，也不能互相替代。显示快照可以过期，不授权启动或删除。
- 一个 Project 可没有任何 Workspace。最后一个 Worktree 移除、`hidden`、主机离线、没有读取能力、列表截断，均不能独自证明 Project 已删除。
- `workspace.removed` 是事后事件；新版的 `workspaceListId` 对应清单中的 `id`。只有 `workspaceId` 或路径时，不假定它就是持久绑定键。重复事件不应重复清理。

## 状态互相独立

| 观察 | 可以断言 | 不能断言 |
| --- | --- | --- |
| 新会话已启动 | 目标收到一次启动请求，回执指向实际结果 | 原会话已更新，或 Todo 已完成 |
| Agent 当前空闲、已结束或终端不在清单中 | 记录当前可证明的活动状态或“未知” | Todo 已完成，或 Worktree 已被删除 |
| Todo 已完成、归档或被删除 | 不再对它发截止提醒 | 应关闭会话或删除工作区 |
| 绑定未找到，但目录快照不完整 | 需要重新核实 | 可以改绑同名对象或级联删除 |
| 已证实目标移除 | 停止使用旧绑定，将受影响项列给用户 | 可以永久删除正文，或撤销时重建 Project |

## 一个反例

本机和 `ssh:build` 都有 `projectId = p1`，工作区 ID 都叫 `p1::/srv/web`。Todo 选择了 `ssh:build`，随后远端断线。本机行仍可见，名称和路径也相同。正确的结果是“远端目标暂不可用”，而不是从本机启动、向活跃终端发消息或删除待办。

交互规则和验收用例见[产品设计](../../docs/DESIGN.md)。
