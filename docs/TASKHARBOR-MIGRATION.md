# TaskHarbor 迁移

插件和面板 ID 为 `taskharbor`，命令为 `taskharbor.open`、`taskharbor.quickAdd`、`taskharbor.summary`。新备份格式为 `taskharbor`，分片为 `taskharbor.collection`，回顾导出为 `taskharbor-review`。

旧插件数据不会自动出现。仍支持旧 `simple-todo` v1/v2 备份读取，旧分片只作读取兼容；不注册旧命令、skill 或 inbox。用户内容不自动改名。

1. 从旧插件导出完整 JSON，保留原文件。
2. 停用仍启用的旧插件，保留原安装、数据和备份。两个身份使用相同快捷键，同时启用会导致 TaskHarbor 激活失败；停用也可避免重复提醒。
3. 安装经检查的 TaskHarbor 运行包，核对身份与权限，并确认运行状态。
4. 导入 JSON，检查任务、列表、活动和启动历史，保留原备份。

不要复制或修改个人插件存储目录。导入历史不能恢复执行；不会自动启动 Agent。草稿、设置、语言和通知状态不含在备份中，需重新配置。远端收件箱不自动同步。

见 [架构](ARCHITECTURE.md) 与 [宿主验收](HOST-ACCEPTANCE.md)。
