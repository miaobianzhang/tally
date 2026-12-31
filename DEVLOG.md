# Tally 开发日志

## v0.15.0 — 2026-12-30 — 记录窗口可编辑起止时间 + 活动内容历史搜索 + 手动补录

**目标**：结束计时后弹出的「记录这段时间」窗口可以手动修正开始/结束时间，解决忘记按开始、或结束按晚了导致整段记录作废只能丢弃重记的问题；同时让活动内容输入框能边输入边搜历史，减少重复输入；另外整件事忘记计时时，也能手动补录一段记录。

### 新增

- 新增 `src/components/TimePickerSheet.tsx`：不引入新依赖的滚轮时间选择器（`TimePickerSheet` 弹层 + `TimePickerField` 输入框），小时 0–23、分钟 0–59，44px 行高、`scrollTo` 居中选中项，确定/取消。
- 新增 `src/components/ActivityInput.tsx`：活动内容输入框 + 历史建议胶囊。输入为空时展示最近用过的活动（最多 12 条），输入时忽略大小写做子串搜索、前缀匹配优先；历史项用流式胶囊布局（一条几个字，一屏能放很多条），超长名称自动占满一行并截断；某项已精确命中时列表自动收起，点击任一建议直接填入。
- 新增 `src/utils/activityHistory.ts` 的 `collectRecentActivities(sessions, { limit, category })`：按开始时间倒序、忽略大小写去重；传 `category` 时只看该分类的历史，供输入框做建议数据源。
- 新增手动补录：计时页右上角加号按钮 → 直接生成一段「当前分钟往前 30 分钟」的待保存记录，复用记录窗口填内容/改时间后保存；`useTally().addManualRecord()` 不启动计时，只在空闲时可用。

### 变更

- 记录窗口顺序调整为：起止时间 → 分类 → 活动内容；分类从活动内容下方移到上方。
- 历史活动建议按当前选中的分类过滤，切换分类实时刷新；某分类没有历史时不展示建议区。
- `useTally().savePending(activity, category, range?)` 支持传入 `{ startedAt, endedAt }`；未传时行为不变。
- 记录窗口实时显示「时长 · 开始 – 结束」；结束时间早于开始时间时按次日计算并提示；结束时间超过当前时刻、或结束不晚于开始时禁用保存并给出原因（同时拦住误操作产生的约 24 小时记录）。
- 仅改动选择器里的时分，不触碰原始秒数。
- 计时中或存在待保存记录时加号按钮置灰不可点，避免与正在进行的计时冲突。
- 新增 `src/utils/confirm.ts` 的 `confirmAction()`：跨平台确认框，web 走 `window.confirm`、原生走 `Alert`。修复 react-native-web 上 `Alert.alert` 是空实现导致「丢弃」点了没反应的问题；记录窗口的丢弃确认、计划删除确认、断开同步确认都改用它。
- 计时页右上角改为与「周计划」卡片同款的「+ 添加」胶囊按钮（高 32、字号 12/600、pill 圆角、`colors.surface` 底色），风格与计划页统一；计时中或待保存时降到 40% 透明度禁用。

## v0.14.1 — 2026-11-24

**目标**：修复 v0.14.0 真机反馈：计划和分类重排没有移动动画；月分析 7 天档位看不到每日圆点；Deadline 倒计时与标题不对齐且字号偏大。

### 新增

- 新增 `AnimatedReorderRow`：用 Reanimated `LinearTransition` 驱动行位置变化，替代不生效的 RN `LayoutAnimation`。
- `react-native-reanimated` / `react-native-worklets` 提升为直接依赖（v0.14 APK 已包含对应原生库）。

### 变更

- 计划完成/取消完成、分类 ↑ / ↓ 排序都通过 Reanimated 布局过渡移动；Reduce Motion 开启时禁用过渡。
- 删除 `src/utils/layoutAnimation.ts`，移除 `toggleComplete` / `commit` / `moveCategory` 上不再需要的 `animate` 参数。
- 月分析 7 天档位直接渲染整月所有日期的圆点，不再依赖滚动/缩放窗口，圆点数量稳定、不闪烁；圆点半径从 3 提高到 4。
- Deadline 倒计时移入标题行右侧，与标题第一行同高；字号从 16 降到 14，仍无外框，大于最初 11。
- 版本升级到 `0.14.1`，Android `versionCode` 升级到 15，`package-lock.json` 同步。

### 技术说明

- `LayoutAnimation.configureNext` 在 RN 0.88 / Fabric 下没有产生可见的行重排效果；Reanimated 布局过渡由原生视图布局变化驱动，不依赖全局动画配置时机。
- `AnimatedReorderRow` 只包裹行本身，保持 `plan.id` / `category.id` 作为 key；`LinearTransition.duration(220)` 只做位置过渡。
- 7 天圆点的 `allMarkerIndices` 使用 `totalDays` 作为唯一依赖，窗口滚动时圆点数组身份不变；月分析最多 31 天，因此不会抖动。
- 标题行使用 `alignItems: 'flex-start'`，倒计时 `lineHeight: 21` 与标题行高一致，长标题换行时倒计时保持在第一行右侧。

### 已知限制

- Reanimated 布局过渡依赖原生库，必须重新构建 APK；Expo Go 开发版也包含 Reanimated。
- 超过 62 天的自定义区间在 7 天档位仍只渲染当前窗口圆点，避免上千个 SVG 节点。
- Deadline 字号 14 是 11 与 16 的折中，仍可按真机观感微调。

### 验证

- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。
- `npx expo export --platform android`：通过。
- `npx expo-doctor`：20/20 通过。
- GitHub Actions `eas build --local` 构建成功，使用原 EAS 签名证书 `F-REDTuMCn (default)`；artifact zip SHA-256 与 Actions 日志一致，APK 内包含 `libreanimated.so` / `libworklets.so`。
- v0.14.1 APK：98,621,188 字节（94.05 MiB），SHA-256 `6C9A34B7E3BEB5EB7AA4BAE35043C9119D059B631E1778E1B684BC1688F462B9`。
- 待真机验证：完成/取消计划移动、分类排序移动、减少动态效果、7 天圆点稳定、Deadline 标题对齐。

## v0.14.0 — 2026-11-23

**目标**：精简 Deadline 倒计时；为计划完成和分类排序加入移动动画；修复月分析 7 天档位折线圆点缺失；在周分析中加入固定 7 天分类堆叠柱状图。

### 新增

- 新增 `animateNextLayoutChange`：使用 RN `LayoutAnimation` 的 update 过渡（220ms），不引入 Reanimated。
- 新增 `WeeklyDailyBarCard`：周分析中固定宽度的 7 天分类堆叠柱状图，带紧凑分类图例和无障碍摘要。
- 新增 `ChartFrame` / `StackedBarChart` 的 `fitContent` 模式：内容宽度等于视口，7 根柱不横向滚动。
- 月分析 7 天档位新增独立 `markerIndices`，可视窗口内每天都会绘制折线和趋势圆点。

### 变更

- Deadline 倒计时文案改为 `N 天`；今天保留 `今天截止`，逾期 `逾期 N 天`，完成 `已完成`。
- Deadline 倒计时去掉填充外框，改为右侧 16px 粗体文字，按状态使用危险/进行中/次要文字色。
- `toggleComplete` 接受 `animate` 参数，在保存完成状态后、`setItems` 前配置布局动画。
- `moveCategory` / `commit` 接受 `animate` 参数，仅分类 ↑ / ↓ 排序播放移动动画。
- `SettingsScreen` 订阅 `useReduceMotion`；计划页沿用已有的单次订阅，减少动态效果开启时不播放移动动画。
- `StackedBarChart` 分类堆叠顺序改为 `lookup.ordered`，与月分析图表和分类设置顺序一致。
- 周分析在「分类分布」和「有效时间趋势」之间插入「一周每日分布」卡片。
- 主页左上角移除 `Tally` 文本，仅保留用户头像入口。
- 版本升级到 `0.14.0`，Android `versionCode` 升级到 14，`package-lock.json` 同步。

### 技术说明

- 计划重排来自 `sortPlansForSection`，完成项排到最后；布局动画必须配置在最终的 `setItems` 前，不能放在按钮 handler 中，否则会被 `setBusy(true)` 消耗。
- 分类排序是乐观更新：`commit` 同步 `setCategories(next)`，动画配置紧挨着这次提交；保存后的第二次 `setCategories(saved)` 顺序相同，不会重复移动。
- 7 天圆点索引使用 `[first, last]`；该窗口包含 overscan，因此一定覆盖可视的 7 天，且不需要恢复每帧滚动 state。
- `computeChartMetrics(..., fitContent=true)` 直接令 `contentWidth = viewportWidth`、`scrollable = false`；窄屏也只压缩柱宽，不产生滚动。
- 当前周柱状图沿用 `trend.buckets`（周一到今天），与「本周至今」统计和时间轴保持一致。

### 已知限制

- `LayoutAnimation` 在个别设备/系统动画设置下可能不播放，但排序结果不受影响。
- 当前周的 7 天柱状图只显示周一至今天；未来日不会补零。
- 7 天圆点会包含 overscan 中不可见的日期，这是预渲染的一部分。
- 全部分类被隐藏或极端窄屏时，柱子会变窄，但不会横向滚动。

### 验证

- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。
- `npx expo export --platform android`：通过。
- `npx expo-doctor`：20/20 通过。
- 临时断言：`deadlineLabel` 为 `N 天` / `今天截止` / `逾期 N 天` / `已完成`；`fitContent` 在 160px 容器下 `contentWidth === viewportWidth` 且 `scrollable === false`。
- GitHub Actions `eas build --local` 构建成功，使用原 EAS 签名证书 `F-REDTuMCn (default)`；artifact zip SHA-256 与 Actions 日志一致。
- v0.14.0 APK：98,621,500 字节（94.05 MiB），SHA-256 `616B6F15A236F45CDEFACCC577FFB249C15954FA27E02B2BC97E79ACCA98057B`。
- 待真机验证：计划与分类移动动画、7 天圆点、周柱状图不滚动、减少动态效果、主页头像布局。

## v0.13.0 — 2026-11-23

**目标**：让 Deadline 剩余天数更醒目；已完成计划可一键删除；完成勾选加入动画；分类支持删除和顺序调整；修正个人资料输入时的键盘遮挡。

### 新增

- Deadline 每一项显示独立剩余天数徽标：`今天截止`、`还剩 N 天`、`逾期 N 天`、`已完成`；颜色按截止状态区分，始终显示在标题右侧。
- 已完成计划行新增「删除」按钮，点击后直接删除，不再需要打开编辑弹窗。
- 完成计划时新增勾选动画：复选框弹跳、勾号缩放淡入、强调色脉冲光环；统一遵循系统「减少动态效果」。
- 分类支持删除：删除后从设置列表、计时和计划选择器中隐藏，但分类定义仍保留，历史记录继续显示原名称和颜色。
- 分类设置支持用 ↑ / ↓ 调整使用中分类的顺序，顺序会影响选择器、图表分类顺序和同步数据。
- 个人资料编辑面板在用户名输入时随键盘上移。

### 变更

- `deadlineLabel` 统一返回剩余天数文案，不再在 7 天后切换成日期；截止日期改为显示在副标题。
- `CategoryDefinition` 新增可选 `deleted` 标记；旧备份/旧同步数据无需迁移。
- 分类归一化、同步合并和备份校验都会保留 `deleted`；删除最后一个可用分类会被拒绝。
- `PlanScreen` 只订阅一次「减少动态效果」，再传给每一行计划，避免大量行重复注册无障碍监听。
- 版本升级到 `0.13.0`，Android `versionCode` 升级到 13，`package-lock.json` 同步。

### 技术说明

- 删除采用“隐藏但保留元数据”的软删除：`archived: true, deleted: true`，历史会话和计划仍能通过 `resolveCategory` 取到原分类；若硬删除定义，历史会退化成「未分类」。
- 分类重排只在使用中分类之间进行：重新生成 0..n-1 的 `order`，并把已停用/已删除分类排在后面；同步合并仍按 `updatedAt` 取较新记录。
- 动画使用 React Native `Animated` + `useNativeDriver`，不引入新依赖；动画只在完成状态从 false 变为 true 时播放，初始已完成的计划不会重播。
- 键盘修复把 `ProfileEditorSheet` 的 `KeyboardAvoidingView` 从“仅 iOS padding”改为全平台 `padding`，与计划编辑弹窗一致。
- 新增 `.github/workflows/android-preview.yml`：GitHub Actions Ubuntu runner 执行 `eas build --local`，不占用 EAS 云端构建额度，仍使用 EAS 托管的原签名证书。
- 新增 `.github/workflows/publish-release.yml`：从已完成的构建 artifact 上传 APK 到 draft Release，避免在本机慢速上传 94 MiB 文件。

### 已知限制

- 已完成计划的删除是即时操作，没有二次确认；删除后不可恢复，依赖同步备份的用户需自行保留备份。
- 分类删除同样是软删除，当前版本没有“恢复已删除分类”的入口；已停用分类仍可恢复。
- 分类顺序使用上下按钮，不支持拖拽排序。
- 动画和键盘避让需要在真机上确认；本轮没有新增自动化 UI 测试。

### 验证

- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。
- `npx expo export --platform android`：通过。
- `npx expo-doctor`：20/20 通过。
- EAS 云端 `preview` 构建因当月免费额度用完被拒绝；改用 GitHub Actions `eas build --local` 成功构建，未消耗 EAS 云额度。
- GitHub Actions 构建成功：18 分 47 秒，使用 EAS 托管签名证书 `Build Credentials F-REDTuMCn (default)`。
- v0.13.0 APK：98,615,392 字节（94.05 MiB），SHA-256 `4D2BE15DD404283A573444FC680CC655D7137D1E816CE85D6C9362DE09A87B80`；构建 artifact zip 的 SHA-256 与 Actions 日志一致。
- 待真机验证：Deadline 徽标、完成动画、删除按钮、分类删除/排序、用户名输入法避让。

## v0.12.0 — 2026-11-23

**目标**：修复头像/背景上传后重启不显示的问题；加入头像和背景裁剪、背景透明度与无极调色；去掉月分析无意义的 90 天档位并优化 7 天缩放滑动。

### 新增

- 新增 `imageFiles`：每次上传写入唯一文件名，支持旧容器路径/basename 恢复；只有新状态保存成功后才删除旧图。
- 新增 `ImageCropSheet`：头像圆形取景框、背景矩形取景框；RNGH `PinchGestureHandler` + `PanGestureHandler` 双指缩放、单指拖动；裁剪前用 ImageManipulator 归一化并限制源图尺寸。
- 新增 `BackgroundEditorSheet`：裁剪后进入模拟主页预览，滑杆调节背景图片不透明度（15%–100%），保存后才写入 AsyncStorage。
- 首页背景新增 `imageOpacity` 字段；`HomeBackground` 统一首页与预览的图片/渐变/遮罩渲染。
- 新增 `HorizontalSlider`（PanResponder，无新依赖），用于背景透明度和色相。
- 自定义颜色增加 2D 饱和度/亮度色板 + 色相滑杆；应用按钮提交，拖动过程不写盘。
- 背景预设/默认/相册 tile 增加 accent 描边和 `✓` 徽标；相册图片在切换预设后保留，点击可恢复。
- 月分析只显示 7/14/30 天档位；自定义分析保留 90 天。

### 变更

- 头像/背景改为唯一文件名 + `resolveStoredImageUri`，修复固定 `avatar.jpg`/`background.jpg` 导致的 Image 缓存和重启丢失问题。
- `ProfileEditorSheet` 改为选图 → 裁剪 → 保存；取消/保存失败不覆盖旧头像。
- `BackgroundEditorSheet` 保存顺序为“持久化新文件 → 保存设置 → 删除旧文件”；预设切换和恢复默认外观不再删除相册图片。
- `TimerScreen` 使用 `HomeBackground`，图片透明度由用户滑杆控制，并保留固定浅遮罩。
- `ThemeProvider` 的 setter 返回保存成功状态；`ProfileProvider` 在写盘成功后才更新 UI，失败保持旧头像。
- `DailyAnalysisCharts` 不再每帧 `setState(scrollX)`：滚动位置存 ref，窗口按阈值更新；overscan 从最多 7+ 降为最多 14；分类段预计算，分隔线 O(k)。
- 版本升级到 `0.12.0`，Android `versionCode` 升级到 12，`package-lock.json` 同步。

### 技术说明

- 裁剪坐标由 `crop.ts` 纯函数计算：cover 比例、zoom 1–5、偏移 clamp、源图 rect 取整并保证不越界。
- 裁剪前 `prepareCropSource` 用 `ImageManipulator.manipulate(source, {maxWidth,maxHeight})` 做解码级降采样并保存为 JPEG，解决 EXIF/大图内存问题；裁剪和展示使用同一像素空间。
- 手势使用 RNGH 旧版 `PinchGestureHandler`/`PanGestureHandler` + RN `Animated.Value`，不引入 Reanimated/Worklets；根布局和裁剪 Modal 内都包 `GestureHandlerRootView`。
- `imageOpacity` 缺失时默认 0.85；旧 `scrim` 继续用于预设遮罩，旧 `imageUri` 通过 basename 迁移。
- 颜色工具新增 HSV/HEX 往返；颜色面板和色相滑杆只改本地状态，点击“应用”才提交一次。
- 图表窗口状态使用 `computeVisibleRange`/`shouldUpdateWindow`（阈值 4 个日桶），避免滚动时每个像素触发整棵 SVG 重渲染。
- 新增直接依赖 `react-native-gesture-handler`；根布局和裁剪 Modal 都包 `GestureHandlerRootView`，不引入 Reanimated。

### 已知限制

- 裁剪依赖 RNGH 旧版手势；若新架构设备出现手势异常，需要回退为缩放滑杆方案。
- HEIC/旋转照片的裁剪方向需要真机确认；已通过 `prepareCropSource` 做初步归一化。
- 背景裁剪按当前设备屏幕比例保存；不同比例的屏幕使用 `cover` 可能略有裁切。
- 头像、背景、透明度和用户名仍只保存在本机，不参与同步或导出。
- 备份/导入格式未变化；本轮不处理同步协议。
- 月分析图表仍是全量折线 Path + 可视窗口柱，不引入虚拟列表。

### 验证

- 临时纯逻辑断言：裁剪源矩形（方形/宽图/zoom 1/2/边界 clamp）、HSV/HEX 往返、图表窗口与阈值；全部通过。
- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。
- 待真机验证：上传/重启/替换头像和背景、预设保留、透明度预览、7 天缩放滑动、无极调色。
- EAS `preview` Android 构建完成：版本 `0.12.0` / `versionCode 12`，APK 98,606,412 字节（94.04 MiB），SHA-256 `11C1646F61CCB85E33DD748EBDF32126AE43FA012A7F08B61D183367EC190E7D`；已确认包含 `AndroidManifest.xml`、`classes.dex` 与 `lib/arm64-v8a/` 原生库。

## v0.11.0 — 2026-11-22

**目标**：加入设置中心、可自定义分类、深色模式与关键配色、首页背景和本机个人资料；支持数据导出/导入与可选的坚果云加密同步；把月分析和长区间分析改成始终按天、可缩放且日期对齐的图表。

### 新增

- 首页左上角新增用户头像按钮，进入 `src/app/settings.tsx`；头像和用户名都可在本机修改。
- 分类目录改为运行时数据：支持新增、改名、改色、停用/恢复；停用保留历史，内置六类也可停用。
- 每个分类新增 `countsAsFocus`，趋势图实线改为按该标记汇总；「学习+工作」在自定义专注分类存在时显示为「专注时间」或分类名组合。
- 新增主题系统：跟随系统/浅色/深色，页面、卡片、按钮强调色可自定义，文字/边框按对比度自动推导。
- 新增首页背景：3 套渐变预设 + 相册照片 + 恢复默认；照片会压缩后保存在 App 文档目录。
- 新增记录/计划/分类/偏好 JSON 备份、CSV 会话导出和 JSON 合并导入，使用系统分享/文件选择器。
- 新增可选坚果云 WebDAV 同步：PBKDF2-SHA256（21 万次）+ AES-256-GCM 加密，应用密码/同步密钥存 SecureStore。
- 新增计划删除墓碑 `@tally/tombstones/v1`，避免同步时已删除计划被另一台设备复活。
- 新增 `DailyAnalysisCharts`：月分析/自定义分析始终按天，柱状图与趋势图共用一个横向滚动容器和日期刻度，支持 7/14/30/90 天缩放、回到最新、窗口虚拟化和点击某日查看明细。

### 变更

- `CategoryId` 从固定 union 放宽为字符串；会话、计划、计时预填和偏好中的旧分类 id 均可继续读取。
- `buildBreakdown` / `buildTrendAnalysis` 改为接收运行时分类目录；`TrendBucket.categoryMs` 改为按分类 id 记录。
- 29 个组件的静态 `StyleSheet.create` 改为 `createStyles(colors)` + `useThemedStyles`，主题切换会即时生效。
- 月分析不再在第 14 天从日桶切换为周桶；`rangeMeta` 显示「按天 · 共 N 天」。
- `formatAxisDuration` 修复 24h/32h 都显示 `1d` 的问题；长区间 Y 轴不再出现重复标签。
- 设置页的云同步入口放在「数据」区块末尾，以小字状态呈现；注册链接只放在同步设置内部，不做首页登录 CTA。
- 版本升级到 `0.11.0`，Android `versionCode` 升级到 11，`package-lock.json` 同步。

### 技术说明

- 主题颜色由 `buildThemeColors` 从浅色/深色基色 + 用户覆盖色推导，文字使用 WCAG 相对亮度选择黑/白，边框/次要文字与表面色混合。
- 长区间趋势聚合改成「桶按 start 排序 + 二分查找首个重叠桶 + 沿重叠桶累加」，避免 sessions × 1,826 的双重循环。
- 图表只渲染可视窗口 ± 一屏的日桶；折线路径保留全量（约 1,826 个点，只有 2 条 Path），标签/圆点只绘制窗口内。
- 同步信封包含 `format/version/kdf/cipher/data`；PBKDF2 盐在首次连接时生成，派生密钥与盐存 SecureStore；WebDAV 使用 GET/PUT/MKCOL，PUT 带 `If-Match`，412 时重新拉取合并并重试一次。
- 同步合并按 id 与会话 `updatedAt ?? createdAt` / 计划 `updatedAt` / 分类 `updatedAt` 取较新记录；计划墓碑优先于旧计划。
- 头像/背景使用 `expo-image-manipulator` 压缩后由 `expo-file-system` 的 `File.copy` 保存；缺失文件会回退默认头像/背景。
- 新增依赖：file-system、sharing、document-picker、image-picker、image-manipulator、linear-gradient、secure-store、crypto、system-ui、@noble/hashes、base64-js。

### 已知限制

- 同步端到端联调仍需要真实坚果云 WebDAV 应用密码；本轮未提交任何凭据。
- 首次双端都有数据时当前直接合并（较新记录优先），没有提供「本机覆盖云端 / 云端覆盖本机」的强制覆盖向导。
- 同步是记录级最后写入者胜出，无法做字符级冲突合并；忘记同步密码无法恢复云端数据。
- 用户名和头像只保存在本机，不参与导出或同步。
- 分类暂不支持拖拽排序或图标/emoji；停用代替硬删除。
- 长区间缩放只有 7/14/30/90 天档位，不提供双指捏合；本轮未添加平均值虚线（用户已取消）。
- 主题的页面/卡片/强调色可自由组合，但极端低对比颜色仍可能影响可读性；设置中使用自动黑/白文字和混合边框兜底。

### 验证

- 临时纯逻辑断言：分类迁移/去重/停用、`countsAsFocus` 汇总、28/31/365/1826 天日分桶、趋势聚合、`formatAxisDuration`、计划墓碑合并与合并幂等；全部通过。
- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。
- `npx expo export --platform android`：成功生成 Hermes bundle。
- `npx expo install --check`：依赖已对齐。
- `npx expo-doctor`：20/20 通过。
- EAS `preview` Android 构建完成：版本 `0.11.0` / `versionCode 11`，APK 97,723,320 字节（93.20 MiB），SHA-256 `7964FE40CA07F385C0D3A47F0CC0BFC1951ACAA23131E7EFFA23364DFD5AB44A`；已确认包含 `AndroidManifest.xml`、`classes.dex` 与 `lib/arm64-v8a/` 原生库。

## v0.10.0 — 2026-11-04

**目标**：换成新的桌面图标；让今日饼图可以点选并联动下方活动信息；在周/月/自定义折线图的每个数据点旁直接标出数值；启动页保持纯色背景，不加自定义启动图。

### 新增

- 今日饼图支持点选：点击扇区后选中扇区保持原色、其他扇区淡化，下方对应的活动行同步高亮；再次点击或点击列表行可取消。
- 活动列表行也可点击选中，作为小扇区的补充入口，并提供 `accessibilityState.selected`，方便 TalkBack 用户操作。
- 新增 `selectPointLabelIndices`：≤14 个数据点时全部标注，更长区间均匀抽取约 7 个采样点。
- 新增 `computePointLabelYs`：按两条线各自的点位放置标签，间距不足时自动重排为紧凑两行。
- 折线图在采样点同时画出圆点，为数值标签提供明确锚点。

### 变更

- 折线图在数据点旁显示学习+工作（黑色）与全部活动（灰色）的时长，格式复用 `formatAxisDuration`（`0` / `<1m` / `15m` / `1.5h` / `2d`）。
- 趋势卡片提示改为按颜色说明系列，并注明长区间仅标注采样点。
- 桌面图标、自适应图标前景与单色图标使用 `assets/` 中已替换的新资源。
- `expo-splash-screen` 插件只保留 `backgroundColor: "#f9f9f7"`，不配置 `image`。
- 版本升级到 `0.10.0`，Android `versionCode` 升级到 10，`package-lock.json` 根版本同步为 `0.10.0`。

### 技术说明

- 饼图选中状态用活动 `key`（`category|activity`）匹配，而不是颜色；同一分类下多个活动同色时不会串选。
- 选中状态带日期 `day`，只在 `day === rangeStart` 且 key 仍存在于当前聚合结果时生效，跨午夜或切换日期后自动失效，不在 effect 中写状态。
- 选中状态放在 `AnalysisScreen` 的早退分支之前，遵守 Hooks 规则；只有活动环（`variant === 'activity'`）开启交互，分类分布环行为不变。
- 扇区淡化使用 `fillOpacity`（单扇区用 `strokeOpacity`），保留 2dp 间隙描边；引导线、圆点和引导标签同步淡化，选中标签加粗。
- 数值标签先画 `colors.surface` 描边文字再画填充文字，形成光晕；`react-native-svg` 不提供 `paintOrder`，因此用两次绘制实现。
- 第一个标签 `textAnchor="start"`、最后一个 `"end"`、单个 bucket 用 `"middle"`，避免首尾文字被裁切。
- 标签绘制在横向滚动的 SVG 内，随图表一起滚动；不改变折线路径、Y 轴刻度和 X 轴标签逻辑。
- 构建前用 `npx expo install --fix` 将 Expo 核心包、expo-router、expo-linking、expo-constants 和 react-native-safe-area-context 对齐到 SDK 58 当前推荐版本。
- 新图标资源由用户直接替换，本次不重新生成；Android 12+ 的系统启动画面仍可能按平台规则显示应用图标。

### 修复

- 实现过程中修正标签碰撞判断：两条线交叉导致间距为负时，也必须进入上下重排，而不是只在间距过小时处理。
- 修正单数据点同时命中首尾锚点的问题，改用 `middle`。

### 已知限制

- 长自定义区间只标注约 7 个采样点，不是每个点都标，这是已确认的可读性取舍。
- 两条线相距较远时标签各自贴线，上下顺序可能变化，因此提示文字用“黑字/灰字”而不是“上/下”区分系列。
- 饼图极小扇区的可点击区域仍然很小，需借助下方列表行选中。
- SVG 文本不跟随系统字体缩放，数值标签固定 9dp。
- 全部数据仍只保存在本机，无账号、云同步、导出或通知。

### 验证

- 临时纯逻辑断言：`selectPointLabelIndices` 在 0/1/7/14/15/30/262 个点时的数量、首尾、递增与去重；`formatAxisDuration` 的 0、30 秒、15 分钟、1.5 小时、2 天；`computePointLabelYs` 在最高点、最低点、两线重合、间距 9–33px 时保持至少 12px 间距且不越界；全部通过。
- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。
- `npx expo export --platform android`：成功生成 Android Hermes bundle。
- `npx expo install --check`：依赖已对齐（`Dependencies are up to date`）。
- `npx expo-doctor`：19/20 通过；仅 React Native Directory 元数据检查失败，原因为外部接口返回异常（`unexpected server response`），与项目配置无关。
- EAS `preview` Android 构建完成：版本 `0.10.0` / `versionCode 10`，APK 97,114,358 字节（92.62 MiB），SHA-256 `0F528826CD175A5B4209EEFCF02F20D7443328ED0656FBC16DAB2FA56CDFDBEB`；已确认包含 `AndroidManifest.xml`、`classes.dex` 与 `lib/arm64-v8a/` 原生库。

## v0.9.0 — 2026-11-03

**目标**：把计划页和计时页的衔接做顺滑；修正 Deadline 日期的选中与按压形状；让计划区块可以按自己的习惯排序；周期选择器能一键回到当前周/月。

### 新增

- 新增 `src/components/PlanLaunchOverlay.tsx`：从计划启动计时时，以点击位置为原点展开两层分类色光环，浅色幕布与低透明度分类色淡入，中央显示计划标题、分类与「开始计时」，随后切到计时页并淡出。
- 计划设置新增「区块顺序」：周计划、月计划、Deadline 各一行，用 1/2/3 圆形数字按钮指定从上到下的位置，选择后立即保存。
- `PeriodPickerSheet` 标题右侧新增「本周 / 本月」按钮，一键回到当前周期并关闭选择器。
- 新增 `normalizePlanPrefs`、`normalizeSectionOrder`、`movePlanSection`：负责旧设置迁移、顺序补齐与位置移动。
- `PlanPrefs` 新增 `sectionOrder: PlanSection[]`；`usePlans` 新增 `moveSectionTo`。

### 变更

- `DateCalendar` 的日期选中改为完整的 32dp 黑色实心圆；按下时在圆内显示浅色底并轻微缩放，不再出现整格透明度或方形 Android 波纹。
- `PlanItemRow` 点击开始时把 `pageX/pageY` 传回计划页，作为过渡光环的起点。
- `PlanScreen` 按 `prefs.sectionOrder` 渲染三个区块；隐藏的区块保留原顺序位置，全部隐藏时仍显示空状态。
- 启动过渡期间使用同步锁阻止连点；计时不是 idle 时仍先提示；Android 返回键在过渡期间不关闭遮罩。
- 版本升级到 `0.9.0`，Android `versionCode` 升级到 9，`package-lock.json` 根版本同步为 `0.9.0`。

### 技术说明

- 遮罩进入约 360ms，两层光环约 420ms/390ms，内容延迟 120ms 淡入；计时写入成功后先 `router.navigate('/')`，再淡出约 200ms，总时长控制在计时按钮 2 秒启动特效窗口内。
- 所有动画只改 `transform` 和 `opacity`，使用 `Animated` 原生驱动器；动画值通过 lazy `useState` 创建，effect cleanup 中停止动画并防止回调重复触发。
- 尊重 `useReduceMotion()`：减少动态效果时跳过光环和位移，只保留约 100ms 的淡入淡出，导航行为不变。
- 遮罩由浅色页面底、低透明度分类色和两层圆环组成，不创建全屏高饱和实心图层，避免高分辨率设备分配过大图层。
- 旧 v0.8 的 `PlanPrefs` 没有 `sectionOrder`；读取时先校验三个显示开关，再用 `normalizeSectionOrder` 过滤未知值、去重并补齐默认顺序，因此升级不会重置显示/隐藏状态。
- 顺序更新复用 `setSectionVisible` 的乐观更新 + 失败回滚模式，并与显示开关共享 `busyRef`，避免并发写盘。

### 修复

- 修复 Deadline 日期选中和按压反馈出现方形边角/方形波纹的问题。
- 修复从计划开始计时时直接切 Tab、缺少空间连续感的问题。
- 修复计划区块只能按固定顺序显示的问题。

### 已知限制

- 启动过渡依赖计时 Tab 保持挂载；若后续导航结构调整导致计划页卸载，需要把遮罩状态上移到根布局。
- 过渡总时长按 2 秒启动特效窗口设计，低端设备上动画掉帧时可能只剩短暂淡出，但导航与计时状态不受影响。
- 区块顺序只在计划设置中调整，暂不支持拖拽排序。
- 本周/本月按钮直接回到当前周期，不保留选择器里尚未确认的临时选择。
- 全部数据仍只保存在本机，无账号、云同步、导出或通知。

### 验证

- 临时纯逻辑断言：旧 v0.8 设置迁移保留显示开关；非法、重复、缺项顺序被规范化；默认对象不复用数组引用；`movePlanSection` 的 1→3、3→1、同位置、边界 clamp、非法 section；显示开关映射与严格校验；全部通过。
- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。

## v0.8.0 — 2026-11-03

**目标**：让开始/结束计时的操作有明确反馈；新增可管理的周计划、月计划和 Deadline，并能从计划直接开始计时；今日时间轴里的活动可以修改名称与分类。

### 新增

- 新增 `expo-haptics` 与 `src/utils/haptics.ts`：开始、结束、勾选计划分别使用轻触、成功和选择反馈；Web 与不支持触感的设备静默跳过。
- 新增 `src/hooks/useReduceMotion.ts`：监听系统「减少动态效果」，开启后关闭扩散环、呼吸光晕和按压缩放。
- 新增 `src/components/TimerButton.tsx`：按下缩放，开始两层扩散环，运行中呼吸光晕，结束橙色扩散环；状态写入成功后才播放，快速连点不会重复。
- 新增计划数据模型：`TimerPrefill`、`PlanSection`、`PlanItem`、`PlanPrefs`，以及 `@tally/plans/v1`、`@tally/plan-prefs/v1` 两个本地存储键。
- 新增 `src/storage/planStorage.ts`：独立写队列，计划读写不与会话和计时互相穿插；读取时过滤非法条目并按 id 去重。
- 新增 `src/hooks/usePlans.tsx`：加载、新建、编辑、删除、手动完成计划，以及三个区块的显示/隐藏设置。
- 新增 `src/utils/plans.ts`、`planValidation.ts`、`constants/plans.ts`：周期过滤、Deadline 排序与文案、标题归一化、数据校验和未来周期上限。
- 新增 `src/components/PlanScreen.tsx` 与 `src/app/(tabs)/plan.tsx`：底部第三个「计划」Tab，包含周计划、月计划和 Deadline 三个区块。
- 新增 `PlanItemRow`、`PlanItemSheet`、`PlanSettingsSheet`、`DateCalendar`：计划行、计划编辑器、区块显示设置和内嵌单日期日历。
- 新增共享 `CategoryPicker`：记录弹窗、计划编辑和时间轴编辑共用同一套分类选择。
- 新增时间轴编辑：今日与周时间轴点开活动后，可修改活动名称和分类，保存后图表立即刷新。
- 新增计时页「来自计划：{活动名}」提示，以及记录弹窗中的「来自计划」说明。

### 变更

- 计时状态 `running` / `pending` 支持可选 `prefill`，从计划开始时保存活动与分类快照；停止时把快照带到待保存记录。
- `start` 支持传入计划预填；从计划启动成功后才切回计时 Tab。保存计时记录不会自动完成计划，完成状态始终由用户在计划页手动勾选。
- 计划页周/月切换支持任意过去或未来周期；分析页仍禁用未来周期，行为不变。
- 计划设置只影响区块显示，不删除数据；切换立即持久化，写盘失败会回滚。
- Deadline 按截止日排序：未完成在前、已完成置底；逾期用危险色，今天截止用运行橙。
- `TimelineDetailSheet` 拆成查看/编辑两段；跨午夜记录按 `sessionId` 修改底层记录，所有相关日期同步更新。
- 结束弹层延迟约 260ms 出现，让结束扩散环可见；减少动态效果时立即出现。
- 根布局在 `TallyProvider` 内嵌套 `PlanProvider`；底部 Tab 改为「计时 / 计划 / 分析」。
- 版本升级到 `0.8.0`，Android `versionCode` 升级到 8，`package-lock.json` 根版本同步为 `0.8.0`。

### 技术说明

- 计时按钮动画只改 `transform` 和 `opacity`，使用 RN `Animated` 原生驱动器；扩散环约 600ms，呼吸光晕约 1.8s 循环。
- 计时 Tab 在切换后仍保持挂载，开始特效通过 `useIsFocused` 只在可见时播放，并用已处理状态去重，避免从计划页跳回时错过或重播。
- 触感调用全部 `void ...catch(() => {})`；系统关闭触感或设备不支持时不影响计时。
- 计划写入使用独立 promise 队列，串行执行「读取 → 修改 → 写回」；新建、编辑、完成和删除都由 `busyRef` 防止重复提交。
- 周期归一：周计划统一到周一 00:00，月计划统一到 1 日 00:00，Deadline 统一到当天 00:00；校验强制周/月计划不带 `dueAt`、Deadline 不带 `periodStart`。
- `shiftPlanningSelection` 与原有 `shiftPeriodSelection` 分离，计划页可向未来 52 周 / 24 个月，分析页保持禁止未来。
- 计时读取新增 `sanitizeTimerState`：只剥离损坏的 `prefill`，保留 running/pending 计时，避免可选元数据损坏导致计时丢失。
- 时间轴更新复用存储写队列和纯函数 `applySessionUpdate`，只替换 `activity/category`，保留 id、起止时间和 `createdAt`。
- 计划来源是启动计时时的快照；之后编辑或删除计划不影响进行中的计时和待保存记录。

### 修复

- 修复开始/结束计时只有静态颜色变化、缺少操作确认感的问题。
- 修复今日时间轴只能查看、发现活动名或分类填错后无法修改的问题。
- 修复跨午夜记录在时间轴上分成多段后，修改其中一段可能只改到局部的问题；现在按底层 `sessionId` 同步更新。
- 修复计时恢复时损坏的 `prefill` 可能连带丢弃整个计时状态的问题。

### 已知限制

- `expo-haptics` 是原生模块，必须使用新构建的 APK；Expo Go 已内置，可用于开发预览。
- 结束扩散环与记录弹层存在竞争，弹层会晚约 260ms 出现。
- Deadline 只精确到日期，不设置具体时刻，也不发送提醒。
- 周/月计划不自动重复或带入下一周期；保存计时记录不会自动完成计划。
- 时间轴编辑只改名称和分类，不能改起止时间；跨午夜记录的所有相关日期会一起变化。
- 计划页使用普通 `ScrollView`，适合单页几十条计划，未做长列表虚拟化。
- 计划页只能向未来排 52 周或 24 个月，历史下限沿用现有 5 年。
- 全部数据仍只保存在本机，无账号、云同步、导出或通知。

### 验证

- 临时纯逻辑断言：`shiftPlanningSelection` 的历史下限、当前周期、未来上限、跨年月份；周/月计划周期过滤；Deadline 排序与今天/明天/逾期/已完成文案；非法计划组合；`sanitizeTimerState` 损坏 `prefill` 清理；`applySessionUpdate` 保留时间戳与 id、拒绝空名称和未知 id；`planProgress` 与标题归一化；全部通过。
- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。
- `npx expo export --platform android`：通过，Android Hermes bundle 约 2.9MB。
- `npx expo install --check`：依赖版本与 SDK 58 兼容。
- `npx expo-doctor`：20/20 通过（运行前已清理 `.expo`）。
- EAS Build（`preview` profile，Android APK）：完成，build ID `3cb504a3-18a1-4851-85b8-b8c2939b8e04`，`appVersion 0.8.0`、`versionCode 8`，签名与包名 `com.tally.app` 正确。
- 构建产物：`https://expo.dev/artifacts/eas/5ltt6PG_Frqtz-6aq31FLrxnsQ2EbhpB_WrO3pntSVI.apk`，97,211,159 字节 / 92.71 MiB；SHA-256 `5C71132633C31C8D06B8D8BADBE6A8EC84F2D1EFFF31121C045945220C3211E2`。
- APK 结构校验：包含 `AndroidManifest.xml`、`classes.dex`、`lib/arm64-v8a/`，共 1257 个条目。
- 真机手动测试：待用户在 Android 手机上验证——计时开始/结束特效与触感、减少动态效果、从计划预填并开始计时、计划手动完成、周/月未来切换、区块隐藏持久化、Deadline 样式、今日/周时间轴编辑与跨午夜同步、320/360/390dp 布局和 TalkBack。

## v0.7.0 — 2026-11-02

**目标**：让周/月/自定义分类环的每个扇区都能直接叫出分类名；把今日时间轴的时间块改细，把活动信息统一移到右侧空余区域。

### 新增

- 新增 `src/utils/categoryLabels.ts`：根据扇区角度自动判断分类名能否放进色带；放得下就画在环内，放不下就生成环外引导标签。
- 分类环外置标签复用今日活动环的固定槽、锚点圆点、引导线和双侧防重叠排布。
- 今日时间轴新增右侧信息列：每个时段都有活动名和 `HH:MM–HH:MM · 时长`（段数较多时自动简化为活动名）。
- 时间轴标签新增 L 形连接线，从 48dp 色块边缘经 50/52/54dp 总线连到标签，便于对应。
- 新增标签密度降级：30dp 两行 → 18dp 单行 → 15dp/13dp 紧凑单行，避免段数多时标签互相覆盖。

### 变更

- `DonutChart` 支持 `variant="category"` 的直接标注：分类环内标签使用 `readableTextColor` 选择黑/白文字，外置标签单行显示分类名。
- 分类环在需要外置标签时，每侧预留 32dp 标签栏；环内全部放得下时保持 v0.6 的完整大环。
- `CategoryPieChart` 开启 `showDirectLabels`，周/月/自定义三处同时生效；下方图例保留。
- 今日时间轴的时间块从整条轨道宽改为 48dp 窄色块；块内不再放文字，右侧统一显示两行信息。
- 时间轴标签按真实色块中心定位，正/反向排布防重叠；连接线起点藏在色块下，不穿过其他块。
- 时间轴提示更新为「左侧色块按真实时间落位 · 右侧标注活动与时长」。
- 版本升级到 `0.7.0`，Android `versionCode` 升级到 7，`package-lock.json` 根版本同步为 `0.7.0`。

### 技术说明

- 分类名内置判断使用 8 个采样点（四角 + 四边中点）：点半径必须在 `[ringInner + 2.5, ringOuter - 2.5]`，相对扇区中线的角度差不超过 `sweep/2 - 3.5/midR`；同时满足才算放得下。
- 候选 A 不预留外置栏，`size = clamp(width, 160, 260)`、`ringOuter = size * 0.47`；候选 B 需要外置栏，`size = clamp(width - 64, 100, 260)`、`ringOuter = size / 2`，环径在 310dp 卡片上约 246dp，320dp 上约 176dp。
- 环内标签盒高 17dp、两个中文字宽约 25dp，字号 10.5/13；颜色由分类底色亮度决定。
- 时间轴色块几何沿用真实时间：`top = rawTop + 1`、`height = max(3, rawHeight - 2)`；色块宽 48dp，标签左边界 58dp。
- 标签模式按当天段数选择：`twoLine` 容量 34、`title` 55、`compact` 72、`dense` 88；超过 88 段时允许标签重叠，但色块、TalkBack 和明细仍可用。
- 标签高 30/18/15/13dp，间距 4/3/1/0dp；统一先按色块中心求目标位置，再做正向、反向和边界 clamp。
- 外置标签和环内标签都放在 `pointerEvents="none"`、无障碍隐藏的覆盖层；TalkBack 仍把饼图当作一个摘要焦点，时间轴每段仍是一个按钮。
- 可见文字继续 `allowFontScaling={false}`；`includeFontPadding` 放在 TextStyle 中，兼容 RN 0.88 类型。

### 修复

- 修复周/月/自定义分类环只有图例、扇区本身没有分类名的问题。
- 修复今日时间轴块占满整条轨道、文字被迫塞进短块、短块只能靠小 chip 的问题；现在每个块都有统一的右侧信息。
- 修复时间轴长块和短块阅读方式不一致的问题：所有块都使用同一套标签模式。

### 已知限制

- 320dp 屏上只要出现需要外置的小分类，分类环会从约 226dp 缩到 176dp。
- 分类环外置标签栏约 26dp，依赖分类名固定为 2 个中文字；更长的分类名会拥挤。
- 今日时间轴在短时间内有很多小段时，标签会被整体向下推，连接线变长。
- 当天超过 34 段时不再显示第二行起止时间/时长；超过 88 段时标签开始重叠。
- 活动名始终单行省略，完整名称仍在明细弹窗和 TalkBack 中。

### 验证

- 临时几何断言：分类环在宽度 `240/280/310/313/334`、单分类/二均分/三均分/六均分/`45,25,12,8,6,4`/`97,1,0.5...` 下，内置与外置数量守恒、内置标签重新 fit 通过、外置槽不越界不重叠、gutter 和高度符合预期；v0.6 活动标签在 `272/312/342/393`、`1/2/4/10/17/30` 下无回归。
- 时间轴在板宽 `310/280/240` 下：轨道/标签宽度、09:00–10:30 的位置与中心、两个 5 分钟段、30/40/60/80 段模式、89 段边界、跨午夜 `23:55–24:00`、确定性均通过。
- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过。
- `npx expo export --platform android`：通过，Android Hermes bundle 约 2.8MB。
- `npx expo install --check`：依赖版本与 SDK 58 兼容。
- `npx expo-doctor`：20/20 通过（运行前已清理 `.expo`）。
- EAS Build（`preview` profile，Android APK）：完成，build ID `0e72a41c-dcb8-42a8-b149-9cf537cf1699`，`versionCode 7`，签名与包名 `com.tally.app` 正确。
- 构建产物：`https://expo.dev/artifacts/eas/XPr19ayKe_Ve05MdDED-jhfReU3vibnb4R0_x2lAC90.apk`，97,135,643 字节 / 92.64 MiB；SHA-256 `B4F1B01373698D84C0AE0032FEBB95DC003FA856936554B9182A40E133B6EA5C`。
- APK 结构校验：包含 `AndroidManifest.xml`、`classes.dex`、`lib/arm64-v8a/`，共 1257 个条目。
- 真机手动测试：待用户在 Android 手机上验证——周/月分类环内外标签、320/360dp 表现、今日细色块、右侧信息、连接线、标签密度降级、点击明细。

## v0.6.0 — 2026-11-02

**目标**：让今日饼图的每一块都直接说出「干了什么」，并让今日时间轴按真实时钟画出时间块，一眼看出哪段时间在做什么、空档有多长。

### 新增

- 今日饼图新增逐活动引导标注：每个活动扇区都有一条引导线连到环外的活动名，不再按分类分组，也不再出现分类名或「+N 项」。
- 新增纯布局模块 `src/utils/donutLabels.ts`：负责环大小、标签列宽、上下两列标签的防重叠放置和引导线落点。
- 今日时间轴新增真实 0–24 点竖向刻度：每 2 小时一个时间标签和主网格线，奇数小时有更淡的次网格线。
- 每个已保存时段按真实开始时刻落位，块高按持续时长比例绘制；空档自然留白，5 分钟就是短块，2 小时就是长块。
- 新增短时段 callout：块高不足 14px 的时段在右侧显示带分类色点的小标签，最多两行；标签之间做防重叠排布，并用细线连回真实时间块。
- 新增当前时刻线：今天的时间轴在 `now` 所在位置画一条 `colors.running` 横线和圆点，每 30 秒随 `useDayKey` 刷新。

### 变更

- `DonutChart` 的今日标签模型从「分类组 + 每类最多 2 个活动」改为「一活动一标签」；标签只显示活动名，最多两行，超出省略，完整名称仍在下方图例、明细弹窗和 TalkBack 摘要中。
- 饼图尺寸改为按容器宽度分配：环直径约为宽度的 55%（154–240dp），左右各留约 53–71dp 的标签列；活动多时图表向下加高，页面滚动，而不是丢弃标签。
- 今日时间轴从固定行卡片列表改为时间比例画布：左侧 36dp 时间轴、右侧轨道，轨道高 1152dp（48dp/小时）。
- 时间块内文字按块高分档：≥60 分钟显示两行活动名 + 起止时间/时长；42.5–60 分钟显示两行活动名；25–42.5 分钟显示一行；17.5–25 分钟用更小字号；更短则使用右侧 callout。
- 时间块和 callout 都可点击，复用 `TimelineDetailSheet`；块的无障碍标签仍包含时间范围、活动、分类、时长和跨天说明。
- `readableTextColor` 从 `TimelineBoard` 搬到 `src/utils/chart.ts`，周分析时间轴改为引用共享函数，行为不变。
- `AnalysisScreen` 把 `useDayKey()` 的当前时间传给 `VerticalDayTimeline`，用于绘制当前时刻线。
- 版本升级到 `0.6.0`，Android `versionCode` 升级到 6，`package-lock.json` 根版本同步为 `0.6.0`。

### 技术说明

- `layoutDonutLabels` 使用固定 28dp 标签槽、5dp 槽间距、8dp 上下留白；每侧按锚点 `y` 排序后做正向/反向两遍放置，保证任意宽度和 1–30 个活动下标签不重叠。
- 环外标签锚点为 `ringOuter + 2`，引导线走「锚点 → 竖向总线 → 标签中心 → 标签边缘」；总线按 `% 3` 错开 1.5–3.5px，避免多条线叠在一起。
- 扇区顺序沿用 `buildBreakdown` 的分类顺序（分类内已按 `ms` 降序），同分类扇区相邻，2px 背景色描边形成清晰边界；图例顺序与图表一致。
- `layoutDayTimeline` 用 `minutesOfDay` 计算位置，`top = rawTop + 1`、`height = rawHeight - 2`，不为了塞文字而给块加最小高度；只有 clip 到轨道底部时才做 3px 的最小可见处理。
- 短块 callout 以块真实中心为目标，按 `desiredTop` 排序后做正向/反向防重叠；callout 过多时统一退回单行高度，避免整列放不下。
- `estimateTextLines` 按 CJK 字宽 1em、ASCII 0.55em 估算行数；估算偏大只会让文字省略，不会改变已放置的 callout 高度。
- 可见文字统一 `allowFontScaling={false}`，避免系统字体放大撑破固定高度块/标签槽；无障碍标签仍完整。
- 不引入新依赖，继续手写 `react-native-svg` 和 RN `Text`，不绘制 SVG 中文。

### 修复

- 修复今日饼图只标分类、最多列两个活动、其余用「+N 项」概括的问题；现在每个活动都有独立标签。
- 修复今日时间轴是固定行列表、无法看出真实时刻和时长比例的问题；现在块的位置和高度都对应真实时间。
- 修复短时段在固定行列表里和长时段一样高、看不出「只做了 5 分钟」的问题；现在短块保持真实高度，并用右侧标签补足可读性。
- 保留周/月/自定义分类环的原有几何和外观，避免本次改动影响其他分析页。

### 已知限制

- 环外活动名最多两行，约 70dp 列宽下可容纳 12–14 个中文字符；更长的名称会省略，完整内容在图例和明细中。
- 活动数量很多（约 30 个以上）时饼图会明显变高，页面需要较长滚动；不设标签上限，以保证每块都有名字。
- 0–24 点时间轴固定 1152dp 高，页面比 v0.5 长；这是真实时钟刻度的直接代价。
- 短时段 callout 右对齐，可能覆盖相邻长块右侧的空白区域；callout 不透明、带边框和连接线，块内文字左对齐，通常不遮挡文字。
- 周分析的一周时间轴仍是原来的横向布局，未改成竖向；月分析和自定义分析不显示时间轴。
- 正在计时的时段不计入任何分析；页面保留计时中提示。
- 无历史列表、编辑、删除、导出、通知、深色模式；自定义区间最多 5 年。

### 验证

- 临时几何断言：饼图在宽度 `272/312/342/393`、活动数 `1/2/4/10/17/30` 下，标签数量与活动数一致、每侧不重叠、全部落在画布内、`size` 在 `154–240`、列宽 ≥44；时间轴在连续 5 分钟段、25 分钟段、90 分钟段、23:55 段和跨午夜段下，块位置/底部边界、callout 数量与防重叠、13 个时间刻度均通过。
- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过（0 error / 0 warning）。
- `npx expo export --platform android`：Android bundle 构建成功（1306 modules，2.8MB）。
- `npx expo-doctor`：20/20 检查通过（移除本地 `.expo` 状态后）。
- `npx expo install --check`：依赖版本一致。
- `npm ci --dry-run`：完成；仅报告 `@expo/metro-runtime`、`@radix-ui/react-tabs` 的根目录提升，无版本冲突。
- EAS Build（`preview` profile，Android APK）：构建成功，build `e2db5ff5-5c07-4177-8f68-e4a8125d83f8`，APK 92.63 MiB，SHA-256 `7D83D92400F9D42DCE5F4D16513E3F98831DAA45BB89142B89C18D8E7E0DBFD6`；压缩包含 `AndroidManifest.xml`、`classes.dex` 与 `lib/arm64-v8a/` 原生库。
- 真机手动测试：待用户在 Android 手机上验证——今日逐活动标签、长活动名两行省略、30 活动时图表滚动、0–24 时间块位置与时长、短时段 callout、当前时刻线、点击块/标签明细。

## v0.5.0 — 2026-11-02

**目标**：让「今天做了什么」回归一张更干净、更醒目的单环活动图，并把今日时间轴改成竖向阅读，所有时段和活动内容一次看全。

### 新增

- 今日时间轴新增竖向布局：`VerticalDayTimeline` 按时间从上到下排列每个时段，左侧显示开始/结束时间，中间用连续竖线和分类色点串起时间轴，右侧卡片完整显示活动内容、分类和时长。
- 每个竖向时段都是可点击的按钮，点击后打开原有的活动明细弹窗，跨午夜记录仍带说明。
- 竖向时间轴顶部显示「共 N 段」提示，说明按时间从上到下阅读；空状态和计时中提示保持不变。

### 变更

- 今日「今天做了什么」删除内层分类环，只保留外层活动环；分类仍通过环外引导标注保留，主要活动和完整图例继续可用。
- 环形图单环比例调整为外半径 `0.47`、内半径 `0.27`（分类图 `0.25`）。今日活动图因此更厚、中心留白比原双层内环更小；分类图外径略放大；有直接标注时容器宽度仍为标注留出左右两栏。
- 周分析、月分析和自定义分析的分类分布环同步套用新的单环比例，外径略放大、中心留白与环带比例更均衡，图例和百分比口径不变。
- 今日不再使用横向滚动的 24 小时轨道；周分析的一周时间轴仍按天分行横向展示，便于横向比较整周。
- 版本升级到 `0.5.0`，Android `versionCode` 升级到 5，`package-lock.json` 根版本同步为 `0.5.0`。

### 技术说明

- `DonutChart` 的 `variant` 从 `dual | category` 改为 `activity | category`，今日默认 `activity`，只绘制活动扇区；分类扇区仍参与计算，仅用于环外引导标注的落点和分组。
- 单环尺寸仍根据容器宽度测量：有标注时 `size = clamp(width - 108, 152, 280)`，无标注时 `size = clamp(width, 160, 260)`；分类环在周/月卡片中使用同一套几何。
- 环外标注继续按分类分组，标题只显示分类名，下面最多列 2 个活动，剩余显示「+N 项」；标注层仍是 RN `Text`，避免 Android SVG 中文裁剪。
- `VerticalDayTimeline` 用 RN `View`/`Pressable` 搭建，不使用 SVG；竖线首尾收在第一个和最后一个色点，活动名不限行数，长内容自然换行。
- 点击竖向时段复用 `TimelineDetailSheet`，时间范围继续使用 `formatSegmentRange`，结束恰为当天末尾时显示 `24:00`。
- 不引入新依赖。

### 修复

- 修复今日横向时间轴需要左右滑动、一次看不全当天全部时段的问题：改为竖向阅读，页面只保留纵向滚动。
- 修复今日双层环在窄屏上内环压缩活动环、中心留白过大的问题：去掉内环并把环带加厚。
- 保留周/月分类环的完整图例，避免为了加大圆环而丢失分类时长和百分比。

### 已知限制

- 周分析的一周时间轴仍是横向滚动；竖向后只应用于今日时间轴。
- 月分析和自定义分析不显示时间轴。
- 正在计时的时段不计入任何分析；页面保留计时中提示。
- 无历史列表、编辑、删除、导出、通知、深色模式；自定义区间最多 5 年。
- 折线图仍不提供逐点点击，具体活动明细通过柱状图点击查看。

### 验证

- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过（0 error / 0 warning）。
- `npx expo export --platform android`：Android bundle 构建成功（1304 modules，2.8MB）。
- `npx expo-doctor`：20/20 检查通过（移除无 Git 项目中的本地 `.expo` 状态后）。
- `npx expo install --check`：依赖版本一致。
- `npm ci --dry-run`：完成；仅报告 `@expo/metro-runtime`、`@radix-ui/react-tabs` 的根目录提升，无版本冲突。
- EAS Build（`preview` profile，Android APK）：构建完成，Build ID `ac544dcb-3b40-4dc0-9d05-227de8358a34`，应用版本 `0.5.0` / `versionCode 5`，APK 97,123,419 字节（约 92.62 MiB），SHA-256 `f321d6ac7b30584f8486f8e387bfcf6432bd01827f20dc995c9c0196a158f87c`。
- APK 结构校验：可正常作为 zip 打开，包含 `AndroidManifest.xml`、`classes.dex` 和 `lib/arm64-v8a/` 原生库。
- 下载：[APK](https://expo.dev/artifacts/eas/wAoMYUVurNULro0G-9-1L31MMegMHx34haJHIKm5eko.apk)；[构建页](https://expo.dev/accounts/miaobianzhang/projects/tally/builds/ac544dcb-3b40-4dc0-9d05-227de8358a34)。
- 真机手动测试：待用户在 Android 手机上验证——今日单环活动图、周/月分类环、竖向时间轴长活动名换行、点击时段明细。

## v0.4.0 — 2026-11-01

**目标**：把分析入口收拢到今日分析页，让环形图和折线图更容易读，并把时间轴从“下方列表”改成“直接在时间轴上看出做了什么”。

### 新增

- 今日分析顶部新增「月分析」和「自定义」入口；月分析可逐月切换或选择任意月份，自定义分析复用原有自定义区间选择。
- 新增共享 `PeriodAnalysisScreen`，月分析和自定义分析共用区间概览、分类分布、时间分布堆叠柱状图和有效时间趋势。
- 周分析在区间概览下方依次加入分类分布、有效时间趋势，最后才是一周时间轴。
- 新增时间轴活动明细弹窗：点击时间轴色块可查看完整活动内容、分类、起止时间、时长和跨午夜说明。
- 时间轴色块按分类色自动选择黑色或白色文字，保证活动名在深浅底色上都能读清。

### 变更

- 删除独立「趋势」页、顶部「趋势」入口和 `/trends` 路由；相关分析拆到「月分析」和「自定义」。
- 今日分析删除「今天做了什么」标题下方的小字说明。
- 环形图删除中心总计文字，缩小中心空洞、加厚圆环；有直接标注时图表宽度上限提高到 260，活动名最多换行两行，直接标注只保留分类名并去掉百分比，完整数据仍在下方图例。
- 时间轴每小时宽度从 32px 增加到 48px，行高增加，色块内直接显示活动内容；删除时间轴下方的「时段明细」列表。
- 有效时间趋势图改为实线 + 虚线：学习+工作为深色实线，全部活动为灰色虚线，标记点也改为实心/空心区分。
- 周分析不再显示选中日期的下方明细，点击色块直接打开该段活动明细。
- 版本升级到 `0.4.0`，Android `versionCode` 升级到 4，`package-lock.json` 根版本同步为 `0.4.0`。

### 技术说明

- 环形图中心不再绘制 RN `Text` 覆盖层；双环半径调整为分类环 0.20–0.35、活动环 0.38–0.47，单环分类图使用 0.20–0.47，中心留白更小。
- 环外标注高度按“标题 + 最多两个两行活动”计算，左右两侧分别排序并做最小间距分配；活动文字使用 RN `Text` 两行换行，避免 Android SVG 中文裁剪。
- 时间轴活动文字仍用 RN `Text`，色块是绝对定位的 `Pressable`；文字颜色按 WCAG 相对亮度在黑色和白色之间选择。
- `formatSegmentRange` 抽到 `utils/timeline.ts`，时间轴无障碍标签和明细弹窗共用同一套起止时间格式。
- 月分析和自定义分析共用 `PeriodAnalysisScreen`；月份选择复用 `PeriodSwitcher`，自定义区间复用 `RangePickerSheet`。
- 折线图通过 `strokeDasharray` 区分全部活动，学习+工作保持实线；图例用实线短条和 SVG 虚线条对应。
- 不引入新依赖。

### 修复

- 修复环形图活动名被单行截断的问题：直接标注允许两行并去掉分类百分比占位。
- 修复有效时间趋势两条线颜色过于接近、难以区分的问题：改为实线/虚线 + 实心/空心标记点。
- 修复时间轴活动内容只能从下方列表查看的问题：活动名进入色块，点击色块查看完整明细。
- 删除独立趋势入口后，月分析和自定义入口从今日分析页直接进入，减少一层跳转。

### 已知限制

- 很长的活动名在窄色块内仍会被截断，点击色块可查看完整内容；短于约 20 分钟的活动块可能不显示文字。
- 月分析和自定义分析不显示时间轴；时间轴仍只在今日分析和周分析中提供。
- 正在计时的时段不计入任何分析；页面保留计时中提示。
- 无历史列表、编辑、删除、导出、通知、深色模式；自定义区间最多 5 年。
- 折线图仍不提供逐点点击，具体活动明细通过柱状图点击查看。

### 验证

- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过（0 error / 0 warning）。
- `npx expo export --platform android`：Android bundle 构建成功（1303 modules，2.8MB）。
- EAS Build（`preview` profile，Android APK）：FINISHED；build ID `227488ba-0f28-43cf-a81b-d8a4d1a2425e`，版本 `0.4.0`（versionCode 4），产物 97,120,455 字节（约 92.62 MiB），SHA-256 `3947278571A1E051ACE3E1121FC9C3082954D0724A7F4AC860C7D964A862389B`；APK 结构校验含 `classes.dex` 与 arm64 原生库。
- APK 下载：https://expo.dev/artifacts/eas/iVGmAb0xQfrC6Ru1J-KC6p0ed_fZWb5Tru9Kbx4rtnU.apk
- 构建页：https://expo.dev/accounts/miaobianzhang/projects/tally/builds/227488ba-0f28-43cf-a81b-d8a4d1a2425e
- 真机手动测试：待用户在 Android 手机上验证——今日分析三个入口、月分析/自定义页面、环形图大小与活动名换行、折线实线/虚线、今日/周时间轴色块文字、点击色块明细、周分析图表顺序。

## v0.3.0 — 2026-11-01

**目标**：解决记录弹窗被键盘遮挡、趋势横轴漏掉周四，并把「今天/这一周到底做了什么」用直接标注、统计概览和 24 小时时间轴讲清楚。

### 新增

- 今日分析顶部新增「今日统计」：总时间、学习+工作时间及占今日总计的百分比。
- 双层环形图环外新增分层标注：每个分类用引导线指向对应扇区，标题显示分类名和占比，下面最多列出 2 个主要活动；更多活动显示「+N 项」，过小的分块保留在下方完整图例。
- 今日分析新增 24 小时时间轴：按真实起止位置绘制活动色块，下方时段明细列出起止时间、活动、分类和时长；跨午夜记录按天显示。
- 新增独立「周分析」页，从今日分析页顶部按钮进入，支持返回；周切换器可逐周前后移动或打开「选择周」弹窗，任意历史周可选。
- 周分析显示本周总时间、学习+工作时间与占比、按已过天数计算的日均；下方按天分行显示 24 小时时间轴，点击某一天查看该天时段明细。
- 新增共享周期切换器：`‹ 日期 ›` 逐周/逐月切换，点中间打开选择周/选择月弹窗；未来周期和超过 5 年的周期禁用。
- 趋势页新增顶部「区间概览」：总时间、学习+工作时间与占比、日均；删除底部重复的汇总卡片。
- 趋势页新增单环「分类分布」饼图：按所选区间统计每个大类的时间占比，图例只列分类、时长和百分比。
- 新增共享环形几何与 `DonutRing`，双环图、单环分类饼图复用同一套扇区与间隙逻辑。
- 新增共享时间轴聚合：跨午夜 session 会拆成两天，损坏记录跳过，空活动名显示「未填写活动」。

### 变更

- 趋势区间删除「近 7 天」「近 30 天」「上月」，只保留「本周」「本月」「自定义」。本周、本月统计至今；选中过去的周/月时显示完整周期。
- 趋势页顺序调整为：区间 chips → 周期切换器 → 区间标签 → 计时中提示 → 概览 → 分类饼图 → 堆叠柱状图 → 双线趋势图。
- 7 个日桶强制显示全部横轴标签，修复窄屏下“周四”被抽稀掉的问题；更长区间仍按原逻辑抽稀。
- 记录弹窗把全屏遮罩移到 `KeyboardAvoidingView` 外，底部面板在 iOS/Android 都使用 `behavior="padding"`；输入框提交会收起键盘，滚动时也可收起键盘。
- 版本升级到 `0.3.0`，Android `versionCode` 升级到 3，`package-lock.json` 根版本同步为 `0.3.0`。

### 技术说明

- 区间模型扩展为 `preset week/month`、锚定周、锚定月和自定义四种选择；当前周/月始终解析为「周期开始 → 明天 0 点」，过去的周/月解析为完整周期，未来回退当前周期。
- 所有周期边界继续用本地 `Date(year, month, day)` 构造；周从周一 00:00 开始，月份从 1 日 00:00 开始。
- 环形图改为自己测量容器宽度：有标注时预留左右标注栏，环形垂直居中；标注文字全部使用 RN `Text` 绝对定位，避免 Android SVG 中文裁剪。标注按左右两侧分别排序和做最小间距分配，空间不足时优先保留分类标注。
- 图表无障碍：环形图整体保留完整分类 + 活动摘要；标注层不单独成为 TalkBack 焦点，下方图例仍可逐项读取。
- 时间轴固定左侧日期列，0–24 时轨道横向滚动，默认滚动到最早记录前一小时或当天当前时刻附近；每 3 小时一条刻度线；今天额外画当前时刻竖线。
- 时间轴不使用 SVG 中文文字；刻度、日期和时段明细全部用 RN `Text`，色块只承担位置和分类颜色。
- 今日分析的时间轴只传入今天一天；周分析传入当前周期内的所有天，当前周只显示到今天，过去周显示完整 7 天。
- 不引入新依赖，继续使用现有 `react-native-svg` 和 RN 内置组件。

### 修复

- 修复 Android 输入法遮住「活动内容」输入框：底部面板会随键盘上移，分类 chips 与保存按钮仍可滚动到。
- 修复趋势图 7 个日桶在 320dp 窄屏横轴缺少「周四」：`selectXTicks` 在桶数 ≤7 时直接返回全部标签。
- 修复 v0.2.0 趋势页底部汇总与顶部概览重复的问题，汇总信息统一放到顶部。
- 修复今日分析、趋势页活动百分比与分类占比在新增统计后可能口径不一致的问题：`buildBreakdown` 直接返回 `studyWorkMs`，统计与图表共用同一次区间聚合。

### 已知限制

- 分析、周分析和时间轴都不包含正在计时的时段，页面保留「计时中的时段将在结束后计入」提示。
- 过小的环形分块不在环外直接标注，只在下方完整图例中查看。
- 24 小时时间轴需要横向滑动查看；色块本身不显示中文，活动内容由下方时段明细和 TalkBack 读出。
- 周分析当前周只显示周一到今天，未来天不显示。
- 无历史列表、编辑、删除、导出、通知、深色模式；自定义区间最多 5 年。
- 折线图仍不提供逐点点击，具体活动明细通过柱状图点击查看。

### 验证

- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过（0 error / 0 warning）。
- `npx expo-doctor`：20/20 检查通过（移除无 Git 项目中的本地 `.expo` 状态后）。
- `npx expo install --check`：依赖版本一致。
- `npx expo export --platform android`：Android bundle 构建成功。
- `npm ci --dry-run`：完成；仅报告 `@expo/metro-runtime`、`@radix-ui/react-tabs` 从 `expo-router/node_modules` 提升到根目录，无版本冲突。
- 临时断言检查：本周/本月至今、过去周/月完整、未来周/月回退当前、周期前后移动、月份相交周列表、自定义裁剪、7 桶横轴包含周四、跨午夜时间轴拆分 30+30 分钟、空活动名、损坏记录跳过、`studyWorkMs`、分类百分比合计 100、环形扇区合计 2π 全部通过；检查脚本已删除。
- EAS Build（`preview` profile，Android APK）：FINISHED；build ID `81dbeda0-9fef-4a8e-8e5e-903f12fe0dec`，版本 `0.3.0`（versionCode 3），产物 97,118,935 字节（约 92.62 MiB），SHA-256 `FCD0DB68FE7EA16BC47F3646A9F5E3C590882A1DC16D752C0C422949E0039AF6`；APK 结构校验含 `classes.dex` 与 arm64 原生库。
- APK 下载：https://expo.dev/artifacts/eas/jrcQnIwQtIikYvQ3vQq_hhTVhMcVy6noWe153U_ZHpI.apk
- 构建页：https://expo.dev/accounts/miaobianzhang/projects/tally/builds/81dbeda0-9fef-4a8e-8e5e-903f12fe0dec
- 真机手动测试：待用户在 Android 手机上验证——键盘弹起后输入框位置、今日环外标注、今日/周时间轴、趋势本周/本月/自定义与选周选月、周四标签、顶部概览、分类饼图、TalkBack。

## v0.2.0 — 2026-11-01

**目标**：让分析同时回答「属于哪一类」和「具体做了什么」，并加入可回看的时间趋势。

### 新增

- 今日分析改为双层环形图：内环分类、外环活动；两环从 12 点方向顺时针，活动块边界与所属分类边界对齐。
- 分组图例：分类行显示分类小计、时长与百分比；活动行显示具体活动、时长与占今日总计的百分比。分类百分比合计 100%，每个分类下的活动百分比合计等于该分类百分比。
- 分析页右上角新增「趋势」入口，进入独立的时间趋势页，Android 返回键与页面返回按钮都回到分析页。
- 趋势页区间：本周、近 7 天、近 30 天、本月、上月、自定义；默认本周。本周和本月统计到当天，不画未来空柱子。
- 自定义区间使用周一开始的月历；支持正向/反向选择、同日区间、跨月；未来日期和超过 5 年的日期禁用。
- 横轴自适应：区间不超过 14 个日历日时按天；超过 14 天时按自然周（周一至周日）切分，首尾周按区间裁剪。
- 时间分布堆叠柱状图：按分类固定颜色自下而上堆叠；柱宽上限 24px，顶部 4px 圆角，段间 2px 卡片底色间隙；长区间横向滚动。
- 柱状图交互：点击有数据的一天/一周，打开活动明细底部弹窗，显示该时段的分类小计和活动明细。
- 有效时间趋势折线图：两条线分别为学习+工作、全部活动，共用同一纵轴；2px 线宽，14 个桶以内显示 8px 圆点。
- 汇总：全部活动、学习+工作时间与占全部活动的百分比、按已过日历天数计算的日均。
- 分析页和趋势页在计时中仍提示「计时中的时段将在结束后计入」。
- 应用版本升级到 `0.2.0`，Android `versionCode` 升级到 2，并重新同步 `package-lock.json`。

### 技术说明

- 路由重构为根 `Stack` + `(tabs)` 分组 + `trends` 独立路由；`SessionModal` 仍是根布局中两个页面共享的兄弟节点。
- 时间聚合不生成合成 session，而是直接计算原始记录与区间/桶的重叠：
  `overlap = max(0, min(endedAt, end) - max(startedAt, start))`。这同时处理跨午夜、跨周/桶边界、从区间前开始或区间后结束以及夏令时日历边界。
- `DateRange` 统一使用「结束时间开区间」；所有日期边界用本地 `Date(year, month, day)` 构造，日历天数用 UTC 归一化后的年月日相减，避免夏令时把 14/15 天阈值算错。
- 百分比采用层级最大余数分配：先分配分类的整数百分比，再把分类自己的整数百分比分配给它下面的活动，保证三层合计关系同时成立；极小非零占比显示 `<1%`。
- 图表继续手写 `react-native-svg`，不引入图表库或原生依赖。纵轴固定、绘图区横向滚动；横轴标签用 RN `Text` 绘制，避免 Android 上 SVG 中文裁剪。
- 柱状图点击使用覆盖在绘图区上的透明 RN `Pressable`，SVG 设置 `pointerEvents="none"`，不依赖 SVG 的点击命中。
- 两张图共用 `ChartFrame` 的纵轴刻度、横轴标签、网格线和滚动几何，保证柱状图与折线图完全对齐。
- 折线图使用中性色：学习+工作为 `colors.text`，全部活动为 `colors.textSecondary`；分类颜色只用于分类和柱状图，不新增第 7 种数据色。
- 版本策略：`app.json` / `package.json` 为 `0.2.0`，`android.versionCode` 为 2；版本变更后已重新生成锁文件并用 `npm ci --dry-run` 验证。

### 修复

- 修复 v0.1.0 的跨午夜限制：23:30–00:30 的记录现在两天各计 30 分钟，不再整段计入开始日。
- 修复长区间百分比和活动占比的四舍五入问题，分类、活动层级合计保持一致。
- 新增根 `Stack` 后，趋势页可以保留独立页面转场，同时两个 tab 仍由自定义 `BottomTabs` 管理。

### 已知限制

- 分析不包含正在计时的时段。
- 无历史列表、编辑、删除、导出、通知、深色模式。
- 趋势页按设计只放两张图和汇总，不重复放分类饼图。
- 折线图不提供逐点悬浮/点击；具体活动明细通过柱状图点击查看。
- 自定义区间最多 5 年；更长的历史需要先拆分查看。
- 柱状图外环中的极小活动块可能被 2px 间隙覆盖，仍可通过分组图例识别。

### 验证

- `npx tsc --noEmit`：通过。
- `npx expo lint`：通过（0 error / 0 warning）。
- `npx expo install --check`：依赖版本一致。
- `npx expo-doctor`：20/20 检查通过（移除无 Git 项目中的本地 `.expo` 状态后）。
- `npx expo export --platform android`：Android bundle 构建成功。
- 临时断言检查：本周/近 7 天/近 30 天/本月/上月边界、14/15 天按天/按周阈值、首尾不完整周裁剪、跨午夜重叠、活动合并与层级百分比全部通过；检查脚本已删除。
- EAS Build（`preview` profile，Android APK）：FINISHED；build ID `034106c1-9d79-4fde-a06e-7370fd77294f`，版本 `0.2.0`（versionCode 2），产物 97,084,163 字节（约 92.59 MiB），SHA-256 `208573493405D86CD279E35CF4C6264E2E64F9D0AC84BCFA8EBE856AF1F84036`；APK 结构校验含 `classes.dex` 与 arm64 原生库。
- APK 构建页：https://expo.dev/accounts/miaobianzhang/projects/tally/builds/034106c1-9d79-4fde-a06e-7370fd77294f
- 真机手动测试：待用户在 Android 手机上验证——后台计时、强杀恢复、两个 tab、趋势页进入/返回、区间切换、自定义月历、柱状图点击、长区间横向滚动、TalkBack。
