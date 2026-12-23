# 前端三组模板对齐当前前端代码（2026-12-23）

## 1. Goal

以 `yanggu-code-generator-frontend` 当前代码为唯一基准，重建三个前端模板组在 MySQL `gen_template` 中的内容，并同步 `sql/code_generator.sql` 与 `template/default/frontend` 镜像：

- 组 32（前端枚举模板，4 节点）
- 组 28（前端表模板，14 节点）
- 组 30（前端项目模板，174 节点）

完成后，用项目 19（code-generator-frontend，绑定 30/28/32）做 preview/templateTest 渲染验证，产物与当前前端范式一致。

## 2. Inputs（已核实事实）

- 后端运行于 `http://localhost:8888/code-generator`，无鉴权；模板 API：`/gen/template/{tree,add,update,deleteList,updateContent,updateContentBatch,detail,variableCatalog}`；渲染验证 API：`/gen/generator/template/test`（TemplateTestQuery：projectId/testId/templateGroupType/templateGroupId/templateId/templateContent，可渲染未落库内容）、`/gen/generator/preview`（GeneratorQuery：productType/productIds/templateIds）。
- `TemplateServiceImpl.add` 直接 insert DTO，二进制内容以 Data URL（`data:...;base64,`）存于 templateContent，`DownloadHandler.extractBase64` 解码；`deleteList` 为逻辑删除（is_delete=1）。
- 验证资产：projectId=19；tableId=172（gen_field_type，对应现成范式页 views/gen/field-type）、173（gen_project，含枚举+时间区间查询）、171（gen_enum_item）；enumId=7（template-group-type）、3、21。
- 数据模型：`fieldList` 含主键（primaryPk=1）与基类字段（entityBaseField=1）；formList/gridList/queryList 已按各自 sort 排序；`formType/queryFormType` 为字符串 text/textarea/editor/number/select/radio/checkbox/date/datetime；`queryType=='between'` + datetime → 后端 startTime/endTime，date → startDate/endDate（见 Query.ftl）；`formValidator` 仅 NotBlank/NotNull（后端注解语义，前端忽略）；前端 PageQuery 已内置 startTime/endTime/startDate/endDate/dateRange/dateTimeRange。
- 当前 CRUD 范式：`CrudPage + useCrud + fields: CrudField[]`，无独立 form.vue；CrudDialog 仅对话框、单列布局（schema 的 span 无消费方）→ **formLayout/popupType 在新表模板中不生效**（框架能力边界，记录为已知限制）。
- 枚举范式：enum-plus `Enum({...} as const)`，消费 `XXX.items` / `getLabel(XXX)` / `getDictTag(XXX)`；`utils/enum.ts` 无 EnumItem 导出。
- 组 30 变量目录含 `tableModelList`（全量表模型）与 `enumModelList`（全量枚举模型）→ api/types 桶文件可在项目生成时全量重建。
- 后端生成物契约（组 29 不在本次范围）：port 8080、context-path `/${projectName}` → 生成项目 `.env.development` 用 `http://localhost:8080/${projectName}`。
- FreeMarker 会解析 `${...}`：凡含 JS 模板字面量的静态框架文件，整文件包 `<#noparse>...</#noparse>`。
- 快照备份：`%TEMP%\template-align\{tree,flat,catalog}-{28,30,32}.json`（改造前全量内容，回滚依据）。
- 门禁 BASE：`c7de9220fff689c507130217abaf20f81b0615ec`，分支 `feat/template-align-2026-12-23`。

## 3. 方案决定

### 3.1 组 32（枚举）

- 目录 313：`enums` → `constant`（PUT /update）。
- 文件 222：fileName 保持 `${enumName}-enum.ts`，内容改为 enum-plus 风格：`export const ${enumNameAllUpper} = Enum({ KEY: { value, label } } as const)`，key 用 `enumItemNameAllUpper`，value 按 `enumItemCode?is_string` 加引号，Tab 缩进。

### 3.2 组 28（表）

- 179 `api.ts.ftl`：对齐 `api/gen/field-type.ts` 风格——去掉 disabled/ApiType 别名机制，`export const xxxApi: EnabledCrudApi<Entity, Query> = { ...createCrudApi<Entity, Query>(baseUrl) }`；baseUrl 保持 `/${moduleNameCase}/${functionName}`（与现网 `/gen/fieldType` 一致）。
- 2788 `types`：Entity 增 `id?: Key`；字段过滤 `entityBaseField==0 && primaryPk==0`；Query 字段全部可选 `?`；保留 getJSType 映射；Tab 缩进。
- 181 `index.vue.ftl`：重写为 CrudPage + useCrud + fields 范式（基准 views/gen/field-type/index.vue 与 project/index.vue）：
  - fields 由 fieldList（entityBaseField==0 && primaryPk==0）按 formKeys/gridKeys/queryKeys 成员关系派生 inForm/inSearch/inTable；tableIndex=gridFieldSort、searchIndex=queryFieldSort；
  - 组件映射 text→input（省略）、textarea/editor→textarea、number→input-number、select/radio/checkbox→同名、date→date-picker、datetime→datetime-picker；
  - 枚举字段（select/radio/checkbox）：`options: XXX.items`，表格 `table: { formatter: getLabel(XXX) }`；枚举 import 去重收集；
  - formRequired==1 → `form: { ruleList: [{ required: true, ... }] }`；gridSort==1 → `table: { sortable: 'custom' }`；
  - between+datetime 查询字段 → 虚拟字段 `dateTimeRange`（rangeFields startTime/endTime + defaultTime），between+date → `dateRange`（startDate/endDate），各取第一个，其余同类跳过；原 attr 不再进搜索；
  - initFormData：`id: null` + formList 字段（checkbox→[]，其余→''）；initQueryData：queryList 非 between 字段 + 虚拟区间字段 `[]`；
  - tableConfig：dataListApi=page、deleteApi=deleteList、deleteNameKey=`tableTemplatePropertyData['deleteNameKey']!'id'`、tableKey=`${moduleName}-${functionNameKebabCase}`；subject=tableComment；
  - import 走桶文件 `@/api`、`@/types`（项目生成时由 tableModelList 重建桶）。
- 180 `form.vue.ftl`：删除节点（DELETE /deleteList）。

### 3.3 组 30（项目）

整组重建：删除全部 174 节点（逻辑删除），按当前前端框架子集重新 add（含两个二进制，Data URL 内容取自快照）。

**范围裁剪**（生成器专属，排除）：`views/gen/**`、`views/menu-badge/**`、`business/**`、`mocks/**`、`api/gen/**`、`types/api/gen/**`、`*.test.ts`、`utils/markdown.ts`、`styles/markdown.scss`、`vitest.config.ts`、`vite-plugin-msw-inject.ts`、`pnpm-lock.yaml`、README 主页依赖。

**保留**：main.ts 入口闭包可达的全部框架文件 + 显式视图（auth/login、auth/register、user/profile、error/400~500、index、icon-search、test-echarts）+ `src/icons/svg/**`、`src/icons/iconfont/modules/**` + `src/assets/{404.png,favicon.ico}`（二进制）+ 根配置（index.html、package.json、tsconfig.json、vite.config.ts、eslint.config.js、.prettierrc.cjs、.gitignore、.env*、pnpm-workspace.yaml、auto-imports.d.ts、components.d.ts）。menu-badge 的 store/utils/types 保留（layout 依赖），api 迁至 `api/menu-badge.ts`、types 迁至 `types/api/menu-badge.ts`。

**逐文件适配（override）**：
1. `package.json`：name=`${projectName}`、version=`${projectVersion}`、description=`${projectDesc}`；移除 codemirror 系/highlight.js/markdown-it 系/msw/vitest 及对应 @types；scripts 去掉 test/test:watch；keywords 去掉 generator/code-generator。
2. `vite.config.ts`：port=`${projectPort}`；移除 mswInjectPlugin import 与调用、fs.allow README 注释块。
3. `tsconfig.json`：include 去掉 `vitest.config.ts`。
4. `.env`：`VITE_APP_TITLE='${projectDesc}'`；`.env.development`：`VITE_API_URL=http://localhost:8080/${projectName}`（去掉 VITE_ENABLE_MOCK）；`.env.production` 原样。
5. `pnpm-workspace.yaml`：去掉 msw 条目。
6. `config/menu.ts`：保留 CONSTANT_MENUS、test-echarts、icon-search、test-external、MENU_BADGE_POLL_INTERVAL；删除 MENU_BADGE_MANAGE_MENU、project-git、/gen 菜单。
7. `views/index/index.vue`：替换为简单欢迎页（`${projectDesc}` + 项目名），不依赖 markdown/README。
8. `styles/index.scss`：去掉 `@use markdown`。
9. `constant/enum.ts`：改为 FreeMarker 模板——保留 TagType/TagEffect/LAYOUT_SIZE_TYPES/LayoutSize（框架消费），删除生成器业务枚举，追加 `<#list enumModelList>` enum-plus 风格业务枚举。
10. `api/index.ts` / `types/api/index.ts`：桶文件改为 auth + menu-badge + `<#list tableModelList>` 全量表导出。
11. `store/menu-badge-store.ts`：import 路径 `@/api/gen/menu-badge` → `@/api/menu-badge`；`api/menu-badge.ts` baseUrl 改 `/menu-badge`（去掉 gen 前缀，注释同步）；`types/api/menu-badge.ts` 原样迁移。
12. `store/system-setting-store.ts`：`isOpenMenuBadge` 默认 false（生成项目无徽章后端）。
13. 其余静态文件：原样复制，含 `${` 的整文件包 `<#noparse>`。

### 3.4 SQL 与镜像

- `sql/code_generator.sql`：仅替换 `gen_template` 的 INSERT 段与 CREATE TABLE 的 AUTO_INCREMENT 值；数据取改造后 DB 中 **is_delete=0** 的全部行（全组），按 id 升序，Navicat 转义风格（`\n` `\'` `\\` `\r`，Tab 字面量）；其余表段不动。
- `template/default/frontend`：清空重建。目录名=fileName，文件名=templateName；内容=templateContent 原文；二进制解码 Data URL 落盘。组 30/28/32 三组同目录混排（沿用现状）。`template/default/backend` 不动。

## 4. Constraints

- 不改任何前后端源码、不动组 1/29/31/68/79、不动 `template/default/backend`。
- 不丢弃既有本地改动（`views/gen/template/test.vue` M、`.qoder/tmp-clean.ps1` 未跟踪）。
- 工作脚本放 `%TEMP%\template-align\`，不进仓库。
- 未经用户允许不 commit/push。
- PowerShell 读 sql 用 `-Encoding UTF8`；命令单行。

## 5. Out of scope

- formLayout 两列布局 / popupType 抽屉（当前 CRUD 框架不支持，模板忽略这两个变量）。
- generatorFunction 对前端端点的裁剪（沿用旧模板行为：全量 CRUD）。
- 后端模板组（1/29/31）与 VOC/VO_REC 组（79/68）。
- 生成项目的 pnpm install + type-check 全链路验证（作为可选加分项，不作 AC）。

## 6. AC 表

| # | 验收 | 验证命令（实际执行） | 预期 |
|---|---|---|---|
| AC-1 | 组32渲染 | `node %TEMP%\template-align\verify.mjs enum` | enumId 7/3/21 templateTest 渲染成功，产物含 `Enum({` 与 `as const)`，无 `_ENUM`/`EnumItem` |
| AC-2 | 组28渲染 | `node %TEMP%\template-align\verify.mjs table` | tableId 172/173/171 全部模板渲染成功；index.vue 含 `useCrud`/`CrudPage`，无 `useTableAction`/`entityPage`；types 含 `id?: Key` |
| AC-3 | 组30渲染 | `node %TEMP%\template-align\verify.mjs project` | preview productType=0 productIds=[19] 全部节点渲染成功（无 FreeMarker 异常） |
| AC-4 | 三链路回归 | `verify.mjs` 内 preview 三 productType 全跑 + downloadZip 项目19 成功 | zip/本地/预览共同上游 preview 无异常；downloadZip 返回 200 |
| AC-5 | DB 与快照差异受控 | `node %TEMP%\template-align\diff-report.mjs` | 仅 28/30/32 节点变化；其他组节点数与内容哈希不变 |
| AC-6 | sql 同步 | `node %TEMP%\template-align\check-sql.mjs` | sql 中 gen_template INSERT 行数=DB is_delete=0 行数；抽样 5 行内容与 DB 一致；AUTO_INCREMENT>max(id) |
| AC-7 | 镜像同步 | `node %TEMP%\template-align\check-mirror.mjs` | 镜像文件数=DB 三组文件节点数；逐文件内容与 DB 一致（二进制按字节） |
| AC-8 | G1-G5 | AGENTS.md 硬门禁命令逐条 | 全绿（源码零改动，应天然通过） |
| AC-9 | G6/G7/G9 | `git diff --stat c7de9220..HEAD`（工作区未提交则 `git status --short`）比对改动面 | 仅 sql/、template/default/frontend/、docs/superpowers/ 内文件；无凭据新增行 |

## 7. 改动面预算

- `sql/code_generator.sql`（gen_template 段）
- `template/default/frontend/**`（清空重建，约 160 文件）
- `docs/superpowers/specs/2026-12-23-frontend-template-align.md`、`docs/superpowers/plans/2026-12-23-frontend-template-align.md`
- 仓库外：%TEMP%\template-align\ 脚本与快照

## 8. 回滚方案

1. DB：用 flat-{28,30,32}.json 快照经 add/updateContent 恢复（逻辑删除的行可 SQL 置回 is_delete=0，快照含全部原 id 与内容）。
2. sql/镜像：`git checkout -- sql/code_generator.sql template/default/frontend`（BASE 已记录）；原 sql 全量备份另存 `%TEMP%\template-align\code_generator.sql.bak`。

## 9. 执行记录与决策回填（2026-12-23 实施后补记）

实施中相对原方案的偏差与补充决策，均以实际执行为准：

1. **组 28 分支验证表更换**：原拟用 171/172/173 验证枚举/区间分支，实查 DB 发现三表均无 query_item/enum_id 配置（断言前提错误，非模板缺陷）。改用 **157（gen_enum，project 19，含枚举+查询项）** 验证枚举 options/getLabel/inSearch 分支，**125（gen_base_class，project 16，createTime between+datetime）** 验证 dateTimeRange/rangeFields 分支。未改任何 gen_table_field 配置数据。
2. **组 30 闭包扫描补入口**：CRUD 基建（crud 8 组件、api/common/index.ts、utils/enum.ts、vite-env.d.ts）仅被 views/gen 消费，会被排除规则挡住 → 扫描器显式追加为入口。最终 **153 文件 + 55 目录（含根）= 208 节点**，0 未解析依赖、无 views/gen 泄漏。
3. **组 30 templateName 方案**：文本文件 templateName = src 相对路径 `/`→`-`（如 `api-auth-index.ts`，根文件用原名），全组唯一性校验通过；二进制取**当前前端文件字节**重新 base64（非旧快照）。`src/icons/svg` 在当前前端不存在，未纳入。
4. **noparse 显式清单**：原“含 `${` 即 noparse”启发式会误伤含 FreeMarker 插值的 override → 改为非 override 源文件自动 noparse；override 中仅 `src/api/menu-badge.ts`（JS 字面量 `${baseUrl}`）显式 noparse。
5. **依赖裁剪补充**：fast-glob 未被任何保留文件使用、codemirror/markdown/highlight 仅用于排除区、VITE_ENABLE_MOCK 无消费方 → 一并从生成 package.json/.env.development 移除。
6. **sql 全量存活行 = 812**：`/gen/template/list` 端点不存在；`/page` 走 voPage 只返回叶子节点，不可用于导出。改用 IDEA MCP 导出全部 is_delete=0 的 id 清单，经 detailList 分批取全量 VO 重生成 INSERT 段；AUTO_INCREMENT=3132（maxId=3131）。check-sql 全量 **812 行 × 13 列**与 DB 逐字段全等（强于原 AC-6 抽样 5 行）。
7. **镜像 157 文件**（组30 153 + 组28 3 + 组32 1），逐文件文本全等/二进制字节等校验通过。组 28 镜像路径中的 `vue/` 层级来自存量 templateName（`vue/api.ts.ftl`），非新增目录。
8. **templateTest 载体**：templateId 必填，组 30 预渲染借旧节点 2744 作载体（先 detail 再覆盖 templateContent）。
9. **门禁结果**：G1 exit 0；G2 exit 0（1 个存量 warning：DataTable.vue vue/require-default-prop）；G3 7 文件 132 用例全过；G4/G5 exit 0；G6 改动面 128 tracked + 126 untracked 全部在预算内（test.vue 为既有本地改动）；G7 命中 2 行均为 `password: ''` 空表单初始值与校验规则数组（误报，无真实凭据）；G8 无新 commit；G9 门禁路径全部存活。临时文件 template-live-ids.csv 已删除。
10. **最终差分**：组28 old 14→now 13（改 179/2788/181 内容，删 180）；组30 old 174→now 208（整组重建）；组32 改 313 名称（enums→constant）与 222 内容；组 1/29/31/68/79 与基线树深比全等。preview：组28 9 文件节点、组30 189 文件节点；downloadZip 项目19 返回 200，zip 189 条目校验正常。
11. **CRLF 缺陷与修复（用户反馈 App.vue 幻影红点后排查）**：build-30 直读磁盘工作区文件（git autocrlf  checkout 为 CRLF）写库，偏离旧模板全 LF 约定（旧 174 节点 0 CR；新 151 文本节点中 109 含 CRLF）。vue-codemirror 在 tab 切换时 `setDoc` 派发 CRLF 文本，CodeMirror 内部归一为 LF 后经 `update:modelValue` 回写，触发会话域红点侦测的“同 id 内容变化”→ 未编辑也亮红点。修复：`fix-crlf.mjs` 经 `PUT /updateContentBatch` 将 109 节点归一 LF（复核 0 CR），重跑 export-sql/check-sql（812×13 全等）/sync-mirror（157 文件）/diff-report（未受影响组仍深比全等）；G6/G7 复核通过。**教训：从磁盘复制源码进模板时必须先归一行尾为 LF。**