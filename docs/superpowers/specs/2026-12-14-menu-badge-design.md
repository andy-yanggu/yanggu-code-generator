# 菜单徽章功能设计（前端 mock 版 + 手动维护页）

## 0. 元信息

| 项 | 值 |
|---|---|
| ID | SPEC-2026-12-14-001 |
| 状态 | 已交付 |
| 关联 plan | 无（bounded 实施，用户直接批准，未出 plan 文档） |
| 关联 SDD ledger | 无 |
| 基线 commit | `6ab6853fdaa19ec94a44418c70b5f428673f4986` |
| owner / 评审人 | 用户（会话内批准） |
| **分层落点** | `frontend-only` |
| 影响数据库 | 否 |

## 1. Goal（目标）

**一句话**：目录与菜单支持 dot/count/text 三形态徽章展示，提供「更新徽章值」接口（当前 MSW mock）与手动维护页，并带持久化总开关与 30s 定时轮询。

### 背景与动机

参考主流后台（VBen `meta.badge/badgeType/badgeVariants`、Ant Pro 自定义 menuItemRender、Element Plus `el-badge` 纯展示）的菜单徽章形态：红点提示、数字胶囊（超上限显示 `99+`）、文本胶囊（NEW）。本项目菜单链路已有统一渲染点 `menu-item-content.vue`（目录与菜单共用），一处接入即可覆盖两种节点。后端徽章存储/权限作用域本期不实现，接口先 mock，保证前端链路完整可联调。

### 成功判据

开启总开关后侧边栏按 mock 种子展示 4 枚徽章（首页 99+、代码生成器橙点、项目管理红点、测试echarts NEW）；通过维护页或 `useMenuBadge` 更新后菜单立即响应；关闭总开关后徽章与轮询全部停止。

## 2. Inputs（上下文锚点）

| 类型 | 路径 / 名称 | 与本次的关系 |
|---|---|---|
| 复用不改 | `src/layout/sidebar/components/menu/menu-item.vue` | 仅新增 `:path` 下传（2 处） |
| 复用不改 | `src/utils/request.ts` | `noErrorMessage: true` 静默失败约定 |
| 复用不改 | `src/mocks/handlers/_shared.ts` | `http` Proxy 自动拼 `env.apiUrl`、`ok()/okVoid()` |
| 复用不改 | `src/router/guards/loaders.ts` | `component` 相对 `views/` 解析，维护页零路由改动 |
| 需要改动 | `menu-item-content.vue`、`system-setting.vue`、`system-setting-store.ts`（+types）、`config/menu.ts`、`store/index.ts`、`api/gen/index.ts`、`types/api/gen/index.ts`、`mocks/handlers/index.ts` | 见 §6.1 |
| 数据契约 | `src/types/api/gen/menu-badge.ts` | `MenuBadgeItem{path,type,value?,max?,color?}`；`value=null` 清除；未传字段保留 |
| 接口 | `GET /gen/menu-badge/list`、`PUT /gen/menu-badge/update` | 仅 MSW mock（`src/mocks/handlers/menu-badge.ts`） |
| 已有测试 | `src/utils/menu-badge.test.ts`（新增 15 用例） | node 环境纯函数单测 |

**共同上游 / 关键链路**：`menu-item-content.vue` 是目录（el-sub-menu title）与菜单（el-menu-item）的共同渲染点；`menu-badge-store` 是展示、轮询、维护页、`useMenuBadge` hook 的共同缓存上游。

## 3. Constraints（约束）

### 3.1 项目固有约束（不可协商）

- ESLint `func-style: expression`、`curly`、未用 import 为 error；Tab 缩进（Prettier）。
- `utils/menu-badge.ts` 遵循纯函数惯例：**0 import**，不依赖响应式/API/弹窗，node 环境可直接单测。
- vitest `environment: 'node'`；UI 级验收成对拆「逻辑层 unit」+「表现层 e2e-manual（browser MCP 实测）」。
- 不改 `eslint.config.js` 的 `vue/no-mutating-props` 配置；CRUD hook 下传架构不动。
- AI 不得自行 commit/push；不在 master 直接实施（本次在 `feat/menu-badge` 分支）。

### 3.2 本次变更特有约束

- 兼容性：总开关默认 `true`；旧持久化状态无该字段时由 store 默认值补齐。
- 性能：轮询间隔 30s（`MENU_BADGE_POLL_INTERVAL`），`fetching` 守卫防并发；失败静默保留旧值（`noErrorMessage`）。
- 安全边界：mock 内存数据，无敏感字段；不落盘。
- 不得触碰：`GeneratorService.preview` 链路、模板树 v2 域拆分边界、FreeMarker 沙箱。
- 折叠态（`appStore.isCollapse`）所有徽章降级为图标右上角红点；展开态 count 超 `max`（默认 99）显示 `99+`，`title` 显示精确值。
- 语义色映射 `var(--el-color-*)`（danger/warning/success/primary/info），自定义色值透传。

## 4. Out of scope（明确不做）

- [x] 后端徽章表/Controller/Service/权限作用域（用户明确「后端先不考虑实现」）
- [x] SSE/WebSocket 推送刷新（用户选定「仅定时轮询」）
- [x] 徽章点击跳转/已读清除交互
- [x] 菜单偏好设置里按菜单配置徽章（徽章来源仅接口）
- [x] 后端集成测试 / Playwright e2e 自动化

## 5. Acceptance Criteria（验收标准）

| AC-ID | 验收标准（可观测结果） | 验证命令 | 层级 | 状态 | 覆盖情况 |
|---|---|---|---|---|---|
| AC-MB-01 | 可见性/文本/颜色/映射纯函数行为正确（dot 恒显、count 仅正数、text 仅非空、超 max 显示 `max+`、语义色映射） | `cd yanggu-code-generator-frontend; npx vitest run src/utils/menu-badge.test.ts` | unit | ✅ 已跑 | 15 用例全过 |
| AC-MB-02 | 前端类型检查通过 | `cd yanggu-code-generator-frontend; npm run type-check` | static | ✅ 已跑 | 退出码 0 |
| AC-MB-03 | 前端 lint 0 error | `cd yanggu-code-generator-frontend; npm run lint` | static | ✅ 已跑 | 0 error（1 存量 warning：DataTable.vue） |
| AC-MB-04 | 全量前端单测通过（含新增 15） | `cd yanggu-code-generator-frontend; npm run test` | unit | ✅ 已跑 | 7 文件 105 用例全过 |
| AC-MB-05 | mock 契约：list 返回种子全量；update upsert、`value=null` 删除、path 空返回 code 400 | browser MCP：维护页更新后侧边栏即时变化（88/7/圆点三次实测） | e2e-manual | ✅ 已跑 | 见 §8 待自动化 |
| AC-MB-06 | 展开态徽章展示：count 胶囊/文本胶囊/目录与菜单圆点 | browser MCP 快照：`首页 99+`、`测试echarts NEW`、代码生成器橙点 | e2e-manual | ✅ 已跑 | 见 §8 |
| AC-MB-07 | 总开关关→徽章 0 且停轮询清缓存；开→立即拉取恢复 | browser MCP evaluate：关 `{expanded:0,collapsed:0}`；开 `{expanded:4,texts:["88","NEW","",""]}` | e2e-manual | ✅ 已跑 | 见 §8 |
| AC-MB-08 | 折叠态全部徽章降级红点 | browser MCP evaluate：折叠后 `{collapsedDots:4,expandedBadges:0,sidebarWidth:60}` | e2e-manual | ✅ 已跑 | 见 §8 |
| AC-MB-09 | 维护页表单校验：数字徽章非数值报错、文本空值报错、圆点开启时值/类型禁用 | browser MCP：填 `abc` 提交出现「数字徽章的徽章值必须为数值」且不发请求 | e2e-manual | ✅ 已跑 | 见 §8 |
| AC-MB-10 | 维护页选中菜单回填当前徽章值 | browser MCP：选「首页」后徽章值输入框回填 `120` | e2e-manual | ✅ 已跑 | 见 §8 |
| AC-MB-11 | 轮询失败静默保留旧值不弹窗 | `git diff 6ab6853f..HEAD -- yanggu-code-generator-frontend/src/api/gen/menu-badge.ts \| Select-String "noErrorMessage"` 命中 2 行 + store catch 静默 review | static | ✅ 已跑 | 失败注入待自动化 |
| AC-MB-12 | 改动面无越界 | `git diff --stat 6ab6853f..HEAD` 与 §6.1 比对（另含 1 个未跟踪新文件 views/menu-badge/index.vue） | static | ✅ 已跑 | 18 文件全在徽章域 |
| AC-MB-13 | 清除按钮未选菜单禁用；点击弹二次确认；取消分支徽章保留不发请求 | browser MCP：未选时 disabled；取消后 `{hasBadgeAfterCancel:true,dialogGone:true}` | e2e-manual | ✅ 已跑 | 见 §8 |
| AC-MB-14 | text/dot 徽章经清除按钮真删除（value:null）后侧边栏立即消失，表单重置 | browser MCP：dot 清除 `{dotBadgeGone:true,formDotReset:true,formValueReset:true}`；text 清除 `{textBadgeGone:true}` | e2e-manual | ✅ 已跑 | 见 §8 |
| AC-MB-15 | 颜色下拉修改后更新立即生效（语义色映射） | browser MCP：首页改 success 后 `{badgeText:"88",bg:"rgb(103, 194, 58)"}` | e2e-manual | ✅ 已跑 | 见 §8 |

覆盖率：✅ 15 / 🟡 0 / ⬜ 0（其中 9 条 e2e-manual 已用 browser MCP 实测，登记 §8 待自动化）。

### 5.1 必须包含的三类"非 happy path"AC

| 类别 | 要求 | 本 spec 中的对应 AC |
|---|---|---|
| **失败路径** | 更新失败提示、轮询失败静默、校验拦截、清除取消分支 | AC-MB-09、AC-MB-11、AC-MB-13 |
| **空集与边界** | count=0 隐藏、text 空隐藏、超 max 截断、开关关闭清空 | AC-MB-01、AC-MB-07 |
| **回归承诺** | 既有菜单渲染/偏好/标签页链路不受影响 | AC-MB-04（105 用例含存量 90）+ AC-MB-06 快照中存量菜单标题正常 |

## 6. 影响面与风险

### 6.1 改动面清单（diff 预算）

| 文件 | 预期改动 | 预期行数级别 |
|---|---|---|
| `src/types/api/gen/menu-badge.ts` | 新增契约 | ~31 |
| `src/types/api/gen/index.ts` | 导出 | 1 |
| `src/utils/menu-badge.ts` | 新增纯函数 | ~75 |
| `src/utils/menu-badge.test.ts` | 新增单测 | ~94 |
| `src/mocks/handlers/menu-badge.ts` | 新增 mock | ~53 |
| `src/mocks/handlers/index.ts` | 注册 | ~4 |
| `src/api/gen/menu-badge.ts` | 新增 API | ~18 |
| `src/api/gen/index.ts` | 导出 | 1 |
| `src/store/menu-badge-store.ts` | 新增 store | ~110 |
| `src/store/index.ts` | 导出 | 1 |
| `src/hooks/use-menu-badge.ts` | 新增 hook | ~57 |
| `src/config/menu.ts` | 轮询常量 + 维护页菜单 | ~19 |
| `src/store/system-setting-store.ts` | 开关默认值 | 1 |
| `src/types/store/system-setting-store.ts` | 开关字段 | 2 |
| `src/layout/navbar/components/system-setting.vue` | 开关 UI | ~5 |
| `src/layout/sidebar/components/menu/menu-item-content.vue` | 徽章渲染 | ~89 |
| `src/layout/sidebar/components/menu/menu-item.vue` | path 下传 | ~4 |
| `src/views/menu-badge/index.vue` | 新增维护页（未跟踪新文件）；二轮补清除按钮与颜色选择 | ~215 |

**实际 diff 校验命令**（交付时执行，输出与上表比对）：
```powershell
git diff --stat 6ab6853fdaa19ec94a44418c70b5f428673f4986
git status --porcelain
```
实际：17 个跟踪文件 +557/-8，另 `src/views/menu-badge/index.vue` 为新增未跟踪文件；无清单外文件（`.qoder/tmp/`、`.iml` 为存量未跟踪杂项）。

### 6.2 数据库 / 配置 / 依赖变更

| 项 | 内容 | 迁移与回滚方式 |
|---|---|---|
| DDL | 无 | — |
| 配置项 | `systemSetting.menu.isOpenMenuBadge`（持久化，默认 true）；`MENU_BADGE_POLL_INTERVAL=30000` | 回滚后残留持久化字段被忽略 |
| 新增依赖 | 无（`pnpm install --frozen-lockfile` 仅补装存量已声明依赖） | — |

### 6.3 风险与降级

| 风险 | 概率 | 影响 | 应对 |
|---|---|---|---|
| 后端未实现时真实环境请求 404 | 高（预期） | 徽章不展示 | `noErrorMessage` 静默 + 保留旧值；总开关可关 |
| 轮询与手动更新并发 | 低 | 值短暂回跳 | `fetching` 守卫；update 成功即写缓存 |
| 折叠态徽章遮挡图标 | 低 | 视觉 | 红点定位 `right: calc(var(--menu-icon-gap) - 4px)`，实测无遮挡 |

## 7. 回滚方案

| 步骤 | 操作 | 验证回滚成功 |
|---|---|---|
| 1 | `git checkout feat/menu-badge` 之外回到 BASE：`git revert` 本次 commit（若已提交）或丢弃工作区改动 | `git diff --stat 6ab6853f..HEAD` 为空 |
| 2 | 清理浏览器 localStorage 中 `isOpenMenuBadge` 残留（可选） | 设置抽屉无「菜单徽章」项 |

**兼容性说明**：纯前端 additive 改动，无 DB/产物目录清理需求；未提交前直接弃分支即可。

## 8. Verification Hooks 汇总（门禁映射）

**静态检查**
```powershell
cd yanggu-code-generator-frontend; npm run type-check
cd yanggu-code-generator-frontend; npm run lint
```
后端零改动：G4/G5 记 N/A（`git diff --stat 6ab6853f..HEAD -- yanggu-code-generator-backend` 为空）。

**单元测试**
```powershell
cd yanggu-code-generator-frontend; npx vitest run src/utils/menu-badge.test.ts
cd yanggu-code-generator-frontend; npm run test
```

**手工验证**（browser MCP 已实测，2026-12-14）

| 步骤 | 操作 | 预期现象 | 阻塞 | 已发现缺陷 |
|---|---|---|---|---|
| 1 | 登录后看侧边栏 | 首页 99+ 橙胶囊、NEW 绿胶囊、代码生成器橙点 | ☒ 无 | 无 |
| 2 | 维护页选首页→改 7→更新 | 提示「菜单徽章已更新」，侧边栏变 7 | ☒ 无 | 无 |
| 3 | 圆点开关开→更新 | 首页变红点无数字；值/类型输入禁用 | ☒ 无 | 无 |
| 4 | 填 abc 提交 | 行内校验报错，不发更新请求 | ☒ 无 | 无 |
| 5 | 设置抽屉关/开「菜单徽章」 | 徽章 0↔4 恢复 | ☒ 无 | 无 |
| 6 | 折叠侧边栏 | 4 枚降级红点、0 胶囊 | ☒ 无 | 无 |
| 7 | 未选菜单看清除按钮；选菜单后点清除→取消 | 按钮禁用→可用；取消后徽章保留 | ☒ 无 | 无 |
| 8 | 清除 dot（测试echarts）与 text（重建 NEW 后清除） | 侧边栏徽章立即消失，表单重置 | ☒ 无 | 无 |
| 9 | 首页颜色改 success 后更新 | 88 胶囊变绿 rgb(103,194,58) | ☒ 无 | 无 |

**待自动化清单**

| AC-ID | 当前层级 | 目标层级 | 补齐方式 | 优先级 |
|---|---|---|---|---|
| AC-MB-05 | e2e-manual | unit | MSW node 环境 handler 契约测试（计调用次数） | P2 |
| AC-MB-06/07/08/09/10/13/14/15 | e2e-manual | e2e-auto | 引入 Playwright 后补（需先出 spec） | P3 |
| AC-MB-11 | static | unit | store 轮询失败注入测试（jsdom） | P2 |

## 9. 交付检查清单

- [x] §5 每条 AC 状态不为 ⬜
- [x] 实际 diff 与 §6.1 预期改动面一致，无越界文件
- [x] 回归用例通过（105 用例含存量 90）
- [x] §7 回滚方案：未提交，弃分支即回滚（已说明，未演练 revert）
- [x] §10 决策已更新；spec 状态置为「已交付」
- [x] 新增坑位：无新增（el-switch 隐藏 input 不可被 a11y 点击属工具经验，非项目坑）
- [x] 门禁路径存活：本次门禁命令均为 npm script，无 pathspec 死路径风险
- [ ] SDD ledger：本次未走 SDD 脚本，无 ledger（bounded 路径）

## 10. 决策记录（ADR-lite）

### 决策 1：刷新策略仅定时轮询（30s）
- **选择**：总开关 watch 驱动 `setInterval` 轮询 list 接口。
- **理由**：用户明确选定；无后端推送基础设施（无 Redis/SSE）。
- **否决方案**：SSE/WebSocket 推送、进入页面时拉取。
- **否决理由**：后端本期不实现；推送需额外基础设施。
- **重新评估触发条件**：后端落地徽章存储且要求实时性时。

### 决策 2：徽章接口仅 MSW mock，后端零改动
- **选择**：`mocks/handlers/menu-badge.ts` 内存 Map 种子 + list/update。
- **理由**：用户明确「后端先不考虑实现，仅前端进行接口 mock」。
- **否决方案**：后端建表 + Controller 全链路。
- **否决理由**：超出本期范围；作用域（全局/按用户）未定。
- **重新评估触发条件**：需要多用户隔离徽章或持久化时。

### 决策 3：维护页表单以「圆点开关」覆盖类型选择
- **选择**：圆点开→提交 `{type:'dot'}`，值/类型禁用；关→按所选 count/text 提交。
- **理由**：对齐参考截图字段布局，同时映射本项目三形态契约。
- **否决方案**：类型下拉含 dot 选项（与圆点开关语义重复）。
- **否决理由**：两处控制同一语义易冲突。
- **重新评估触发条件**：参考页字段语义变更时。

### 决策 4：清除走独立按钮 + 二次确认，颜色用语义色下拉
- **选择**：维护页加「清除徽章」按钮调 `clearBadge(form.path)`（value:null 真删除），未选菜单禁用、ElMessageBox 二次确认；颜色为 5 语义色下拉（danger 缺省），对三形态均生效。
- **理由**：校验不允许空值提交，text/dot 无法靠更新清空；真删除与视觉隐藏（count=0）语义不同需显式入口；语义色与 getBadgeColor 映射同源避免自定义色输入失控。
- **否决方案**：靠填 0/空值清除（校验拦截且非真删除）；el-color-picker 任意色（脱离语义色体系）。
- **否决理由**：前者清不掉 text/dot；后者与映射函数脱钩且 mock/后端契约未定义任意色存储。
- **重新评估触发条件**：后端落地徽章存储并定义自定义色字段时。

## 11. 偏差与后续登记

| 类型 | 内容 | 处理方式 |
|---|---|---|
| 流程偏差 | 未出 plan 文档（bounded 路径，用户会话内直接批准实施） | 登记于此，不补 plan |
| 流程债务 | 6 条 e2e-manual AC 待自动化 | 同步 §8 |
| 环境存量问题 | `markdown.ts` 依赖未安装导致 type-check 红 | `pnpm install --frozen-lockfile` 修复，与本次改动无关 |