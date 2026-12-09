# 生成链路包结构归位：service/support → service/generator

## 0. 元信息

| 项 | 值 |
|---|---|
| ID | SPEC-2026-12-09-001 |
| 状态 | 草案（待评审） |
| 关联 plan | `docs/superpowers/plans/2026-12-09-generator-package-consolidation.md`（待本 spec 通过后出） |
| 关联 SDD ledger | `.superpowers/sdd/2026-12-09-generator-package-consolidation/progress.md` |
| 基线 commit | **不在本文档写死**，见 §0.1 前置条件 P-1 的取值方式 |
| owner / 评审人 | 用户（评审人）／ AI（实施） |
| **分层落点** | `backend-only`（+ 1 行 `AGENTS.md` 文档同步） |
| 影响数据库 | 否 |

### 0.1 前置条件（不满足则本 spec 的门禁全部失效）

| # | 前置条件 | 验证命令（已实测） | 实测结果 |
|---|---|---|---|
| P-1 | 上一轮未提交的 generator 迁移（含 `EnumService.enumList` default 方法、`TemplateServiceImpl.entityList` 缩进、`sql/code_generator.sql`）**必须先单独提交**，再由实施者记录 `BASE = git rev-parse HEAD` | `git status --short` | 当前有 4 个 staged rename + 5 个 modified。**若直接取 `a3edf0a` 当 BASE，§5 的 diff 类断言会把这批无关改动算进本变更**，G6 越界判定与 AC-PKG-08「纯移动」同时失效 |
| P-2 | `BASE` 禁止用 `HEAD~1`（AGENTS.md §0 执行纪律） | `git rev-parse HEAD` | 本 spec 撰写时 HEAD = `a3edf0a506b7165eb8d6b5492107b402fbec22b5`；实施时以 P-1 提交后的新 SHA 为准 |
| P-3 | 实施前必须在 feature 分支或 worktree 上，不在 master 直改（AGENTS.md §5.2） | `git rev-parse --abbrev-ref HEAD` | 当前 `master`，需先建分支 |

> **本文档所有 `<BASE>` 占位符**均由 P-1 的提交 SHA 填充；未填占位符的命令不得声称已验证。

---

## 1. Goal（目标）

**一句话**：把 `service/support` 下剩余 **7 个主类 + 7 个测试类**移入 `service/generator`（main 与 test 各自镜像），使 `service.support` 包在 `src/main` 与 `src/test` 下**完全消失**，且全程不改任何方法体。

### 背景与动机

上一轮迁移已把 `ProductGenerator` 接口提到 `service/`、4 个策略类移入 `service/generator/`，但 `service/support` 里剩下的 7 个类**全部只服务代码生成链路**（已 grep 确认调用方仅 `service/generator/*` 与 `service/impl/GeneratorServiceImpl`、`VariableCatalogServiceImpl`）。留着一个语义空泛的 `support` 容器，等于让下一轮改动继续往垃圾桶里塞。

更硬的动因：**当前工作区后端编译是红的**。`ProductGeneratorTest` 仍在 `service.support` 包，却调用已迁走的 `service.generator.ProductGenerators#initGeneratorMap()`（package-private）：

```
[ERROR] .../service/support/ProductGeneratorTest.java:[240,26] initGeneratorMap()
        在 ...service.generator.ProductGenerators 中不是公共的; 无法从外部程序包中对其进行访问
```

这不是本 spec 新引入的缺陷，而是"移动只做一半"的直接后果。**测试类与被测类同包**是它原本的写法，所以把测试一并归位既是收尾，也是修复这条编译错误的最小改动。

### 成功判据

`mvn -q test-compile` 从 exit 1 变 exit 0，且 `git diff -w <BASE>..HEAD -- "*.java"` 里除 `package` / `import` / 注释行外**零命中**。

---

## 2. Inputs（上下文锚点）

| 类型 | 路径 / 名称 | 与本次的关系 |
|---|---|---|
| 需要移动（main，7 个） | `service/support/{DataModelBuilder,DownloadHandler,PreviewBuilder,PreviewTreeBuilder,TemplateModelMapping,TemplatePathResolver,VariableCatalogBuilder}.java` | 改目录 + 改 `package` 行，方法体不动 |
| 需要移动（test，7 个） | `src/test/.../service/support/{DataModelBuilderTest,DownloadHandlerTest,PreviewBuilderBatchTest,PreviewBuilderRenderTest,ProductGeneratorTest,VariableCatalogBuilderTest,VariableCatalogBuilderValueTest}.java` | 同上；`ProductGeneratorTest` 另删 4 行已变同包的 `service.generator.*` import |
| 需要改引用 | `service/generator/{EnumGenerator,ProjectGenerator,TableGenerator}.java` | 各删 2 行 `import ...service.support.{DataModelBuilder,PreviewBuilder}`（迁后同包） |
| 需要改引用 | `service/impl/GeneratorServiceImpl.java` | L19 通配 import 改显式；L28 注释「委托 support 协作组件」改词 |
| 需要改引用 | `service/impl/VariableCatalogServiceImpl.java` | L15、L16 两行 import 改包名 |
| 复用不改 | `service/ProductGenerator.java`（策略接口） | 决策 1：留在 `service` 根 |
| 复用不改 | `service/generator/{ProductGenerators,EnumGenerator,ProjectGenerator,TableGenerator}.java` | 除删 import 外不动；`ProductGenerators#initGeneratorMap()` **保持 package-private**（决策 3） |
| 关键链路 | `GeneratorService.preview(...)` → zip 下载 / 服务器本地写盘 / （规划中的）MCP 工具面 | 见 §5.1 回归承诺第三条 |
| 已有测试 | 后端 10 文件 / **65 个 `@Test`**（已实测）；前端 6 文件 / 90 用例 | 用例数只许不减（AC-PKG-05） |

**共同上游 / 关键链路**：`PreviewBuilder` 是三条产物链路的共同上游。本变更**只改它的包名**，不改 `preview` 返回类型、不改其私有预览方法（AGENTS.md §6 禁区）。

**不需要额外配置的判定依据（已实测）**：全仓 `@ComponentScan` 零命中，`CodeGeneratorApplication` 仅有 `@MapperScan("com.yanggu.code.generator.mapper")`；`src/main/resources/**` 里 `service.support` / `service.generator` / `packagesToScan` 零命中。故 Spring 组件扫描根仍为 `com.yanggu.code.generator`，新包自动被覆盖，**无需改任何配置**。

---

## 3. Constraints（约束）

### 3.1 项目固有约束（不可协商）

- **分层与包结构**：AGENTS.md §2.1 现写明「service 接口；impl 子包；**support 子包放支撑组件**」。本变更直接与该句冲突 → 按 AGENTS.md §7，**必须同批改 `AGENTS.md` L61**，不得静默按新结构行事（AC-PKG-09）。
- **禁区**（AGENTS.md §6）：不得改 `GeneratorService.preview` 的返回类型与私有预览方法；不得动 FreeMarker 沙箱 `?new` 禁用；不得"修复" `vue/no-mutating-props`；本次不夹带删除链路的 K 系缺陷。
- **Windows 硬约束**（AGENTS.md §5.3）：所有验证命令**保持单行**，禁止反引号续行接管道；`bash` 被 WSL 劫持，本 spec 不需要 bash 脚本。
- **门禁纪律**（AGENTS.md §0）：G7 必须基于 diff 而非全文；G9 必须逐个 `git cat-file -e` 验 pathspec 存活；G6 禁用 `HEAD~1`。
- **不自行提交**：AI 不得 `git commit` / `push`，含 P-1 那次前置提交（AGENTS.md §5.2 + 用户既有约定）。

### 3.2 本次变更特有约束

- **兼容性**：`service.support` 无任何外部消费方（全仓 grep 确认），且产物是单体 jar，无 SDK 发布 → 允许直接删包，**不留 `@Deprecated` 转接类**。
- **移动方式**：必须用 `git mv`，禁止「删旧建新」（后者丢历史，AC-PKG-07 会红）。
- **不得触碰的文件或链路**：
  - `service/ProductGenerator.java` 的接口方法签名；
  - `ProductGenerators#initGeneratorMap()` 的可见性（保持 package-private，见决策 3）；
  - `DownloadHandler` 的 `ResponseEntity` 返回类型（§11 已登记为后续项，本次不改）；
  - `GeneratorServiceImpl#templateTest` / `testDataModel` 的业务逻辑；
  - `docs/superpowers/specs/2026-11-20-*`、`2026-11-22-*` 里出现的历史路径 `service/support/Xxx.java` —— 它们是当时的真相快照，**禁止回改**（spec-template §3.1）。
    例外注意：`plans/2026-11-20-generator-api-unification.md` **当前正在被你自己编辑**（实测 ` M`，`+172/−115`），它不属于“冻结快照”；但修改权仍在你手上，AI 不得顺手改（详见 §11 最后一行）。
- **性能上限**：无运行时影响；`mvn -q test` 耗时应与基线同量级（纯包移动不新增类加载成本）。
- **安全边界**：不涉及凭据、不落盘、不返回新字段。`DataModelBuilder` 里 `setDatabasePassword(...)` 属既有行为，本变更不改（G7 已实测：`git diff a3edf0a` 无凭据新增行）。

---

## 4. Out of scope（明确不做）

- [ ] 不改 `ProductGenerator` 接口的位置与签名（决策 1 已定为留在 `service` 根）。
- [ ] 不把 `PreviewTreeBuilder` / `TemplatePathResolver` / `VariableCatalogBuilder` 挪去 `util`，也不给它们改名成 `XxxUtil`（决策 2）。
- [ ] 不在 `service/generator` 下再分子包（`render/`、`catalog/`）；11 个文件未达拆分阈值（决策 4）。
- [ ] 不改 `GeneratorService` / `GeneratorController` 的任何签名与端点。
- [ ] 不修 `DownloadHandler` 的 web 层概念下沉问题（§11 登记）。
- [ ] 不把两处重复 `new VariableCatalogBuilder()` 改成 bean 或静态方法（§11 登记）。
- [ ] 不动前端任何文件；不修前端 lint 基线错误（§11 登记）。
- [ ] 不改历史 spec / plan 文档里的 `service/support` 路径引用。
- [ ] 不新增测试用例、不删测试用例、不改测试断言。

---

## 5. Acceptance Criteria（验收标准）

> 命令中 `<BASE>` 由 §0.1 P-1 填充。路径均相对仓库根 `F:\project\idea\self\yanggu-code-generator`。
>
> ⚠️ **表格内 `\|` 是 markdown 转义符，不是正则**。复制本表命令去执行前必须把 `\|` 改回 `|`，否则正则里的 `\|` 会被当成**字面量竖线**，过滤器几乎不生效。
> 实测对照：AC-PKG-06 用 `\|` 版命中 **81 行**（假失败），用 `|` 版命中 **16 行**（正确）。**§8 的 code block 是未转义的权威可跑版本，优先从那里复制。**

| AC-ID | 验收标准（可观测结果） | 验证命令 | 层级 | 状态 | 覆盖情况 |
|---|---|---|---|---|---|
| AC-PKG-01 | 7 个主类新路径存在且 `package` 行全为 `service.generator`；`service/generator` 下 main 共 **11** 个 java 文件（= 7 个迁入 + 4 个基线已在的 `EnumGenerator`/`ProjectGenerator`/`TableGenerator`/`ProductGenerators`；`ProductGenerator` 接口在 `service` 根不计） | `Get-ChildItem -Recurse -Path yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/generator -Filter *.java \| ForEach-Object { "$($_.Name) => $((Get-Content $_.FullName -TotalCount 1).Trim())" }` | static | ✅ 已双向验证（实施实测 main=11 / test=7；原写 10 漏数 `ProductGenerators`，属本文档 off-by-one，见 §11） | 主目标 |
| AC-PKG-02 | `src/main` + `src/test` 的 java 源码里 `service.support` 残留引用数为 **0**（基线为 23） | `(Get-ChildItem -Recurse -Path yanggu-code-generator-backend/src -Filter *.java \| Select-String -Pattern "service\.support").Count` | static | ✅ 已双向验证 | 编译前置 |
| AC-PKG-03 | `service/support` 目录在 main 与 test 下均已消失 | `Test-Path yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support; Test-Path yanggu-code-generator-backend/src/test/java/com/yanggu/code/generator/service/support` | static | ✅ 基线 True/True | 包清空 |
| AC-PKG-04 | **后端编译从红转绿**：`mvn -q test-compile` 退出码 0 | `cd yanggu-code-generator-backend; mvn -q test-compile` | static | ✅ 基线已实测 exit 1 | 本 spec 的硬结果 |
| AC-PKG-05 | 后端单测全绿，且 `@Test` 计数 **≥ 65** | `cd yanggu-code-generator-backend; mvn -q clean test` ; `(Get-ChildItem -Recurse -Path yanggu-code-generator-backend/src/test -Filter *.java \| ForEach-Object { (Select-String -Path $_.FullName -Pattern "^\s*@Test" -AllMatches).Count } \| Measure-Object -Sum).Sum` | unit | ✅ 已实测：`mvn -q clean test` exit 0，10 份 surefire 报告 / TestsRun=65 / Failures+Errors+Skipped=0，静态 `@Test` 同为 65 | 行为不变 |
| AC-PKG-06 | 纯移动：diff 中除 `package` / `import` / 注释行外**零代码行变动**（**务必用未转义 `\|`→`|` 版本**，权威形式见 §8） | `git diff -w <BASE>..HEAD -- "yanggu-code-generator-backend" \| Select-String -Pattern "^[+-][^+-]" \| Where-Object { $_.Line -notmatch "^[+-]\s*(package \|import \|//|/\*\|\*)" }` | static | ✅ 已双向验证 | 防夹带 |
| AC-PKG-07 | 历史保留：14 个文件全部以 rename 呈现，无 `A`/`D` 孤立项 | `git diff -M --name-status <BASE>..HEAD \| Select-String -Pattern "^[AD]\s+.*service[\\/]support"` | static | ✅ 已实测：commit `ede0402` 上该命令 **无输出**，14 行均为 `rename … (95%–99%)` | 可回溯性 |
| AC-PKG-08 | 迁移后的 `ProductGeneratorTest` 在新包下能编译并通过 —— 即 package-private 访问已随同包恢复、AC-PKG-04 的红色根因已消除 | `cd yanggu-code-generator-backend; mvn -q test "-Dtest=ProductGeneratorTest"` | unit | ✅ 已实测（全量 `clean test` 含该类 15 个用例全绿；`initGeneratorMap()` 可见性一字未改） | 可见性修复 |
| AC-PKG-09 | `AGENTS.md` §2.1 不再声明 `support` 子包 | `Select-String -Path AGENTS.md -Pattern "support 子包"` | static | ✅ 基线命中 L61 | 文档一致 |
| AC-PKG-10 | 门禁 pathspec 全部存活（防假绿死门禁，pitfalls P-022） | `git cat-file -e "<BASE>:yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support/PreviewBuilder.java"; git cat-file -e "HEAD:yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/generator/PreviewBuilder.java"` 两条均 exit 0 | static | ✅ 已实测（新路径需实施后第二次验） | 门禁可信 |
| AC-PKG-11 | 前端三门禁不退化：type-check exit 0、test 90 全绿、lint 错误数**仍为 1 且不新增** | `cd yanggu-code-generator-frontend; npm run type-check; npm run test; npm run lint` | static | ✅ 基线已实测（见 §5.3） | 无跨界污染 |
| AC-PKG-12 | G7 凭据：diff 新增行无凭据 | `git diff <BASE>..HEAD \| Select-String -Pattern "password\s*[:=]\s*['""]?\S"` | static | ✅ 已双向验证（正则全文命中 13 行，diff 命中 0） | 安全门禁 |
| AC-PKG-13 | G8 commit 规范：本变更全部 commit message 合规 | `git log --no-merges --format="%s" <BASE>..HEAD \| Where-Object { $_ -notmatch "^(feat\|fix\|perf\|refactor\|docs\|test\|chore\|style\|build\|revert)(\(.+\))?: " }` | static | ✅ 命令形状已验证 | 可归因 |
| AC-PKG-14 | G6 diff 越界：实际 diff 文件集 = §6.1 清单，共 **20** 个文件 | `git diff -M --name-only <BASE>..HEAD` | static | ✅ 已实测：实现 commit `ede0402` = **恰好 20 条**（14 R + 6 M），forbidden 命中 0；文档修正另起一笔（见 §11 的 plan 不是只读快照） | 范围纪律 |

**覆盖率统计**：✅ 可跑 13 条 / 🟡 待手工 1 条 / ⬜ 0 条（共 14 条）。
唯一保留 🟡 的是 §5.1 失败路径③（bean 装配）——无自动化路径，已进 §8 待自动化清单，只能靠手工步骤 1。
其余 4 条原 🟡（AC-PKG-05/07/08/14）均已在实施后转 ✅ 并附上实测数字。

> ⚠️ **AC-PKG-05 的命令已加 `clean`**（实施后修正）：不带 `clean` 时 `target/test-classes` 里的旧包名 class 会被 surefire 一并执行，实测得到 13 份报告 / 85 用例的假数据（含 3 份 `service.support.*`），见 §11。

### 5.1 必须包含的三类"非 happy path"AC

| 类别 | 要求 | 本 spec 中的对应 AC |
|---|---|---|
| **失败路径** | ① 漏改 import / package → 编译失败；② 漏 `git mv` → 历史丢失；③ 包移动导致扫描丢 bean → 启动/装配失败；④ `initGeneratorMap` 被"顺手"改 public → 可见性扩张 | ① AC-PKG-02 + AC-PKG-04；② AC-PKG-07；③ **仅能靠 §8 手工步骤 1 兼顾**（后端零 `@SpringBootTest`，无自动化手段，已进 §8 债务台账）；静态兜底为 AC-PKG-02（零残留引用）+ §6.2（实测无 `@ComponentScan` 覆盖）；④ AC-PKG-06（可见性变更是代码行，会被该命令命中） |
| **空集与边界** | ① `service/support` 目录变空集 → 必须真删；② main `service/generator` 恰好 **11** 个文件（= 7 个迁入 + 4 个原已存在的 `EnumGenerator`/`ProjectGenerator`/`TableGenerator`/`ProductGenerators`；注：`ProductGenerator` 接口在 `service` 根，不在此计数内）；③ test `service/generator` 恰好 7 个文件（= 5 + 2 迁入）；④ 残留引用从 23 → 0 | ① AC-PKG-03；②③ AC-PKG-01（同命令数行数即得 ③，把 `-Path` 换成 test 目录）；④ AC-PKG-02 |
| **回归承诺** | 不该被影响的既有链路，逐条抽验 | **(a)** `GeneratorService.preview` → 由 `PreviewBuilderBatchTest`/`PreviewBuilderRenderTest`/`DataModelBuilderTest`/`DownloadHandlerTest` 共 **4 个测试类**守护（AC-PKG-05）；**(b)** zip 下载与服务器本地写盘两条链路共用 `DownloadHandler`，`DownloadHandlerTest` 守护（AC-PKG-05）；**(c)** **MCP 工具面链路尚不存在**（仅 `2026-11-12` 设计文档），故本变更实际只有 2 条消费端，第三条以「无代码可回归」显式排除，登记进 §11；**(d)** 变量目录面板 `VariableCatalogServiceImpl` → `VariableCatalogBuilderTest`/`VariableCatalogBuilderValueTest`/`VariableCatalogServiceTest` 守护（AC-PKG-05） |

### 5.2 验证命令的双向证据（本 spec 撰写期已实际执行）

| 命令 | 负向（应无输出/命中） | 正向（应命中） |
|---|---|---|
| AC-PKG-02 残留计数 | 目标态 0（待实施） | 基线实测 **23** ✔ 能命中 |
| AC-PKG-03 Test-Path | — | 基线实测 **True / True** ✔ |
| AC-PKG-04 mvn test-compile | 目标 exit 0 | 基线实测 **exit 1** ✔ 报出 `initGeneratorMap` 可见性错误 |
| AC-PKG-06 纯移动过滤 | 目标无输出 | 对 `a3edf0a` 的**当前工作区**跑该命令（未转义 `|` 版）命中 **16 行**真实代码变更（`EnumService.enumList` default 化、`TemplateServiceImpl.entityList` 重排），证明过滤器不会把所有改动误判为空 ✔ —— 也正是 P-1 必须先提交的实证 |
| AC-PKG-06 转义负面对照 | — | 同一命令把 `\|` 直接当正则用 → 命中 **81 行**，✗ 说明转义写法会让门禁假失败，必须用 §8 的未转义版 |
| AC-PKG-09 AGENTS grep | 目标无输出 | 基线命中 **L61** ✔ |
| AC-PKG-10 cat-file | 新路径在 `<BASE>` 不存在 → exit 128 已实测 | 旧路径 `HEAD:...support/PreviewBuilder.java` → exit 0 ✔ |
| AC-PKG-12 G7 正则 | diff 命中 0 ✔ | 全文 `sql/code_generator.sql` 命中 **13** ✔ 证明正则未写坏 |
| AC-PKG-13 G8 过滤 | — | 对最近 12 个 commit 命中 **5 行**不合规 message ✔ |
| pathspec 存活（P-022 复现） | 死路径 `*.javaa` → **0 行 + exit 0**（静默假绿，已复现） | 活路径 `*.java` → **11 files changed** ✔ |

### 5.3 前端门禁基线（实测，用于 AC-PKG-11 的"不退化"比对）

| 门禁 | 基线结果 | 说明 |
|---|---|---|
| `npm run type-check` | **exit 0** ✅ | `vue-tsc --noEmit` |
| `npm run test` | **exit 0**，`Test Files 6 passed / Tests 90 passed` ✅ | vitest |
| `npm run lint` | **exit 1**，`3 problems (1 error, 2 warnings)` ⚠️ | 唯一 error 是 `src/components/crud/SearchForm.vue:68:30 'rangeFields' is defined but never used`，**属存量、与本变更无关**，见 §11 |
| 附注 | 脚本是 `eslint src/ --fix`，会改文件。本次执行后 `git status --short -- yanggu-code-generator-frontend` **无输出**，即未产生改动 | 跑 G2 前后都须比对这一条 |

---

## 6. 影响面与风险

### 6.1 改动面清单（diff 预算，共 20 个文件）

| # | 文件 | 预期改动 | 预期行数级别 |
|---|---|---|---|
| 1–7 | `service/support/{DataModelBuilder,DownloadHandler,PreviewBuilder,PreviewTreeBuilder,TemplateModelMapping,TemplatePathResolver,VariableCatalogBuilder}.java` → `service/generator/` | `git mv` + 改 1 行 `package` | 每文件 1+/1− |
| 8–10 | `service/generator/{EnumGenerator,ProjectGenerator,TableGenerator}.java` | 各删 2 行 `import ...service.support.*` | 每文件 −2 |
| 11 | `service/impl/GeneratorServiceImpl.java` | L19 通配 import → 5 行显式 import；L28 注释「support 协作组件」改「generator 协作组件」 | +6 / −2 |
| 12 | `service/impl/VariableCatalogServiceImpl.java` | L15、L16 两行 import 改包名 | 2+/2− |
| 13–19 | `src/test/.../service/support/{DataModelBuilderTest,DownloadHandlerTest,PreviewBuilderBatchTest,PreviewBuilderRenderTest,ProductGeneratorTest,VariableCatalogBuilderTest,VariableCatalogBuilderValueTest}.java` → `src/test/.../service/generator/` | `git mv` + 改 1 行 `package`；`ProductGeneratorTest` 另删 4 行已变同包的 `service.generator.*` import | 每文件 1+/1−；ProductGeneratorTest 再 −4 |
| 20 | `AGENTS.md` | L61 `├── service  接口；impl 子包；support 子包放支撑组件` → 改为 `generator 子包放生成链路协作类` | 1+/1− |

**预算合计**：约 `+17 / −26`；**净增文件 0，净删文件 0**，14 个 rename + 6 个 in-place 修改。

**实际 diff 校验命令**（交付时执行，输出与上表逐行比对）：

```powershell
git diff -M --stat <BASE>..HEAD
```

### 6.2 数据库 / 配置 / 依赖变更

| 项 | 内容 | 迁移与回滚方式 |
|---|---|---|
| DDL | 无 | — |
| 配置项 | 无（`src/main/resources/**` 里 `service.support` 零命中，已实测） | — |
| 新增依赖 | 无 | — |
| Spring 扫描 | 无需改动：无 `@ComponentScan` 覆盖，`@MapperScan` 只指 `mapper` 包（已实测） | — |

### 6.3 风险与降级

| 风险 | 概率 | 影响 | 应对 |
|---|---|---|---|
| 漏改某处 import 导致编译红 | 中 | 低（当场发现） | AC-PKG-02 全文残留计数 + AC-PKG-04 编译 |
| 用「删旧建新」而非 `git mv`，丢 14 个文件的历史 | 中 | 中（blame 断链，后续 AI 会话归因失效） | AC-PKG-07 rename 断言；§3.2 明令 |
| IDEA 的「Optimize Imports / Move 重构」顺手改了方法体或格式化 | 中 | 中（diff 越界） | AC-PKG-06 纯移动过滤 + G6 越界比对 |
| 通配 import 改成显式后，IDEA 又把它折叠回通配 | 低 | 低（AC-PKG-06 不误判，import 行本就允许变） | 显式写入 §6.1 预期，不做二次门禁 |
| 历史 spec 里的 `service/support/*` 路径被"顺手修正" | 低 | 高（篡改历史快照，后患大于收益） | §3.2 明确禁止；AC-PKG-14 diff 越界兜住 |
| `service/support` 目录残留空壳（`git mv` 后目录未被自动清理） | 低（**本轮未触发**：实测 git `2.49.0.windows.1` 在移走最后一个文件时已自行删除两目录） | 低 | AC-PKG-03；验证必须区分 **ABSENT / EMPTY / NONEMPTY** 三态（单看 `Get-ChildItem … \| Measure-Object -Line` 为 0 无法区分前两者，属真空断言） |
| P-1 前置提交没做，导致本变更 diff 混入无关改动 | **高**（当前工作区已是该状态） | 高（G6/AC-PKG-06/AC-PKG-14 三条同时失去意义） | §0.1 列为**前置条件**而非 AC；未满足则拒绝开始实施 |

---

## 7. 回滚方案

| 步骤 | 操作 | 验证回滚成功 |
|---|---|---|
| 1 | 单个 commit 内完成本变更（见决策 5），回滚即 `git revert <本变更 SHA>` | `git log --oneline -1` 出现 `Revert "refactor(generator): ..."` |
| 2 | 若尚未 commit（工作区回滚）：`git checkout <BASE> -- yanggu-code-generator-backend/src` 后 `git clean -fd yanggu-code-generator-backend/src/*/java/com/yanggu/code/generator/service/generator` | `Test-Path .../service/support` 恢复 True |
| 3 | 复跑编译确认回到已知状态 | `cd yanggu-code-generator-backend; mvn -q test-compile`（回滚后预期重新变 exit 1，即恢复到基线红，属预期） |
| 4 | 复跑 `AGENTS.md` 断言 | `Select-String -Path AGENTS.md -Pattern "support 子包"` 重新命中 L61 |

**兼容性说明**：回滚无需清理数据库、缓存或产物目录（无 DDL、无配置项、无新增依赖）。`target/` 下的旧 class 由下次 `mvn clean` 自然覆盖；若怀疑残留用 `mvn -q clean test-compile`。

---

## 8. Verification Hooks 汇总（门禁映射）

**本变更属 backend-only，AGENTS.md G1–G9 全部列入必过项**；G1–G3 的作用是证明"没有跨界污染"，其基线见 §5.3。

**静态检查（G1 / G2 / G4）**
```powershell
cd yanggu-code-generator-frontend; npm run type-check
cd yanggu-code-generator-frontend; npm run lint
cd yanggu-code-generator-backend; mvn -q test-compile
```

**单元测试（G3 / G5）**
```powershell
cd yanggu-code-generator-frontend; npm run test
cd yanggu-code-generator-backend; mvn -q test
```

**结构与范围断言（G6 / G7 / G8 / G9 + 本 spec 专有）**

> 本节是 **权威可跑版本**，已去掉表格转义符；正则中的或一律用单 `|`（写成 `\|` 会变成匹配字面竖线，AC-PKG-06 实测差 81/16 行）。命令均保持单行（AGENTS.md §5.3）。

```powershell
git diff -M --stat <BASE>..HEAD
git diff -M --name-status <BASE>..HEAD | Select-String -Pattern "^[AD]\s+.*service[\\/]support"
git diff <BASE>..HEAD | Select-String -Pattern "password\s*[:=]\s*['""]?\S"
git log --no-merges --format="%s" <BASE>..HEAD | Where-Object { $_ -notmatch "^(feat|fix|perf|refactor|docs|test|chore|style|build|revert)(\(.+\))?: " }
git diff -w <BASE>..HEAD -- "yanggu-code-generator-backend" | Select-String -Pattern "^[+-][^+-]" | Where-Object { $_.Line -notmatch "^[+-]\s*(package |import |//|/\*|\*)" }
(Get-ChildItem -Recurse -Path yanggu-code-generator-backend/src -Filter *.java | Select-String -Pattern "service\.support").Count
```

**手工验证**

| 步骤 | 操作 | 预期现象 | 阻塞 | 已发现缺陷 |
|---|---|---|---|---|
| 1 | 经 IntelliJ IDEA MCP 以 **Debug 模式**启动后端（项目实践规范：禁止命令行杀进程），打开模板测试页触发一次变量目录查询 | 启动无 `NoSuchBeanDefinitionException`；`/gen/variable-catalog` 与 `/gen/generator/preview` 正常返回 | ☐ | 待实施记录 |
| 2 | 在项目页执行一次 zip 下载与一次服务器本地写盘 | 两条链路产物与迁移前一致 | ☐ | 待实施记录 |

**待自动化清单**

| AC-ID | 当前层级 | 目标层级 | 补齐方式 | 优先级 |
|---|---|---|---|---|
| AC-PKG-08 | unit（只证 package-private 访问，**不证 bean 装配**） | integration | 需 `@SpringBootTest(contextLoads)`；后端现零集成测试，引入 Testcontainers 需先出独立 spec（AGENTS.md §4） | 低（本变更无需） |
| bean 装配回归（③） | e2e-manual | unit | 同上，一个 `contextLoads` 冒烟测试即可覆盖；本次不做，另议 | 中 |
| §8 手工步骤 2（zip 下载 / 本地写盘） | e2e-manual | contract | 需 MockMvc 或 Testcontainers；AGENTS.md §4 已明记“Controller 与 Mapper 层零覆盖”，属仓库级缺口 | 低 |

---

## 9. 交付检查清单

- [ ] §0.1 P-1 / P-2 / P-3 三条前置已满足，且 `<BASE>` 已填成真实 SHA（已满足：`ccca4cacda0b7ca5935d3e95ef924a39014a444e`）
- [x] §5 十四条 AC 状态不为 `⬜`；原 🟡 的 4 条已转 ✅，仅 bean 装配（③）保留为已知缺口而非本 spec 欠账
- [x] 实际 diff 与 §6.1 的 20 个文件一致，无越界（AC-PKG-14，实现 commit `ede0402` = 20 条）
- [x] 回归承诺 §5.1 第三类四条链路逐条抽验（(a)(b)(d) 由 `mvn -q clean test` 65/65 守护；(c) MCP 链路显式排除）
- [x] §7 回滚方案已实际演练一次（临时分支 `d11df96`：support 目录与 AGENTS.md L61 复原，`test-compile` 重新报出那条 `[240,26] initGeneratorMap` 错误）
- [x] AC-PKG-10 已逐个验过 pathspec 存活，无死路径假绿（G9 OLD=0 / NEW=0；旧路径在 HEAD 已不存在 = 128）
- [ ] 后端启动确认 `AGENTS.md` 更新后与代码一致（手工步骤 1–2 尚未执行，属待用户验证项）
- [x] SDD ledger（`progress.md`）已更新（该目录 **已 git-ignore**，不入提交；交付证据在各 Task 报告与账本命令输出）
- [x] **提交已获用户明确授权**（2026-12-09 用户指令“提交和推送一下吧”）；实现 commit message 为 `refactor(generator): 生成链路支撑类归位 service/generator 包`，文档修正另起一笔

---

## 10. 决策记录（ADR-lite）

### 决策 1：`ProductGenerator` 接口留在 `service/` 根，不下沉 `service/generator/`
- **选择**：接口留在 `service/`，实现与路由在 `service/generator/`。
- **理由**：AGENTS.md §2.1 已确立「service 接口在包根、impl 在子包」；`ProductGenerator` 是 `GeneratorService` 的下游策略契约，同层放置让人从 `service` 根一眼看到生成域的两个契约。且上一轮迁移已把它放在该处，移动它属于额外 churn。
- **否决方案**：把接口也移进 `service/generator/`（4 个实现即可省掉 import）。
- **否决理由**：会造成"接口和实现分处两包 vs 同包"两种风格并存于同一个 `service` 树里，比现状更难解释；且要再动 `ProductGenerators`、`GeneratorServiceImpl`、`ProductGeneratorTest` 三处 import。
- **重新评估触发条件**：当 `service/` 根出现第 2 个非 `XxxService` 命名的接口时。

### 决策 2：纯算法类（`PreviewTreeBuilder` / `TemplatePathResolver` / `VariableCatalogBuilder`）进 `service/generator`，不进 `util`
- **选择**：随其余 4 类一起进 `service/generator`，保持原名。
- **理由**：它们签名里全是领域类型（`TemplateContentVO` / `PreviewTemplateVO` / `TemplateVO` / `TemplateGroupTypeEnum`），且全仓只有生成链路调用（`PreviewTreeBuilder` 仅 1 处、`TemplatePathResolver` 仅 1 处，已 grep）。 cohesion 大于"按是否 static 分包"。
- **否决方案 A**：挪去 `util` 与 `NameUtil` / `TemplateUtil` 同级。
- **否决理由 A**：`util` 的语义是"跨特性可复用静态方法"，塞入领域耦合的算法会让它退化成第二个 `support`；且 `util` 清一色 `XxxUtil` 命名，进去就得改名，会让 3 份设计文档里的路径引用全部失效。
- **否决方案 B**：留在 `service/support`，只把有 Spring 依赖的 3 个类挪走。
- **否决理由 B**：包不会因剩余类变少而获得语义，`support` 仍是垃圾桶，且要为此保留一个目录。
- **重新评估触发条件**：当出现第 2 个非生成链路的消费方开始调用它们时（那时说明它们真的通用了）。

### 决策 3：`ProductGenerators#initGeneratorMap()` 保持 package-private，不为了测试改 public
- **选择**：把测试类移到同包，靠同包访问，可见性一字不改。
- **理由**：`initGeneratorMap()` 是 `@PostConstruct` 生命周期方法，语义上属内部装配；同包测试访问它本就是原设计的用法（迁移前 `ProductGeneratorTest` 与 `ProductGenerators` 同在 `service.support`，编译通过即为证据）。
- **否决方案**：把它改成 `public` 或加 `@VisibleForTesting`。
- **否决理由**：为迁就一个**由未完成迁移造成的**临时编译错误而永久扩张可见性，是把包结构问题转嫁成 API 问题；AC-PKG-06 会把这类非移动代码行捕获出来。
- **重新评估触发条件**：若将来把策略路由表改为构造注入（需先解 §ProductGenerators 注释里那条 `TemplateGroupService → ProductGenerators → ProductGenerator → PreviewBuilder → TemplateGroupService` 回边）。

### 决策 4：`service/generator` 平铺 11 个文件，暂不分子包
- **选择**：单层平铺。
- **理由**：11 个类、职责可用类名区分（Builder / Resolver / Handler / Generator 后缀已成体系），子包收益低于“多一层路径要解释”的成本。
- **否决方案**：`generator/render/` + `generator/catalog/`。
- **否决理由**：`TemplateModelMapping` 同时被生成链路 `testDataModel` 与变量目录链路 `VariableCatalogServiceImpl` 共用（源码注释明写「共用」），拆两个子包后这个 record 无处安放或被迫上提，反而制造跨包引用。
- **重新评估触发条件**：`service/generator` 文件数 > 15，或 MCP 工具面（`2026-11-12` 设计文档）落地引入第 3 类消费端时。

### 决策 5：整个归位压在 1 个 commit 内
- **选择**：14 个文件移动 + 6 处引用修改 + AGENTS.md 同批提交。
- **理由**：拆开会出现"包已移动但引用未改"的中间态，`mvn test-compile` 在中间 commit 上必红，破坏 bisect。
- **否决方案**：先 commit 移动、再 commit 引用修正；或按类分多次 commit。
- **否决理由**：任一分片都让历史存在编译不过的 commit，与 AGENTS.md §5.2「让回溯与 AI 会话归因有效」的意图相反。
- **重新评估触发条件**：无（除非引入 CI 逐 commit 编译门禁后需要重排）。

---

## 11. 偏差与后续登记

| 类型 | 内容 | 处理方式 |
|---|---|---|
| **基线既有红（非本变更引入）** | G2 前端 lint `exit 1`：`src/components/crud/SearchForm.vue:68:30 'rangeFields' is defined but never used`（另 2 warning）。基线已实测，与 backend-only 变更无关 | 本 spec 只承诺「不新增错误」；该 error 另立修复项，**禁止在本次 diff 里"顺手"改前端文件**（AC-PKG-14 会拦） |
| **基线既有红（本变更负责修）** | G4 `mvn -q test-compile` `exit 1`：`ProductGeneratorTest` 跨包访问 `initGeneratorMap()` | 由 `2026-11-20` generator 迁移只做一半遗留；本 spec 的 AC-PKG-04 以"从红转绿"为成功判据 |
| **预期差异，显式排除** | AGENTS.md §2.3 称 `GeneratorService.preview` 是 **3 条链路**共同上游（zip / 本地写盘 / MCP），但 MCP 工具面仅有设计文档、无代码 | 本次回归承诺按 **2 条**实际链路核对；MCP 一条在 AC-PKG-05 中显式标注「无代码可回归」。待 MCP 落地时回补第 3 条 |
| **历史文档过期路径** | `docs/superpowers/specs/2026-11-20-*`、`2026-11-22-*` 中的 `service/support/Xxx.java` 引用 | **不回改**（变更快照）。在此登记为已过期，新 plan 的改动面清单用新路径 |
| ⚠️ **例外：plan 不是只读快照** | 实测 `docs/superpowers/plans/2026-11-20-generator-api-unification.md` **当前正处于用户编辑中**（`git status` 为 ` M`，diff 达 `+172 / −115`），它不是归档件 | 本 spec 只禁止 AI 本身去改历史 **spec（`-design.md`）**；plan 里的路径是否同步由用户决定，**AI 不得擅改**（AC-PKG-14 的 diff 越界会拦）。实施前需口头确认 |
| **已知未修缺陷 1** | `DownloadHandler` 直接产出 `ResponseEntity<byte[]>` + `Content-Disposition`，web 层概念下沉到 service 协作类；改它需同时动 `GeneratorService` / `GeneratorController` 签名 | 登记 ID `DEFECT-GEN-01`，不纳入本次 AC |
| **已知未修缺陷 2** | `VariableCatalogBuilder` 无状态、无 Spring 依赖，却在 `GeneratorServiceImpl` L49 与 `VariableCatalogServiceImpl` L38 各 `new` 一份 | 登记 ID `DEFECT-GEN-02`（可改静态方法或注册 bean），不纳入本次 AC |
| **工具行为注意** | `git mv` 后在 **index** 里查 rename，会得到 **R100**（`git mv` 直接写入 rename 记录，相似度不按内容重算）；但 commit 后用 `git diff --cached -M --name-status <BASE>` 对已提交区间实测为 **R098 / R095 / R091**（见 commit `c202a07`）——改了 package 行后真实相似度就低于 100，但仍远高于重命名阈值，所以**不会退化成 `M`**。两种情形共同证明：**R100 不能代替内容一致性检查** | 已在 §5.2 / AC-PKG-07 采用「无 `A`/`D` 孤立项」而非「R100」作为断言；plan Task 2 Step 8 的预期输出据此从「6 行全 `M`」改为「3 个 `R0xx` + 3 个 `M`」 |
| ⚠️ **命令形态陷阱** | 把 AC-PKG-06 写成「先 `git diff -M --name-only` 拿文件列表，再逐文件 `git diff -U0 -- <路径>`」会**彻底失效**：单 pathspec 会打断 rename 配对，非 R100 的重命名文件退化为「整文件新增」，实测假阳性 **236 行**（真实为 16 行） | AC-PKG-06 的权威形式必须是**一单次 diff + 整体 pathspec**（`git diff -w <BASE>..HEAD -- "yanggu-code-generator-backend"`），已据此在 P-1 提交后回归：`-w` 版 **16 行**、不带 `-w` 版 17 行（差的 1 行正是 `entityList` 的纯缩进变动） |
| ⚠️ **死区间** | Task 1 结尾 `BASE == HEAD`，此区间的 `BASE..HEAD` 命令恒为空 → 所有「必须无输出」型门禁**真空假通过**（pitfalls P-022 的反向形态） | 已在 plan Task 1 Step 6 显式禁用该时点跑 AC-PKG-06/07/14，并改用 `a3edf0a..<BASE>`（含 16 行真实变更）做正向演练 |
| **环境注意** | G8 命令的中文输出在 PowerShell 控制台显示为乱码（如 `浠ｇ爜浼樺寲` = `代码优化`）。**已证实仓库内存的是正确 UTF-8**（用 `[Console]::OutputEncoding = [Text.Encoding]::UTF8` 后 `git log --format=%B` 可读），乱码只是控制台解码问题，不是 `git commit -m` 参数传递问题 | 判定可只看有无输出与行数；但排查中文前先设 `OutputEncoding`，否则会误判 message 已损坏 |
| **流程债务** | bean 装配回归（§5.1 失败路径③）无自动化断言可用，只能靠 §8 手工步骤 1；直接断言需新增 `@SpringBootTest(contextLoads)` | 已进 §8 待自动化清单，优先级「中」；属仓库级缺口（AGENTS.md §4：后端集成测试为零） |
| ⚠️ **陈旧 class 假绿** | 包移动后 `target/test-classes/` 仍留旧包名的 `.class`，增量编译不删，surefire 按 class 发现用例 → 新旧双跑。实测不带 `clean` 得 13 份报告 / 85 用例（含 3 份 `service.support.*`），清掉报告目录仍复现 | **所有包移动类变更的单测门禁必须 `mvn -q clean test`**（AC-PKG-05 的验证命令形式已因此修正）；建议后续沉淀进 pitfalls |
| **文档 off-by-one** | 本 spec 的 AC-PKG-01 / §5.1 边界② / §10 决策 4 原写 main `service/generator` 共 **10** 个文件，实测 **11**（漏数 `ProductGenerators`） | 已回改本文档 4 处与 plan 1 处；实施以事实为准，未为适配错误计数而删代码 |
| ⚠️ **工作区混入非本变更改动** | 实施期间工作区出现 `src/test/.../service/impl/VariableCatalogServiceTest.java:93` 的 `assertTrue(x != null)` → `assertNotNull(x)`（伴随静态 import 合并），属 IDE 自动优化，不在 §6.1 清单内 | **不回退**（不擅自 revert 非自己产生的改动），仅排除在暂存面外；提交一律用显式 pathspec 而非 `git add -A`；已向用户上报待定 |
| **brief 漏了 spec 条目** | plan Task 4 Step 4 原只列三个 Generator 删 support import，遗漏 §6.1 第 13–19 项对 `ProductGeneratorTest`「另删 4 行已变同包的 `service.generator.*` import」的要求 → 照 brief 执行会留 4 行自包 import 残渣 | 已补做并重跑全部门禁（`clean test` 仍 65/65，该文件转 R097 / numstat `1 5`）；plan Step 4 已补写；**实施时应同时对照 spec §6.1 逐项打钩，不能只看 plan** |
| **工具输出截断** | `git status --short` 在本 harness 的终端回显被截断，导致 controller 误判「工作区只剩两份文档」，由评审席发现第 3 个文件 | 列表型断言一律输出**数字**（如先赋值给变量再取 `.Count`，或走 `Measure-Object -Line`），而不是只读打印行 |
| **AGENTS.md 既有计数过期** | `AGENTS.md` L166 写「后端 9 文件 / 前端 5 文件」，实测已是 **10 / 6**（BASE 即如此，非本变更引入） | **本次不改**：§6.1 第 20 项只授权改 L61，扩大 AGENTS.md 改动面会使 diff 与预算对不上；已登记，待单独一笔文档修正 |
