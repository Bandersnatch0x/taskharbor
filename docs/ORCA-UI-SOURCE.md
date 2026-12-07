# Orca 控件适配来源

TaskHarbor 使用 React 19、Radix Dialog 和 Tailwind 4；Vite 构建本地文件，不从运行时CDN加载。单个 React 根持有导航、搜索、列表、任务卡、活动、提醒、回顾工具栏和新增/编辑/启动弹窗。日历网格、回顾来源、目标诊断及 Markdown 正文仍使用局部 HTML 区域，复用本项目已有领域规则。本次没有迁移为 Orca `ui: components`，该目录缺少现有日期、月历和弹窗交互。

Orca 底部状态栏由 `src/worker/status-bar.ts` 管理读取后的摘要、下一个期限边界、定时刷新、重复结果抑制及错误提示；worker 只装配台账读取与宿主 `statusBar.update`。项目操作图标为手绘 SVG，不依赖图标包或运行期生成器。

参考 Orca 源码快照中的以下文件：

- `src/renderer/src/components/ui/{button,input,textarea,dialog}.tsx`：控件尺寸、边框、focus/disabled/invalid和弹窗职责。
- `src/renderer/src/components/ui/use-overlay-focus-scope.ts`：浮层焦点归属。TaskHarbor只在自身document内使用Radix，不接宿主私有store。
- `src/shared/plugins/frames/plugin-panel-design-tokens.ts`：公开面板令牌；Tailwind映射为`--orca-*`，随宿主主题更新。

参考快照没有git元数据，不能声称与安装宿主同版本。没有复制Orca私有翻译、Electron或宿主状态管理依赖；表单文本继续使用本项目i18n，草稿和业务校验仍由TaskForm持有。

公开交叉核对曾固定 Orca `main` 的 commit `b4c71ee15cd04c658ba03f01bb1090edea63a579`，并读取该提交的 LICENSE、Plugin Host API、`button.tsx` 与 `dialog.tsx`。这只能确认该查询版本的公开资料；本地参考快照没有 Git 元数据，不能据此推断其版本与当前安装宿主一致。实际兼容性按[宿主验收](HOST-ACCEPTANCE.md)核对。

React保持控件DOM身份；Radix负责循环焦点/关闭生命周期，原生dialog负责模态阻隔。错误提示在弹窗内稳定挂载，IME Escape不能关闭，Slash Escape优先退出菜单，忙碌时拒绝关闭。浏览器专项包含框架外宿主按钮，不能用顶层页面通过代替框架内焦点验证。

面板状态、订阅与销毁由 `startPanel(host)` 实例负责；同页实例不共用业务状态。表单会话以 opening 和内容版本接纳保存回执，文本助手持有每字段输入前值和选区。局部 HTML 只在实际内容变化时替换；正文仅允许本项目 link/box 动作。主入口不再使用区域 innerHTML 重绘、document 任意点击委托或第二弹窗 React 根。原平台剪贴板降级和短文件名处理继续登记为沿用的惯用操作，不计为独立重建的成果；适用归属仍保留。

共享控件的外观由 `panel/panel.css` 负责；React 字段和按钮不再同时附加尺寸、背景、边框、圆角和焦点 Tailwind 类。Tailwind 的主题适配继续保留，用于宿主令牌接入；业务布局、模态滚动、字段状态和焦点由共享 CSS 单点定义。任务卡改用三轨 Grid，原生 checkbox 替代旧内嵌勾选 SVG。日历与回顾等后加功能保留自身布局。此处记录实现变化，不以行数或选择器变化证明原创性。

## 面板信息与交互

任务卡模型按状态、关联文字和审计信息提供事实；组件使用具名原生 progress 呈现 checklist，不再输出嵌套宽度条。卡片主操作与次级菜单共享资格规则，次级菜单排除已经显示的主操作。列表菜单仅切换与管理，文件操作集中在 utility bar。空态原因由共享查询层给出；组件呈现对应说明。浮层和触发器通过实际 DOM 引用注册保护，正文双击命中不再沿用卡片级选择器排除配方。以上是信息组织与行为边界调整，兼容语义及适用来源归属继续保留。

## 图标资源

TaskHarbor 品牌图标与界面 30 个操作图标由本项目绘制，分别位于 `assets/` 与 `src/ui/icons.ts`。界面图标使用 24 单位线框网格，直接输出装饰 SVG，无额外图标依赖、生成步骤或网络资源。此声明仅针对这些资产，其余界面实现的来源剥离另见 [进度](SOURCE-SEPARATION.md)。

基础图形不以坐标差异证明原创；候选中原样保留及等价表达的 5 个图标经独立评审后重新绘制。原生测试核验装饰语义和属性转义，Chromium 验证全部图标可绘制、无路径解析错误，并用故意损坏的路径确认检查会报错。

## 菜单键盘导航

任务菜单和筛选菜单使用原生 button 的焦点与禁用语义；控制器只收集可用菜单按钮，`menu-focus.ts` 将 Home、End、ArrowUp、ArrowDown 映射到菜单索引。空菜单不会尝试聚焦不存在的按钮，焦点暂时位于非菜单项时方向键从相应边界开始。Escape 的关闭和触发器回焦仍由现有菜单生命周期处理。该逻辑沿用通用循环选择行为；这里记录局部所有权和生产浏览器验证，不宣称原创算法或 Orca 宿主已安装复验。

## 构建与测试

`npm ci --ignore-scripts` 安装锁定依赖，`npm run build` 生成 `panel/build/app.js` 与 `controls.css`。安装包必须包含这些运行文件；不要包含开发依赖或测试夹具。更改源码后先构建再打开开发面板；旧的直接加载main.ts入口已移除。

`python -B scripts/verify-project.py` 在原六项检查前构建。Orca原生测试加载器拒绝npm裸导入，因此构建同时生成同一React控件的静态渲染测试bundle及声明；该测试夹具不属于运行安装包。测试断言检查真实控件内容和禁用语义，浏览器验证生产bundle的实际DOM。`use client` 构建提示来自Radix面向多环境的声明；这里全部为客户端，完整提示保留在构建日志。

## Orca 来源许可

MIT License

Copyright (c) 2026 Lovecast Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
