# dsh-calendar 工作台 / Workbench

日历主工作台，日期导航、月周议程切换与日程编辑分层更清楚。

Calendar workbench with clearer date navigation, views and event editing.

## 使用 / Use

更新插件并重启 DSH，在原生左侧栏打开工作台；没有固定时可在“更多”中找到。设置里的「日历」入口保留为工作台入口、可折叠的日历连接、时间与视图设置（显示时区、周视图起始小时）与可折叠的外观设置。侧栏排序和固定由 DSH 管理。

Update the plugin, restart DSH and open its native sidebar panel (or More if it is not pinned). The Calendar entry in Settings holds the workbench entry, a collapsible calendar connection, time & view settings (display timezone, week start hour) and collapsible appearance settings. DSH owns sidebar order and pinning.

界面跟随宿主中英文和深浅色，保留日程原文。工具栏左侧的日历按钮打开迷你月历，用于快速跳转日期；连接多个日历时，筛选按钮只列出日历名称，可逐个显示或隐藏。冲突状态在日历右下角显示。进入工作台先回放事件缓存，再后台刷新；前台每 60 秒自动刷新，切回窗口时补刷新，手动刷新保留；首次加载显示旋转提示。窄窗口中周网格可横向滚动。删除日程前需确认。

The UI follows the host language and theme and shows event text as entered. The calendar button at the start of the toolbar opens a mini calendar for quick date jumps; when the connection has multiple calendars, a filter button lists their names so each can be shown or hidden. Conflicts appear in the calendar footer. Events replay from cache on entry and refresh in the background every 60 seconds while visible, on window focus, and via the manual refresh button; first load uses a spinner. The week grid scrolls horizontally in narrow windows. Deleting an event requires confirmation.

工作台默认使用 **DSH 原生**布局，可在「设置 → 日历 → 外观」切换 DSH 原生、Arc 浮岛、Raycast 聚光和 Bento 卡片四种布局，以及 13 套设计风格、4 套事件配色与 8 套字体搭配（默认跟随宿主）。DSH 深色模式下，非原生主题会自动使用深色表面与文字，并保留各自主色与字体。第二层工具栏展示日期导航、视图切换与刷新；下一场倒计时在日历左下角，冲突状态在右下角；周视图每小时高度与自动刷新间隔可在「设置 → 日历 → 时间与视图」调整。工作台内置 4 步交互式「? 引导」导览。浏览器会记住布局、风格、配色、时区和周起始小时。焦点在工作台内时，`Ctrl/⌘ + Shift + K` 打开可搜索的快捷操作，`W`、`M`、`A` 切换周、月、议程，`N` 新建，`F` 查找空闲。

The workbench uses the **DSH native** layout by default; Settings → Calendar → Appearance switches DSH Native, Arc Floating, Raycast Spotlight, or Bento Cards, plus 13 visual styles, 4 event palettes and 8 font pairings (host font by default). In DSH dark mode, non-native presets derive dark surfaces and ink while keeping their accents and fonts. The second toolbar row carries date navigation, view tabs and refresh; the next event sits in the footer's bottom-left and conflict status in the bottom-right; week hour height and the auto-refresh interval are configurable in Settings → Calendar → Time & view. A 4-step interactive `? Tour` walks through the workbench. The browser remembers the layout, style, palette, timezone, and week start hour. With focus inside the workbench, `Ctrl/⌘ + Shift + K` opens searchable actions, `W`, `M`, and `A` switch views, `N` creates a draft, and `F` finds free time.

## 源码 / Source

工作台源码位于 `templates/client.js`、`templates/panels/` 和 `templates/workbench-ui.js`。样式位于 `templates/calendar.module.css`。构建脚本通过 CSS Modules 编译样式并生成 `lib/client.js`，控件从宿主加载。

The workbench sources live in `templates/client.js`, `templates/panels/`, and `templates/workbench-ui.js`. The build compiles `templates/calendar.module.css` and generates `lib/client.js`. The client loads the controls from the host.

## 验收范围 / Validation boundary

当前版本要求宿主 DSH `>=0.2.2-rc.3`。工作台顶栏内置「? 引导」聚光灯交互导览与一键复制的对话指令。历史回归记录（早期 `>=0.2.2-rc.3` 升级前基线）：Windows 后台 Chrome/Playwright 实际点击和输入；覆盖中英文、浅深色、1536px 与 390px、状态读回与控制台。Browser plugin 不可用，因此使用本地 Playwright。

邮件使用受控 AgentMail HTTP 服务，日历使用受控 CalDAV 协议传输；插件处理器、存储、校验和原生宿主均实际运行。未使用真实邮箱、真实日历账号或付费模型。RSS 访问 Node.js 官方公开来源。PPT 实际生成并渲染 PPTX、下载 ZIP；两个视频插件实际运行官方引擎并播放 MP4。

这些是 Web 共用界面的验收结果，不代表已验收 Electron 专属菜单、系统权限、真实账号、全部外部来源或所有可选模型/引擎。Docker、Slack、钉钉继续按用户约定搁置。

## 中文账号 / Unicode accounts

Basic 认证现以 UTF-8 编码账号和密码，中文账号不再被本地 Latin-1 编码器拒绝。服务端仍须支持该账号及 UTF-8 凭据。OAuth 路径保持独立；遇到 401 请核对服务商要求的账号格式与授权。

Basic credentials use UTF-8, avoiding local Latin-1 encoding failures for Unicode names. The server must still accept the account and encoding. OAuth is unaffected.
