# 删除默认前端枚举模板组（组 32）

## 0. 元信息

| 项 | 值 |
|---|---|
| ID | SPEC-2026-12-23-001 |
| 状态 | 已交付 |
| 关联 plan | 无（bounded 任务，设计已在会话中获批） |
| 基线 commit | `9d170fd8896efcdeb8672af7d21b9f0b55cafdc8`（分支 `feat/remove-enum-template-2026-12-23`） |
| owner / 评审人 | yanggu / AI 实施 + 用户确认 |
| **分层落点** | `template-only`（+ DB 数据与 sql 导出，零源码改动） |
| 影响数据库 | 是：`gen_template`（4 行逻辑删）、`gen_template_group`（id=32 逻辑删）、`gen_project`（id=29 的 `enum_template_group_id` 置 NULL） |

---

## 1. Goal（目标）

**一句话**：删除默认前端模板集中的枚举模板组 32（DB 逻辑删 + sql 重导 + 镜像重建），使生成项目不再产出零消费的逐枚举 `*-enum.ts` 文件。

### 背景与动机

组 32 唯一模板文件 `enum.ftl`（节点 222）产出 `${enumName}-enum.ts`，内容仍是旧 API（`EnumItem[]` + `@/utils/enum`），与当前前端 `constant/enum.ts` 的 `Enum({...} as const)` 单文件桶不符；组 30 的 `constant/enum.ts` 模板已经由 `enumModelList` 循环生成全部业务枚举，组 32 产物在生成项目里零 import。保留它只带来双维护成本。

### 成功判据

镜像文件数 157 → 156（少 `${frontendPath}/src/constant/enum.ftl`）；sql `gen_template` 存活行 812 → 808；其余模板组深比不变。

---

## 2. Inputs（上下文锚点）

| 类型 | 路径 / 名称 | 与本次的关系 |
|---|---|---|
| 复用不改 | `TemplateGroupServiceImpl.deleteList`（级联逻辑删模板与属性，先 `checkReference`） | 删组入口，**必须先解绑项目**否则抛"模板组已被项目引用，不能删除" |
| 复用不改 | `ProjectServiceImpl.update` + `ProjectEntity.enumTemplateGroupId`（`updateStrategy=ALWAYS`） | PUT `/gen/project/update` 传 null 可落库 |
| 需要改动 | `sql/code_generator.sql` | 三个区间：gen_template / gen_template_group / gen_project |
| 需要改动 | `template/default/frontend/**` | 镜像重建，删 1 文件 |
| 数据契约 | 组 32 节点：311/312/313（目录）+ 222（`enum.ftl`）；组 32 无属性行（已直查 DB 确认） | 逻辑删对象 |
| 接口 | REST base `http://localhost:8888/code-generator`；`PUT /gen/project/update`、`DELETE /gen/templateGroup/delete?id=32`、`GET /gen/template/tree`、`POST /gen/generator/preview` | 实施与验证通道 |
| 复用脚本 | `%TEMP%\template-align\{api,export-sql,sync-mirror}.mjs` | 对齐任务遗留的可复用导出/镜像脚本 |

**关键事实（已实测）**：
- 绑定组 32 的项目是 **29（vo-rec-manage-ui）**，不是 19；项目 19 的 `enumTemplateGroupId` 已为 null。
- 组 31 是 **Java 枚举模板组**（backend，项目 16/28/34 绑定），不在本次范围。
- sql 的 `gen_template_group` 区间**保留 is_delete=1 的历史行**（与 gen_template 只导存活行不同），故组 32 行应置 `is_delete=1` 而非移除。
- 节点 313 当前 fileName 为 `constant`（旧快照 flat-32.json 里的 `enums` 已过期）。

---

## 3. Constraints（约束）

### 3.1 项目固有约束

- 门禁 G1–G9 逐条实跑（AGENTS.md §0）；G7 基于 diff 新增行；G6 用 `--name-status` 全路径比对预算。
- DB 变更只走后端 REST API（后端经 IDEA Debug 运行中），不直写 DB。
- 模板内容行尾一律 LF（pitfalls：写库前归一 CRLF）。

### 3.2 本次变更特有约束

- **零源码改动**：前后端 Java/TS/Vue 源码一律不动。
- 工作区既有未提交改动（`ProjectVO.java`、`ProjectMapper.xml`、`project/index.vue`、`test.vue`、`.qoder/tmp-clean.ps1`）**不纳入本次 commit**，原样保留。
- 操作顺序硬约束：先解绑项目 29 → 再删组 32（`checkReference` 会拒绝带引用的删除）。
- 不动 `template/default/backend`、组 1/28/29/30/31/68/79 及其余任何组。

---

## 4. Out of scope（明确不做）

- [ ] 不退役枚举生成产品功能：`EnumGenerator`、`TemplateGroupTypeEnum.ENUM`、枚举管理页、项目表单"枚举模板组"下拉全部保留。
- [ ] 不删 DB 列 `enum_template_group_id`、不改 schema。
- [ ] 不动组 31（Java 枚举模板）与其他项目（16/28/34）的绑定。
- [ ] 不 push（提交后等用户另行指示）。

---

## 5. Acceptance Criteria（验收标准）

`<BASE>` = `9d170fd8896efcdeb8672af7d21b9f0b55cafdc8`；脚本目录 `%TEMP%\template-align\`。

| AC-ID | 验收标准（可观测结果） | 验证命令 | 层级 | 状态 |
|---|---|---|---|---|
| AC-RE-01 | 失败路径：带项目引用的模板组删除被拒（"模板组已被项目引用，不能删除"），DB 无变化。原目标组 32 因项目 29 已被外部提前解绑而不可复现，改用仍有活引用（项目 16/28/34）的组 31 验证同一守卫 | `node %TEMP%\template-align\refusal-31.mjs` | contract | ✅ |
| AC-RE-02 | 组 32 逻辑删后：`templateGroup/detail?id=32` 报 DATA_NOT_EXIST；`template/tree?templateGroupId=32` 空；项目 29 `enumTemplateGroupId=null` | `node %TEMP%\template-align\verify-32.mjs` | contract | ✅ |
| AC-RE-03 | sql：gen_template 808 条 INSERT 且不含 id 311/312/313/222；组 32 行 is_delete=1；项目 29 行 enum 位 NULL；AUTO_INCREMENT=3132 不变 | `node %TEMP%\template-align\check-sql-32.mjs` | static | ✅ |
| AC-RE-04 | 镜像 156 文件、不含 `enum.ftl`、逐文件与 DB 全等 | `node %TEMP%\template-align\sync-mirror.mjs`（内置逐文件校验） | static | ✅ |
| AC-RE-05 | 回归：组 28/30 与对齐终态 db-templates-live.json 逐字段全等；组 1/29/31/68/79 与 baseline 深比全等 | `node %TEMP%\template-align\diff-32.mjs` | contract | ✅ |
| AC-RE-06 | 回归：项目 19 preview（enumIds=[-1] 跳过枚举段，见 §11）产物含 `constant/enum.ts` 且不含逐枚举 `*-enum.ts` | `node %TEMP%\template-align\preview-32.mjs` | contract | ✅ |
| AC-RE-07 | G1–G5 全绿 | AGENTS.md §0 对应命令逐条 | static/unit | ✅ |
| AC-RE-08 | G6 无预算外文件；G7 无凭据命中；G8 无输出；G9 路径存活 | AGENTS.md §0 对应命令（G6 用 `--name-status`） | static | ✅ |

覆盖率：✅ 8 / 🟡 0 / ⬜ 0。

### 5.1 三类非 happy path

| 类别 | 对应 AC |
|---|---|
| 失败路径 | AC-RE-01（带引用删除被拒） |
| 空集与边界 | AC-RE-02（删后 tree 为空集）；组 32 无属性行（级联删空集不报错） |
| 回归承诺 | AC-RE-05（其余组深比）、AC-RE-06（项目 19 生成链路）；zip/本地写盘与 preview 共同上游未改源码，仅数据变化 |

---

## 6. 影响面与风险

### 6.1 改动面清单（diff 预算）

| 文件 | 预期改动 | 预期行数级别 |
|---|---|---|
| `sql/code_generator.sql` | 三个区间更新 | ~15 行净变化（删 4 条 INSERT + 改 2 行） |
| `template/default/frontend/${frontendPath}/src/constant/enum.ftl` | 删除 | 1 文件 |
| `docs/superpowers/specs/2026-12-23-remove-frontend-enum-template.md` | 新增（本文件） | ~150 行 |

**实际 diff 校验命令**：
```powershell
git diff --name-status <BASE>..HEAD
```
（`--stat` 长路径会截断，历史已翻车，改用 `--name-status` + 脚本判定。）

### 6.2 数据库 / 配置 / 依赖变更

| 项 | 内容 | 迁移与回滚方式 |
|---|---|---|
| DDL | 无 | — |
| 数据 | 组 32 + 4 节点逻辑删；项目 29 解绑 | 逻辑删可逆：`is_delete` 置回 0 + 绑定恢复 32 |
| 配置/依赖 | 无 | — |

### 6.3 风险与降级

| 风险 | 概率 | 影响 | 应对 |
|---|---|---|---|
| 项目 29 用户仍想逐枚举生成 | 低 | 枚举页生成入口提示未绑定 | 功能保留，可自建/复制枚举模板组重新绑定 |
| sql 手工改行破坏转义 | 低 | 初始化脚本损坏 | 用值分词器按列位替换 + check-sql-32 全量解析校验 |

---

## 7. 回滚方案

| 步骤 | 操作 | 验证回滚成功 |
|---|---|---|
| 1 | DB：`gen_template` id 311/312/313/222 与 `gen_template_group` id 32 的 is_delete 置 0（经 IDEA MCP 或 API 重建）；项目 29 enumTemplateGroupId 恢复 32 | `verify-32.mjs` 反向断言 |
| 2 | `git revert <本次 commit>` 恢复 sql 与镜像 | `check-sql-32.mjs` 反向 + sync-mirror 157 文件 |

**兼容性说明**：逻辑删未物理清除数据，回滚无需重建内容；删除前快照存于 `%TEMP%\template-align\`（flat-32.json 已过期，实施时另存 live 快照）。

---

## 8. Verification Hooks 汇总（门禁映射）

```powershell
cd yanggu-code-generator-frontend; npm run type-check
cd yanggu-code-generator-frontend; npm run lint
cd yanggu-code-generator-frontend; npm run test
cd yanggu-code-generator-backend; mvn -q test-compile
cd yanggu-code-generator-backend; mvn -q test
```

待自动化清单：无（本 spec 全部 AC 已脚本化）。

---

## 9. 交付检查清单

- [x] §5 每条 AC 实跑并记录输出
- [x] 实际 diff 与 §6.1 一致，既有本地改动未混入 commit
- [x] G1–G9 全绿并粘贴输出摘要（G2 因 `npm run lint` 带 `--fix` 会改写用户 WIP，等价改跑 `npx eslint src/`，exit 0）
- [x] 门禁路径 `git cat-file -e` 验存活
- [x] spec 状态置「已交付」

---

## 10. 决策记录（ADR-lite）

### 决策 1：只删默认前端枚举模板组，不退役枚举生成功能
- **选择**：删除组 32（数据+sql+镜像），保留 `EnumGenerator`、枚举 UX、`TemplateGroupTypeEnum.ENUM`、DB 列。
- **理由**：用户意图是"这份默认模板意义不大"，而非废弃产品能力；枚举配置仍是组 30 `enumModelList` 的数据源，必须保留。
- **否决方案**：全链路退役（删后端策略与前端入口）/ 连类型与 DB 列一起删。
- **否决理由**：超出用户意图；影响存量 type=2 组（组 31 Java 枚举仍在使用）与校验链路，风险不对等。
- **重新评估触发条件**：未来确认无任何项目需要逐枚举产物、且决定收敛枚举生成能力时。

### 决策 2：sql 中组 32 行置 is_delete=1 而非移除
- **选择**：保留行、翻转 is_delete，与 `gen_template_group` 区间既有"含逻辑删历史行"的导出惯例一致。
- **否决方案**：从 sql 移除组 32 行。
- **否决理由**：该区间存量就含 is_delete=1 的行（44~91 等），移除会造成导出惯例分叉。

---

## 11. 偏差与后续登记

| 类型 | 内容 | 处理方式 |
|---|---|---|
| 事实纠偏 | 设计阶段假设"项目 19 绑定组 32"，实测绑定方为项目 29，项目 19 已为 null | 已按实测更新 §2/§3 |
| 快照过期 | flat-32.json 中节点 313 目录名 `enums` 已过期，DB 现为 `constant`；tree-28/30.json 是对齐**前**快照，回归基线改用对齐终态 db-templates-live.json | diff-32.mjs 已按此实现 |
| 外部解绑 | 项目 29 的 enum_template_group_id 于 15:43:09 被本会话之外的操作置 null（早于 15:43:28 的删组），疑似用户经 UI 操作；导致 dry-refusal 尝试直接完成删除，解绑步骤无需再执行 | 终态与目标一致；失败路径改用组 31 验证（refusal-31.mjs）；待用户确认解绑来源 |
| 存量行为 | 项目 19 有枚举但枚举绑定在本次变更前已为 null，全量 preview 按设计报"未配置枚举模板组"（PreviewBuilder.enumListPreview，有对应单测），非本次回归 | preview-32.mjs 用 projectFilter.enumIds=[-1] 零命中跳过枚举段 |