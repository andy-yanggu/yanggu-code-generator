# 生成链路包结构归位（service/support → service/generator）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 `service/support` 下剩余 7 个主类与 7 个镜像测试类移入 `service/generator`，使 `service.support` 包在 `src/main` 与 `src/test` 下完全消失，全程不改任何方法体。

**Architecture:** 按"类之间的同包耦合"分三批移动（零依赖静态类 → 反射构建器 → 三个 `@Component`），每批让 `mvn -q test-compile` 的错误数按 **1 → 1 → 1 → 0** 单调收敛；最后一批同时搬走 `ProductGeneratorTest`，从而消除上一轮迁移遗留的跨包访问 `initGeneratorMap()` 编译错误。

**Tech Stack:** Java 21 / Spring Boot 4.1.2 / Maven / JUnit5 + Mockito / Git（`git mv` 保历史）/ PowerShell

**Spec:** `docs/superpowers/specs/2026-12-09-generator-package-consolidation-design.md`（权威真相源；本 plan 只为其论证，冲突时以 spec 裁决）

## Global Constraints

- **基线 commit `<BASE>`**：由 Task 1 产出并写进账本，**禁止用 `HEAD~1`**（AGENTS.md §0）。本 plan 撰写时 HEAD = `a3edf0a506b7165eb8d6b5492107b402fbec22b5`，**不可直接当 BASE**（工作区有在途改动，见 spec §0.1 P-1）。
- **AI 不得自行 commit / push**。Task 1 与 Task 6 的 commit 步骤必须先取得用户明确授权；未取得则停在该步并报告。
- **全程只允许 `git mv`**，禁止「删旧建新」——后者丢 14 个文件的 blame 历史（spec 决策与 AC-PKG-07）。
- **不改任何方法体、可见性、注解、字段**：本变更允许的 diff 行只有 `package`、`import`、注释三类（AC-PKG-06）。
- **不新增、不删除、不改写测试用例**：后端 `@Test` 方法数基线 **65**，只许不减（AC-PKG-05）。
- **不动前端任何文件**；不动 `docs/superpowers/specs/2026-11-2x-*` 历史 spec。
- **不碰禁区**（spec §3.2）：`GeneratorService.preview` 返回类型、`PreviewBuilder` 私有预览方法、`ProductGenerators#initGeneratorMap()` 的 package-private 可见性、`DownloadHandler` 的 `ResponseEntity` 返回类型。
- **PowerShell 单行命令**：禁止反引号续行接管道（AGENTS.md §5.3）。
- **正则里的"或"用单 `|`**，不要照抄 spec §5 表格里的 `\|`（那是 markdown 转义，实测会让 AC-PKG-06 从 16 行变 81 行）。复制命令一律从本 plan 的 code block 取。
- **每个 Task 结尾只 `git add`，不 `git commit`**：spec 决策 5 要求整个归位压在 1 个 commit 内，暂存区充当逐 Task 检查点。

**路径约定**：以下所有相对路径均以仓库根 `F:\project\idea\self\yanggu-code-generator` 为基准。为避开超长路径，每个 Step 的命令都自带 `cd`，可单行直接粘贴。

---

### Task 1: 前置准备 —— 隔离分支、提交在途改动、锚定 BASE

这是 spec §0.1 的三条前置条件（P-1/P-2/P-3）。**不满足就不得开始 Task 2**：后续所有 diff 类门禁都会把无关改动算进本变更，导致 G6 与 AC-PKG-06 同时失效。

**Files:**
- Create: `.superpowers/sdd/2026-12-09-generator-package-consolidation/progress.md`（账本，已 git-ignore）
- 不改动任何源码

**Interfaces:**
- Produces: `<BASE>`（一个真实 commit SHA）、工作分支名、三条基线数字（供后续 Task 比对）

- [ ] **Step 1: 确认工作区状态与当前 HEAD**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git status --short; git rev-parse HEAD; git rev-parse --abbrev-ref HEAD
```

预期（实测 `a3edf0a` 时点）：共 15 条目 = **5 个 `RM`**（staged rename，含工作区二次修改）+ **8 个 ` M`** + **2 个 `??`**（本次新增的 spec 与 plan）。HEAD = `a3edf0a506b7165eb8d6b5492107b402fbec22b5`；分支 = `master`；`git stash list` 无输出。

> 8 个 ` M` 分别是：`plans/2026-11-20-*.md`、`sql/code_generator.sql`、`EnumService`、`EnumServiceImpl`、`GeneratorServiceImpl`、`TemplateGroupServiceImpl`、`TemplateServiceImpl`、`test/…/ProductGeneratorTest`。逐个核对可确认「没有意料之外的文件」——若多出入清单项，先停下来查。

- [ ] **Step 2: 建工作分支（P-3：不在 master 直改）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git switch -c refactor/generator-package-consolidation; git rev-parse --abbrev-ref HEAD
```

预期：末行输出 `refactor/generator-package-consolidation`。`git switch -c` 会把 staged rename 一并带到新分支，**master 不受影响**。

- [ ] **Step 3: 复述基线编译错误，留证**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend; mvn -q test-compile 2>&1 | Select-String -Pattern "^\[ERROR\] /F:" | ForEach-Object { $_.Line }
```

预期：**只有 1 条唯一错误**（Maven 会重复打印 2 行，内容相同）：

```
.../src/test/java/.../service/support/ProductGeneratorTest.java:[240,26] initGeneratorMap()在com.yanggu.code.generator.service.generator.ProductGenerators中不是公共的; 无法从外部程序包中对其进行访问
```

这条错误是 Task 2–4 期间**唯一允许存在**的编译错误。任何新出现的错误都说明本 Task 之后的改动越界了。

- [ ] **Step 4: 取得用户授权后提交在途改动（P-1，AI 不得自行执行）**

在途改动 = 上一轮 `2026-11-20` generator 迁移 + `EnumService.enumList` default 化 + `TemplateServiceImpl.entityList` 重排 + `sql/code_generator.sql` + `plans/2026-11-20-*.md`。**这批不属于本 plan**，必须先落盘成独立 commit。

**必须拆成两笔**（见账本 Ruling F1）：本会话新增的 spec/plan 是 `docs`，在途改动是 `refactor`，混在一笔会让 message 与改动面对不上，正是 AGENTS.md §5.2 与 pitfalls P-018 要避免的形态。

```powershell
cd F:\project\idea\self\yanggu-code-generator; git add -- docs/superpowers/specs/2026-12-09-generator-package-consolidation-design.md docs/superpowers/plans/2026-12-09-generator-package-consolidation.md; git diff --cached --name-status; git commit -m "docs(spec): 新增生成链路包结构归位 spec 与实施计划"
```

`git diff --cached --name-status` 必须**只有 2 行 `A`**。这里有个坑：`git add <指定路径>` **不会**清掉 index 里已有的暂存内容——若直接沿用 Step 1 看到的 staged rename，那 5 个 rename 会被一起卷进这笔 docs commit（实测已复现）。若已发生，用 `git reset --mixed HEAD~1` 退回（只动 index 与 commit，**不碰工作树**），确认 `Test-Path` 新路径文件仍存在后再重做。

```powershell
cd F:\project\idea\self\yanggu-code-generator; git add -A; git diff --cached -M --name-status; git commit -m "refactor(generator): 产物策略类迁入 service 与 service/generator 包" -m "- Enum/Project/TableGenerator 与 ProductGenerators 迁入 service/generator，ProductGenerator 迁入 service，同步调用方 import 与 ProductGeneratorTest" -m "- EnumService.enumList 单参重载改为接口 default 方法，移除 EnumServiceImpl 实现" -m "- TemplateServiceImpl.entityList 改用 QueryWrapper 加 MapStruct 替代 XML 查询" -m "- 同步 sql/code_generator.sql 的 gen_template 模板内容" -m "- 重写 2026-11-20 生成 API 统一实施计划"
```

预期：`git status --short` 输出为空；`git log --oneline -3` 最上两笔为上述 message。

> message 主体逐条列出各关注点，是因为这些在途改动由他人分次产生、无法从外部推断其原始意图；把它们拆成我自拟的若干笔 commit 反而更容易贴错标签。

> ⚠️ 若用户不授权提交（例如想继续改 `EnumService`），**本 plan 暂停**，等 P-1 满足。不要改用 `git diff <BASE>`（不含 `..HEAD`）绕过 —— 那样 untracked 新文件不进 diff，门禁照样失真。

- [ ] **Step 5: 锚定 BASE 并写账本**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git rev-parse HEAD
```

把输出的 SHA 记为 `<BASE>`，写入 `.superpowers/sdd/2026-12-09-generator-package-consolidation/progress.md`，同时记录三条基线数字：

```
BASE=<SHA>
backend @Test count=65
backend test files=10
frontend vitest=6 files / 90 tests
frontend type-check exit=0
frontend lint exit=1 (1 error: SearchForm.vue:68 rangeFields, 存量)
service.support java 引用=23
```

- [ ] **Step 6: 验 BASE 成立（P-1 真的满足了）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git status --short; git diff --stat HEAD; git log --no-merges --format="%s" a3edf0a..HEAD
```

预期：前两条**均无输出**（工作树与 index 全干净）；第三条输出 2 行且都以允许的 type 前缀开头。

⚠️ **此区间只用来验「无关改动已被排除」的补集**，不要在此时跑 AC-PKG-06/07/14 这类 `BASE..HEAD` 断言 —— 此刻 `BASE == HEAD`，diff 区间为空，任何「必须无输出」的门禁都会**真空假通过**。那批命令的适用时点是 Task 4 之后。若要用区间做正向演练，改用 `a3edf0a..<BASE>`（它含 16 行真实代码变更，见 spec §5.2）。

另需注意：PowerShell 默认 `[Console]::OutputEncoding` 会把 git 输出的中文显示成乱码（`代码优化` → `浠ｇ爜浼樺寲`），**但仓库里存的是正确 UTF-8**。排查中文前先执行 `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`，否则会误判 commit message 已损坏。

---

### Task 2: 迁移 3 个零依赖静态类与 record

移动 `PreviewTreeBuilder`、`TemplatePathResolver`、`TemplateModelMapping`。三者**没有专属测试文件**（已实测：7 个测试文件里没有一个引用 `PreviewTreeBuilder` 或 `TemplatePathResolver`），所以本 Task 只动 main 侧，测试目录不动。

**Files:**
- Move: `service/support/PreviewTreeBuilder.java` → `service/generator/PreviewTreeBuilder.java`
- Move: `service/support/TemplatePathResolver.java` → `service/generator/TemplatePathResolver.java`
- Move: `service/support/TemplateModelMapping.java` → `service/generator/TemplateModelMapping.java`
- Modify: `service/support/PreviewBuilder.java:172`（裸用 `TemplatePathResolver`，需临时加显式 import；Task 4 会删掉）
- Modify: `service/impl/GeneratorServiceImpl.java:19`（通配 import 需补 2 条显式 import）
- Modify: `service/impl/VariableCatalogServiceImpl.java:15`（`TemplateModelMapping` import 改包名）

**Interfaces:**
- Consumes: Task 1 的 `<BASE>` 与「1 条唯一编译错误」基线
- Produces: `service.generator.{PreviewTreeBuilder,TemplatePathResolver,TemplateModelMapping}` 三个新全限定名，供 Task 4/5 的 import 清单引用

- [ ] **Step 1: git mv 三个文件**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend\src\main\java\com\yanggu\code\generator\service; git mv support/PreviewTreeBuilder.java generator/PreviewTreeBuilder.java; git mv support/TemplatePathResolver.java generator/TemplatePathResolver.java; git mv support/TemplateModelMapping.java generator/TemplateModelMapping.java
```

> 命令形状已用 `git mv --dry-run` 验证（exit 0，正确报出 Checking/Renaming 两行）。

- [ ] **Step 2: 改三个文件的 package 声明**

对三个文件各自把首行

```java
package com.yanggu.code.generator.service.support;
```

改为

```java
package com.yanggu.code.generator.service.generator;
```

- [ ] **Step 3: 给 `service/support/PreviewBuilder.java` 补临时 import**

`PreviewBuilder` L172 裸用 `TemplatePathResolver`（迁移前同包）。在它的 import 块里，`import com.yanggu.code.generator.service.TemplateGroupService;` 之后插入一行：

```java
import com.yanggu.code.generator.service.generator.TemplatePathResolver;
```

- [ ] **Step 4: 改 `GeneratorServiceImpl` 的 import**

删除 L19 整行：

```java
import com.yanggu.code.generator.service.support.*;
```

替换为**五条**（`PreviewBuilder` / `DownloadHandler` 仍留在 `support` 包，靠显式 import；与既有 L18 `ProductGenerators` 按字典序合并）：

```java
import com.yanggu.code.generator.service.generator.PreviewTreeBuilder;
import com.yanggu.code.generator.service.generator.ProductGenerators;
import com.yanggu.code.generator.service.generator.TemplateModelMapping;
import com.yanggu.code.generator.service.support.DownloadHandler;
import com.yanggu.code.generator.service.support.PreviewBuilder;
```

> 注意 L18 原本已有 `import com.yanggu.code.generator.service.generator.ProductGenerators;`，不要写成两条重复。

- [ ] **Step 5: 改 `VariableCatalogServiceImpl` 的 1 行 import**

```java
// L15 改前
import com.yanggu.code.generator.service.support.TemplateModelMapping;
// L15 改后
import com.yanggu.code.generator.service.generator.TemplateModelMapping;
```

L16 的 `VariableCatalogBuilder` **本 Task 不动**（该类尚未迁移）。

- [ ] **Step 6: 跑 main 侧编译，确认只引入预期状态**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend; mvn -q compile
```

预期：**exit 0**。main 侧此时应已完全干净。

- [ ] **Step 7: 跑 test-compile，确认错误数没变多**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend; mvn -q test-compile 2>&1 | Select-String -Pattern "^\[ERROR\] /F:" | ForEach-Object { $_.Line }
```

预期：**仍只有 Task 1 Step 3 那 1 条 `initGeneratorMap` 错误**。若冒出别的错误，说明 Step 3–5 的 import 补漏了，回到 Step 6 修，不要往下走。

- [ ] **Step 8: 检查 diff 并暂存（不 commit）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git add -A; git diff --cached -M --name-status <BASE>
```

预期输出（**6 行 = 3 个 `R0xx` + 3 个 `M`**；R 行的百分比随文件长度浮动，只比对路径对，不比对数值）：

```
R0xx	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support/PreviewTreeBuilder.java	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/generator/PreviewTreeBuilder.java
R0xx	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support/TemplateModelMapping.java	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/generator/TemplateModelMapping.java
R0xx	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support/TemplatePathResolver.java	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/generator/TemplatePathResolver.java
M	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/impl/GeneratorServiceImpl.java
M	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/impl/VariableCatalogServiceImpl.java
M	yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support/PreviewBuilder.java
```

> **实测修正**：本步骤原先写的是「6 行全 `M`」，错了。commit `c202a07` 里用 `git diff --cached -M --name-status` 实测得到的是 **R098 / R095 / R091**：`git mv` 后改了 package 行，相似度就不是 100，但仍远高于重命名阈值，所以 git 仍判为 R 而非退化成 `M`。所以预期形态是 `R0xx` 一行内含**源路径 + 目标路径两个字段**。
>
> 两个引申结论：（a）spec §11 那条「R100 不等于内容 100% 相同」正确，但方向相反——**真实相似度会低于 100 而不是保持 100**；（b）AC-PKG-07 的「无 `A`/`D` 孤立项」仍是正确断言，因为它不依赖百分比。

- [ ] **Step 9: 断言本 Task 纯移动（AC-PKG-06）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git diff --cached -w <BASE> -- "yanggu-code-generator-backend" | Select-String -Pattern "^[+-][^+-]" | Where-Object { $_.Line -notmatch "^[+-]\s*(package |import |//|/\*|\*)" }
```

预期：**无输出**。有输出即代表动了方法体，立刻 `git checkout -- <该文件>` 回退重写。

---

### Task 3: 迁移 VariableCatalogBuilder 与其 2 个测试

`VariableCatalogBuilder` 不是 Spring bean（`GeneratorServiceImpl` L49 与 `VariableCatalogServiceImpl` L38 各 `new` 一份），且 `support` 包内没有任何类引用它（依赖矩阵已实测），所以可独立成批。

**Files:**
- Move: `service/support/VariableCatalogBuilder.java` → `service/generator/VariableCatalogBuilder.java`
- Move: `src/test/.../service/support/VariableCatalogBuilderTest.java` → `src/test/.../service/generator/VariableCatalogBuilderTest.java`
- Move: `src/test/.../service/support/VariableCatalogBuilderValueTest.java` → `src/test/.../service/generator/VariableCatalogBuilderValueTest.java`
- Modify: `service/impl/VariableCatalogServiceImpl.java:16`
- Modify: `service/impl/GeneratorServiceImpl.java`（import 块补 1 行）

**Interfaces:**
- Consumes: Task 2 已迁入的 `TemplateModelMapping`（`VariableCatalogBuilderTest` 不引用它，无耦合）
- Produces: `service.generator.VariableCatalogBuilder`

- [ ] **Step 1: git mv 主类与两个测试类**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend\src; git mv main/java/com/yanggu/code/generator/service/support/VariableCatalogBuilder.java main/java/com/yanggu/code/generator/service/generator/VariableCatalogBuilder.java; git mv test/java/com/yanggu/code/generator/service/support/VariableCatalogBuilderTest.java test/java/com/yanggu/code/generator/service/generator/VariableCatalogBuilderTest.java; git mv test/java/com/yanggu/code/generator/service/support/VariableCatalogBuilderValueTest.java test/java/com/yanggu/code/generator/service/generator/VariableCatalogBuilderValueTest.java
```

- [ ] **Step 2: 改三个文件的 package 声明**

三个文件首行均由

```java
package com.yanggu.code.generator.service.support;
```

改为

```java
package com.yanggu.code.generator.service.generator;
```

> 两个测试类原本靠"同包"访问 `VariableCatalogBuilder`（无 import，实测 L34/L28 为 `new VariableCatalogBuilder()`）。同步迁移后同包关系保持，**不需要加 import**。

- [ ] **Step 3: 改两处消费方 import**

`VariableCatalogServiceImpl.java` L16：

```java
// 改前
import com.yanggu.code.generator.service.support.VariableCatalogBuilder;
// 改后
import com.yanggu.code.generator.service.generator.VariableCatalogBuilder;
```

`GeneratorServiceImpl.java`：在 Task 2 Step 4 建立的 `service.generator.*` import 块中，按字典序把 `VariableCatalogBuilder` 插到 `TemplateModelMapping` 之后：

```java
import com.yanggu.code.generator.service.generator.VariableCatalogBuilder;
```

- [ ] **Step 4: 跑被迁移的 2 个测试，确认新包下能编译并通过**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend; mvn -q test "-Dtest=VariableCatalogBuilderTest+VariableCatalogBuilderValueTest"
```

预期：**BUILD SUCCESS，用例全绿**。注意 `-Dtest=` 必须整体加引号，否则 PowerShell 会把 `+` 当参数分隔。

> 此刻 `mvn -q test-compile` 仍会因 `ProductGeneratorTest` 报那 1 条错误 —— 这是预期，Task 4 消除。若报出**别的**错误，回到 Step 2/3 排查。

- [ ] **Step 5: 断言纯移动并暂存**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git diff -w <BASE> -- "yanggu-code-generator-backend" | Select-String -Pattern "^[+-][^+-]" | Where-Object { $_.Line -notmatch "^[+-]\s*(package |import |//|/\*|\*)" }
```

预期：**无输出**（含 Task 2 累计）。

```powershell
cd F:\project\idea\self\yanggu-code-generator; git add -A; git diff --cached -M --name-status <BASE>
```

预期：在 Task 2 的 6 行之上**新增 3 行（累计 9 行）** —— `VariableCatalogBuilder.java` + 2 个测试文件。`GeneratorServiceImpl.java` 与 `VariableCatalogServiceImpl.java` 在 Task 2 已计入，内容再改也不新增条目。

---

### Task 4: 迁移三个 @Component 与 5 个测试 —— 编译从红转绿

本 Task 是 AC-PKG-04 的达成点。**必须整批一起移**：`PreviewBuilder` 与 `DataModelBuilder` 之间存在同包耦合（实测 `PreviewBuilder` L69/L142/L219/L241/L265 裸用 `dataModelBuilder`），而 `ProductGeneratorTest`、`PreviewBuilderBatchTest` 等 5 个测试又裸引用 `PreviewBuilder` / `DataModelBuilder` / `DownloadHandler`。拆开任何一半都会让编译更红。

**Files:**
- Move: `service/support/{PreviewBuilder,DataModelBuilder,DownloadHandler}.java` → `service/generator/`
- Move: `src/test/.../service/support/{DataModelBuilderTest,DownloadHandlerTest,PreviewBuilderBatchTest,PreviewBuilderRenderTest,ProductGeneratorTest}.java` → `src/test/.../service/generator/`
- Modify: `service/generator/{EnumGenerator,ProjectGenerator,TableGenerator}.java`（各删 2 行 `service.support.*` import）
- Modify: `service/generator/PreviewBuilder.java`（删 Task 2 加的临时 `TemplatePathResolver` import）
- Modify: `service/impl/GeneratorServiceImpl.java`（删剩余 2 条 `service.support.*` import，补 2 条 `service.generator.*`；改 L28 注释）

**Interfaces:**
- Consumes: Task 2/3 已迁入 `service/generator` 的 4 个类（`PreviewBuilder` 迁入后与 `TemplatePathResolver` 同包）
- Produces: 空的 `service/support` 目录（Task 5 删）；`mvn -q test-compile` exit 0

- [ ] **Step 1: git mv 三个主类**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend\src\main\java\com\yanggu\code\generator\service; git mv support/PreviewBuilder.java generator/PreviewBuilder.java; git mv support/DataModelBuilder.java generator/DataModelBuilder.java; git mv support/DownloadHandler.java generator/DownloadHandler.java
```

- [ ] **Step 2: git mv 五个测试类**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend\src\test\java\com\yanggu\code\generator\service; git mv support/DataModelBuilderTest.java generator/DataModelBuilderTest.java; git mv support/DownloadHandlerTest.java generator/DownloadHandlerTest.java; git mv support/PreviewBuilderBatchTest.java generator/PreviewBuilderBatchTest.java; git mv support/PreviewBuilderRenderTest.java generator/PreviewBuilderRenderTest.java; git mv support/ProductGeneratorTest.java generator/ProductGeneratorTest.java
```

- [ ] **Step 3: 改八个文件的 package 声明**

上面 8 个文件的首行全部由

```java
package com.yanggu.code.generator.service.support;
```

改为

```java
package com.yanggu.code.generator.service.generator;
```

（`PreviewTreeBuilder.java` 无对应测试；`TemplateModelMapping` 无测试 —— 已实测确认，别去找它们的测试文件。）

- [ ] **Step 4: 删除三个 Generator 的过时 import**

`EnumGenerator.java` 删 L16–L17、`ProjectGenerator.java` 删 L11–L12、`TableGenerator.java` 删 L16–L17，六个文件行内容完全相同：

```java
import com.yanggu.code.generator.service.support.DataModelBuilder;
import com.yanggu.code.generator.service.support.PreviewBuilder;
```

（`PreviewBuilder` / `DataModelBuilder` 现已与它们同包。）

- [ ] **Step 5: 删除 PreviewBuilder 的临时 import**

删掉 Task 2 Step 3 加进去的那一行（`TemplatePathResolver` 现已同包）：

```java
import com.yanggu.code.generator.service.generator.TemplatePathResolver;
```

- [ ] **Step 6: 收尾 `GeneratorServiceImpl` 的 import**

删除两条已失效的 support import：

```java
import com.yanggu.code.generator.service.support.DownloadHandler;
import com.yanggu.code.generator.service.support.PreviewBuilder;
```

在 `service.generator.*` 块中按字典序补上两条（`DownloadHandler` 插在 `ProductGenerators` 之前，`PreviewBuilder` 插在 `ProductGenerators` 之后）：

```java
import com.yanggu.code.generator.service.generator.DownloadHandler;
import com.yanggu.code.generator.service.generator.PreviewBuilder;
```

完成后 `GeneratorServiceImpl` 的生成相关 import 应为**恰好 6 条、且全部指向 `service.generator`**：

```java
import com.yanggu.code.generator.service.generator.DownloadHandler;
import com.yanggu.code.generator.service.generator.PreviewBuilder;
import com.yanggu.code.generator.service.generator.PreviewTreeBuilder;
import com.yanggu.code.generator.service.generator.ProductGenerators;
import com.yanggu.code.generator.service.generator.TemplateModelMapping;
import com.yanggu.code.generator.service.generator.VariableCatalogBuilder;
```

- [ ] **Step 7: 改类注释里的包指称（spec §6.1 第 11 项）**

```java
// L28 改前
 * 仅负责入参校验、产物处理器路由与模板测试共用流程；生成编排/数据模型/下载输出委托 support 协作组件。
// L28 改后
 * 仅负责入参校验、产物处理器路由与模板测试共用流程；生成编排/数据模型/下载输出委托 generator 协作组件。
```

- [ ] **Step 8: 跑 test-compile —— 这是本 plan 的硬转折**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend; mvn -q test-compile; "EXIT=$LASTEXITCODE"
```

预期：**`EXIT=0`**。Task 1 起就存在的那 1 条 `initGeneratorMap` 错误必须消失 —— `ProductGeneratorTest` 现与 `ProductGenerators` 同包，package-private 访问自然恢复。

> **禁止**为了这个结果把 `initGeneratorMap()` 改成 `public`（spec 决策 3）。若仍报错，说明 Step 3–6 有遗漏，不要改可见性绕过。

- [ ] **Step 9: 跑后端全量单测（AC-PKG-05）**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend; mvn -q test; "EXIT=$LASTEXITCODE"; (Get-ChildItem -Recurse -Path src/test -Filter *.java | ForEach-Object { (Select-String -Path $_.FullName -Pattern "^\s*@Test" -AllMatches).Count } | Measure-Object -Sum).Sum
```

预期：`EXIT=0`，且第二个数字 **= 65**（基线值，见 Task 1 Step 5）。少于 65 说明有测试文件被漏移或误删。

- [ ] **Step 10: 确认 service.support 引用归零（AC-PKG-02）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; (Get-ChildItem -Recurse -Path yanggu-code-generator-backend/src -Filter *.java | Select-String -Pattern "service\.support").Count
```

预期：**0**（基线 23）。

- [ ] **Step 11: 断言纯移动 + 暂存**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git diff -w <BASE> -- "yanggu-code-generator-backend" | Select-String -Pattern "^[+-][^+-]" | Where-Object { $_.Line -notmatch "^[+-]\s*(package |import |//|/\*|\*)" }
```

预期：**无输出**。

```powershell
cd F:\project\idea\self\yanggu-code-generator; git add -A; git diff --cached -M --name-status <BASE> | Measure-Object -Line
```

预期：**Lines = 19**（对应 spec §6.1 的 20 个文件里 backend 的 19 个；Task 4 在本批新增 10 行：`DataModelBuilder` + `DownloadHandler` + 5 个测试 + 3 个 Generator）。注意 `PreviewBuilder.java` 在 Task 2 已作为“就地修改”计入，迁移后仍是同一条目，**不重复计数**。

- [ ] **Step 12: 核对文件数边界（spec §5.1 空集与边界 ②③，AC-PKG-01）**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend\src; "main=$((Get-ChildItem main/java/com/yanggu/code/generator/service/generator -Filter *.java).Count) test=$((Get-ChildItem test/java/com/yanggu/code/generator/service/generator -Filter *.java).Count)"; Get-ChildItem main/java/com/yanggu/code/generator/service/generator -Filter *.java | ForEach-Object { "$($_.Name) => $((Get-Content $_.FullName -TotalCount 1).Trim())" }
```

预期：`main=10 test=7`；且 10 行 package 声明**全部**为 `package com.yanggu.code.generator.service.generator;`。

---

### Task 5: 删除空目录并同步 AGENTS.md

**Files:**
- Delete: `service/support/`（main，应为空目录）、`src/test/.../service/support/`（应为空目录）
- Modify: `AGENTS.md:61`

**Interfaces:**
- Consumes: Task 4 完成后 `service.support` 已无任何文件
- Produces: 代码与 AGENTS.md 一致（AC-PKG-03 + AC-PKG-09）

- [ ] **Step 1: 确认两个目录确实已空（防误删）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; Get-ChildItem -Recurse -Force yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support, yanggu-code-generator-backend/src/test/java/com/yanggu/code/generator/service/support -ErrorAction SilentlyContinue | Measure-Object -Line
```

预期：`Count`/`Lines` 为 **0**。若非 0，说明有文件漏移，回 Task 4 —— **禁止**在这里直接删文件。

- [ ] **Step 2: 删除空目录**

```powershell
cd F:\project\idea\self\yanggu-code-generator; Remove-Item -Recurse yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support, yanggu-code-generator-backend/src/test/java/com/yanggu/code/generator/service/support
```

- [ ] **Step 3: 确认目录消失（AC-PKG-03）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; Test-Path yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support; Test-Path yanggu-code-generator-backend/src/test/java/com/yanggu/code/generator/service/support
```

预期：两行都输出 `False`。

- [ ] **Step 4: 改 AGENTS.md L61（spec AC-PKG-09；AGENTS.md §7 要求不得静默妥协）**

```markdown
# 改前（L61）
├── service         接口；impl 子包；support 子包放支撑组件
# 改后
├── service         接口；impl 子包；generator 子包放代码生成链路协作类（策略 + 渲染/数据模型/输出/纯算法）
```

- [ ] **Step 5: 确认旧表述已清除**

```powershell
cd F:\project\idea\self\yanggu-code-generator; Select-String -Path AGENTS.md -Pattern "support 子包"
```

预期：**无输出**。

---

### Task 6: 全量门禁（G1–G9）与单一 commit

**Files:**
- 无新增改动，只跑门禁与提交

**Interfaces:**
- Consumes: Task 1 的 `<BASE>`、Task 2–5 的全部暂存
- Produces: 1 个 commit（spec 决策 5）+ 可交付报告

- [ ] **Step 1: 门禁 pathspec 存活检查（G9，防假绿；pitfalls P-022）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git cat-file -e "<BASE>:yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/support/PreviewBuilder.java"; "OLD=$LASTEXITCODE"; git cat-file -e "HEAD:yanggu-code-generator-backend/src/main/java/com/yanggu/code/generator/service/generator/PreviewBuilder.java"; "NEW=$LASTEXITCODE"
```

预期：`OLD=0`。`NEW` 在 commit 前会是 `128`（新路径尚未进 HEAD），属正常；commit 后复跑必须为 `0`。

- [ ] **Step 2: G1 / G2 / G3 前端三门禁（不退化即可）**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-frontend; npm run type-check; "G1=$LASTEXITCODE"; npm run test; "G3=$LASTEXITCODE"
```

预期：`G1=0`；`G3=0` 且 `Test Files 6 passed / Tests 90 passed`（与基线一致）。

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-frontend; npm run lint; "G2=$LASTEXITCODE"; cd F:\project\idea\self\yanggu-code-generator; git status --short -- yanggu-code-generator-frontend
```

预期：`G2=1` 且错误数仍为 `1 error, 2 warnings`（基线即如此，spec §5.3）；`git status` **必须无输出** —— `npm run lint` 实为 `eslint src/ --fix`，若它改了前端文件就说明本变更越界，立即 `git checkout -- yanggu-code-generator-frontend`。

- [ ] **Step 3: G4 / G5 后端门禁**

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend; mvn -q test-compile; "G4=$LASTEXITCODE"; mvn -q test; "G5=$LASTEXITCODE"
```

预期：`G4=0`、`G5=0`。

- [ ] **Step 4: G6 diff 越界比对（AC-PKG-14，期望 20 个文件）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git add -A; git diff --cached -M --stat <BASE>
```

预期：文件数 = **20**（spec §6.1：14 个 rename + 6 处 in-place，其中 `AGENTS.md` 为第 20 个）；且**不出现** `src/test/.../service/impl/VariableCatalogServiceTest.java`、`service/ProductGenerator.java`、任何前端文件、任何历史 spec —— 出现即为越界。

- [ ] **Step 5: G7 凭据（必须基于 diff，不能全文 grep）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git diff --cached <BASE> | Select-String -Pattern "password\s*[:=]\s*['""]?\S"
```

预期：**无输出**。（正则本身有效性已验证：对 `sql/code_generator.sql` 全文跑同正则命中 13 行。）

- [ ] **Step 6: 取得用户授权后执行单一 commit（spec 决策 5；AI 不得自行提交）**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git commit -m "refactor(generator): 生成链路支撑类归位 service/generator 包"
```

预期：commit 成功；`git status --short` 无输出。

- [ ] **Step 7: commit 后复验 rename 历史与 G8**

```powershell
cd F:\project\idea\self\yanggu-code-generator; git diff -M --name-status <BASE>..HEAD | Select-String -Pattern "^[AD]\s+.*service[\\/]support"
```

预期：**无输出**（14 个文件全部以 `R` 呈现，无 `A`/`D` 孤立项，AC-PKG-07）。

```powershell
cd F:\project\idea\self\yanggu-code-generator; git log --no-merges --format="%s" <BASE>..HEAD | Where-Object { $_ -notmatch "^(feat|fix|perf|refactor|docs|test|chore|style|build|revert)(\(.+\))?: " }
```

预期：**无输出**（AC-PKG-13）。中文在控制台可能显示为乱码，**判定只看有无输出与行数**（spec §11 环境注意）。

- [ ] **Step 8: 手工抽验 bean 装配与两条产物链路（spec §8 手工步骤）**

后端经 IntelliJ IDEA MCP 以 **Debug 模式**启停（项目实践规范：**禁止命令行杀进程**）。

| 步骤 | 操作 | 预期现象 |
|---|---|---|
| 1 | 启动后端，看 `logs/code-generator-info.log` 出现 `Started CodeGeneratorApplication`；打开模板测试页触发一次变量目录查询 | 无 `NoSuchBeanDefinitionException`；`/gen/variable-catalog` 正常返回 |
| 2 | 项目页各执行一次 zip 下载与一次服务器本地写盘 | 产物内容与迁移前一致 |

把结果写进账本 `progress.md`，含 `Ruling:` 行（若实施中发现与 spec 的偏差）。

> 本 Step 必须在 Step 6 的 commit **之后**、Step 9 的演练之前执行：后端启停需项目实践规范里的 IDEA MCP Debug 模式，重启一次即可确认新包下的 bean 装配完整。

- [ ] **Step 9: 在临时分支上演练一次回滚（spec §9 交付清单强制项）**

⚠️ **不要用 `git revert --no-commit` + `git revert --abort` 做演练**：`--abort` 只在 revert 因冲突而中断时有效；clean revert 在 `--no-commit` 下直接把改动写进了 index/工作区，此时会报 `no revert in progress` 且改动残留。改用可安全丢弃的临时分支：

```powershell
cd F:\project\idea\self\yanggu-code-generator; git switch -c tmp/rollback-drill; git revert --no-edit <本变更 SHA>
```

```powershell
cd F:\project\idea\self\yanggu-code-generator\yanggu-code-generator-backend; mvn -q test-compile 2>&1 | Select-String -Pattern "initGeneratorMap" | Select-Object -First 1; "EXIT=$LASTEXITCODE"
```

预期（回滚后应回到迁移前的已知状态）：报出那 1 条 `initGeneratorMap` 错误。这同时反向证明了「本变更就是该错误的修复」。

```powershell
cd F:\project\idea\self\yanggu-code-generator; git switch - refactor/generator-package-consolidation; git branch -D tmp/rollback-drill; git rev-parse HEAD
```

预期：分支切回 `refactor/generator-package-consolidation`，`tmp/rollback-drill` 被删，HEAD 仍等于 Step 6 的本变更 SHA（工作分支未被污染）。

> 回滚无需清理数据库/缓存/产物目录（spec §6.2：无 DDL、无配置项、无新增依赖）。若怀疑 `target/` 残留旧 class，用 `mvn -q clean test-compile`。

- [ ] **Step 10: 交付报告必须粘贴实际命令与输出摘要**

AGENTS.md §0 执行纪律：「未跑过 G1–G9 不得声称已完成；报告里必须粘贴命令与实际输出摘要」。逐项列出 G1–G9 的退出码/输出行数，并更新 spec §0 元信息的「基线 commit」为真实 SHA、状态置「实施中 → 已交付」。
