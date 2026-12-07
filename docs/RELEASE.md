# 发布流程

发布对象使用 TaskHarbor v0.0.1。来源与许可核对、完整工程门禁、功能闭环评审、独立功能与界面审查、真实宿主验收和发行方确认均须绑定准确候选。全部通过且取得授权后，才可推送或发布；本地包不代表已公开或已进入 Orca 插件索引。

## 候选包

运行完整门禁后执行：

```powershell
python -B scripts/verify-project.py
python -B scripts/package-release.py
```

脚本在 `.scratch/release/` 下创建唯一的版本目录，包含：

- `taskharbor-plugin.zip`：可安装运行包。
- `taskharbor-source.zip`：源码、测试、长期文档和许可证。
- `SHA256SUMS.txt`：两个归档的 SHA-256。
- `inventory.json`：成员路径、字节数和 SHA-256。

脚本检查发布选集、路径、文件类型、旧品牌、链接和构建指纹；它不安装或上传文件。重新打包后应逐项核对清单、ZIP 成员、解压目录和校验值。

## 历史与公开文件

仓库外的可验证 bundle 保留发布前来源历史。公开仓库从已核验的候选树创建一个新的根提交，历史中只包含该提交和 v0.0.1 标签。公开树排除 `.agents/`、`AGENTS.md`、`CLAUDE.md`、`docs/agents/`、`.scratch/`、`.orca/`、缓存、个人审查与机器路径。长期产品和维护文档留在 `docs/`。

重写历史不改变代码来源。MIT 署名、上游致谢及 Orca、React、Radix、Geist 和实际随包依赖的声明必须保留。

## 宿主、身份和发布

按[宿主验收](HOST-ACCEPTANCE.md)安装准确候选，并保留可核验的实际交互证据。插件清单、`package.json`、lockfile、提交和 v0.0.1 标签必须使用相同版本。

确认发行方后，核对 origin 为 `Bandersnatch0x/taskharbor`。仅在所有发布门槛通过且远端为空时，创建公开仓库、推送新根提交和 v0.0.1 标签。已有共享历史时停止，不强推。

运行 `orca plugin release-entry . --json` 记录版本、提交和内容 hash；创建 GitHub Release 时附运行包、源码包与 `SHA256SUMS.txt`。设置 `orca-plugin` topic，不手工编辑社区生成的 catalog。仓库创建后可在设置中添加真实产品截图作为 social preview，遵循 [GitHub 的配置说明](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview)。不展示未测量的下载量、评分或兼容性指标。最后分别核对远端标签、Release、[TaskHarbor 索引状态](https://www.onorca.dev/plugins/Bandersnatch0x/taskharbor)和[社区状态记录](https://github.com/stablyai/orca-community-plugins/blob/main/status.json)。topic 已设置不代表索引已完成。

## 本地过程材料

完整运行日志、审查报告、历史 bundle、宿主截图和操作回执保存在仓库外或本机忽略目录。它们不进入公开树。报告必须区分 passed、failed、blocked、unknown 与 not run。
