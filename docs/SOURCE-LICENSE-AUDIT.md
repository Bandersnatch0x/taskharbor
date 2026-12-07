# 来源与许可证核对

此页说明已知来源、分发声明和待完成的核对。工程清单或许可证扫描通过，不代表新增内容的作者身份、原创性或分发权已获法律批准。

## 已知来源与声明

| 对象 | 当前说明 |
| --- | --- |
| 初始任务插件实现 | 来源为 Celal Savur 的 Simple Todo。根 [LICENSE](../LICENSE) 保留上游 MIT 全文，见[第三方归属](THIRD-PARTY-NOTICES.md)。 |
| TaskHarbor 扩展 | 当前代码与旧实现存在继承、适配和新增边界。文件名、目录、差异或测试不能单独证明作者身份。 |
| Orca 控件与接口 | Orca 来源和 Lovecast Inc. MIT 声明见 [ORCA-UI-SOURCE.md](ORCA-UI-SOURCE.md)。真实宿主兼容性另由[宿主验收](HOST-ACCEPTANCE.md)验证。 |
| React、Radix 与运行依赖 | 构建生成的 `panel/build/dependencies.json` 与 `panel/build/LICENSES.txt` 列出实际 bundle 依赖及许可正文。缺少许可会使构建失败。 |
| Tailwind CSS 与开发工具 | 锁文件记录项目依赖。未进入运行 bundle 的构建工具不作为运行依赖声明。 |
| Geist 字体 | 字体随附 [SIL Open Font License](../panel/fonts/OFL.txt)。随字体保留的版权署名与许可正文见该文件。 |
| 品牌与操作图标 | 项目保留现有绘制记录；这些记录不替代作者授权或法律原创性结论。 |
| 产品截图 | 使用隔离视觉夹具和虚构数据生成。[公开截图回执](SCREENSHOT-RECEIPT.json)记录来源、生成方式、合成数据声明和三图指纹；完整输入、渲染日志与机器环境仅留本地。 |

## 当前候选的核对要求

既有的本地来源审计只适用于它记录的文件快照，不自动批准 TaskHarbor v0.0.1。候选归档必须重新校验实际成员、锁定依赖、MIT 与 OFL 文本、bundle 依赖清单和成员 SHA-256。发行来源报告应随本机过程记录保留，不把机器路径或个人记录放进公开树。

## 尚待有权方确认

- 当前扩展、skill 和品牌资产的权利人及分发授权。
- TaskHarbor 品牌、`Bandersnatch0x` 发行方身份和完整第三方声明。
- Orca 本地参考快照与候选宿主版本的对应关系。

此页不构成法律意见。出现第三方签名或法律确认要求时，发布必须暂停并记录待办。
