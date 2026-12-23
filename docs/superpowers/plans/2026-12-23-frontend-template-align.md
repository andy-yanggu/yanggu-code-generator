# 前端三组模板对齐 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 以当前前端代码为准重建组 32/28/30 模板（MySQL），同步 sql 与 template/default/frontend 镜像。

**Architecture:** Node 脚本经后端 REST API（无鉴权）读快照→templateTest 预渲染验证→落库；组 30 用「入口 import 闭包 + 逐文件 override」从当前前端源码程序化生成模板内容；sql 段与镜像从落库后的 DB 反向导出。

**Tech Stack:** Node 25 fetch、后端 /gen/template 与 /gen/generator API、FreeMarker（lambda/?filter/?map 可用）。

**Spec:** `docs/superpowers/specs/2026-12-23-frontend-template-align.md`

## Global Constraints

- BASE=`c7de9220fff689c507130217abaf20f81b0615ec`，分支 `feat/template-align-2026-12-23`（已建）。
- 不改前后端源码；不动组 1/29/31/68/79 与 template/default/backend；不丢弃 test.vue 既有本地改动。
- 工作目录 `C:\Users\yanggu\AppData\Local\Temp\template-align\`（已有 fetch.mjs 与 tree/flat/catalog 快照）。
- 后端 API 基址 `http://localhost:8888/code-generator`；Result 包装 code=200 取 data。
- **未经用户明确要求不 commit/push**（覆盖 skill 默认 commit 步骤；每个 Task 末尾只做验证与汇报）。
- 每个新模板内容先经 `POST /gen/generator/template/test` 渲染通过，再落库。
- PowerShell 读 sql 用 `-Encoding UTF8`；命令单行；`$` 变量避免在外层双引号中被吞。

---

### Task 1: 共享 API 库 + 组 32 枚举模板

**Files:**
- Create: `%TEMP%\template-align\api.mjs`（共享 fetch 封装）
- Create: `%TEMP%\template-align\new-32-222.ftl`
- Create: `%TEMP%\template-align\apply-32.mjs`、`verify.mjs`（enum 分支）

**Interfaces:**
- Produces: `api(path, options)`、`renderTest({projectId,testId,templateGroupType,templateGroupId,templateId,templateContent})` → 渲染后内容字符串；后续 Task 复用。

- [ ] **Step 1: api.mjs**

```js
const BASE = 'http://localhost:8888/code-generator'
export const api = async (path, options = {}) => {
	const res = await fetch(BASE + path, { headers: { 'Content-Type': 'application/json' }, ...options })
	if (!res.ok) throw new Error(`HTTP ${res.status} ${path}: ${(await res.text()).slice(0, 500)}`)
	const json = await res.json()
	if (json && typeof json === 'object' && 'data' in json) {
		if (json.code !== 200) throw new Error(`API ${path}: ${JSON.stringify(json).slice(0, 500)}`)
		return json.data
	}
	return json
}
// templateTest：渲染未落库内容；返回渲染产物文本
export const renderTest = async (q) => {
	const vo = await api('/gen/generator/template/test', { method: 'POST', body: JSON.stringify(q) })
	return vo?.content ?? vo?.templateContent ?? JSON.stringify(vo)
}
```

（TemplateContentVO 字段名以实际响应为准，首次调用打印 keys 校正。）

- [ ] **Step 2: new-32-222.ftl（完整内容）**

```
import { Enum } from 'enum-plus'

// ${enumDesc}枚举
export const ${enumNameAllUpper} = Enum({
<#list enumItemList as item>
	${item.enumItemNameAllUpper}: { value: <#if item.enumItemCode?is_string>'${item.enumItemCode}'<#else>${item.enumItemCode}</#if>, label: '${item.enumItemDesc}' }<#if item_has_next>,</#if>
</#list>
} as const)
```

- [ ] **Step 3: 预渲染验证**：对 enumId 7/3/21 调 renderTest（projectId=19, templateGroupType=2, templateGroupId=32, templateId=222, templateContent=新内容），断言含 `Enum({`、`as const)`，不含 `_ENUM`/`EnumItem`。
- [ ] **Step 4: apply-32.mjs 落库**：`PUT /gen/template/updateContent` {id:222, templateContent}；`PUT /gen/template/update` 目录 313 全量 DTO（fileName:'constant'，其余字段取 flat-32 快照）。
- [ ] **Step 5: 复验**：`GET /gen/template/tree?templateGroupId=32` 确认路径 `${frontendPath}/src/constant/${enumName}-enum.ts`；preview productType=2 productIds=[7,3,21] 成功。

---

### Task 2: 组 28 表模板

**Files:**
- Create: `%TEMP%\template-align\new-28-179.ftl`、`new-28-2788.ftl`、`new-28-181.ftl`、`apply-28.mjs`

**Interfaces:**
- Consumes: api.mjs / renderTest。
- Produces: 组 28 三文件新内容落库 + 节点 180 删除；verify.mjs table 分支。

- [ ] **Step 1: new-28-179.ftl（api.ts，完整内容）**

```
import { createCrudApi, EnabledCrudApi } from '@/api/common'
import { ${moduleNamePascal}${functionNamePascal}Entity, ${moduleNamePascal}${functionNamePascal}Query } from '@/types'

const baseUrl: string = '/${moduleNameCase}/${functionName}'

// ${tableComment}API
export const ${moduleNameCase}${functionNamePascal}Api: EnabledCrudApi<${moduleNamePascal}${functionNamePascal}Entity, ${moduleNamePascal}${functionNamePascal}Query> = {
	// 通用CRUD接口
	...createCrudApi<${moduleNamePascal}${functionNamePascal}Entity, ${moduleNamePascal}${functionNamePascal}Query>(baseUrl)
}
```

- [ ] **Step 2: new-28-2788.ftl（types，完整内容）**

```
import { Key, PageQuery } from '@/types'
<#function getJSType attrType>
	<#if attrType == "Integer" || attrType == "int" || attrType == "Long" || attrType == "long">
		<#return "number | string">
	<#elseif attrType == "Float" || attrType == "float" || attrType == "Double" || attrType == "double">
		<#return "number | string">
	<#elseif attrType == "String" || attrType == "char" || attrType == "Character">
		<#return "string">
	<#elseif attrType == "Boolean" || attrType == "boolean">
		<#return "boolean | string">
	<#else>
		<#return "string">
	</#if>
</#function>

/**
 * ${tableComment}实体
 */
export interface ${moduleNamePascal}${functionNamePascal}Entity {
	// id
	id?: Key
<#list fieldList as field>
<#if field.entityBaseField == 0 && field.primaryPk == 0>
	// ${field.fieldComment!}
	${field.attrName}: ${getJSType(field.attrType)}
</#if>
</#list>
}

/**
 * ${tableComment}查询参数
 */
export interface ${moduleNamePascal}${functionNamePascal}Query extends PageQuery {
<#list queryList as field>
	// ${field.fieldComment!}
	${field.attrName}?: ${getJSType(field.attrType)}
</#list>
}
```

- [ ] **Step 3: new-28-181.ftl（index.vue，完整内容）**

```
<template>
	<crud-page :table-hook="tableHook" :form-hook="formHook"></crud-page>
</template>

<script setup lang="ts">
<#function compOf t>
	<#if t == 'textarea' || t == 'editor'><#return 'textarea'>
	<#elseif t == 'number'><#return 'input-number'>
	<#elseif t == 'select' || t == 'radio' || t == 'checkbox'><#return t>
	<#elseif t == 'date'><#return 'date-picker'>
	<#elseif t == 'datetime'><#return 'datetime-picker'>
	<#else><#return 'input'>
	</#if>
</#function>
<#function isOptionComp t>
	<#return t == 'select' || t == 'radio' || t == 'checkbox'>
</#function>
<#assign formKeys = formList?map(f -> f.attrName)>
<#assign gridKeys = gridList?map(f -> f.attrName)>
<#assign queryKeys = queryList?map(f -> f.attrName)>
<#assign dtRange = ''>
<#assign dRange = ''>
<#list queryList as field>
	<#if (field.queryType!'') == 'between' && (field.queryFormType!'') == 'datetime' && dtRange == ''>
		<#assign dtRange = field.attrName>
	<#elseif (field.queryType!'') == 'between' && (field.queryFormType!'') == 'date' && dRange == ''>
		<#assign dRange = field.attrName>
	</#if>
</#list>
<#assign enumNames = []>
<#list fieldList as field>
	<#if field.entityBaseField == 0 && field.primaryPk == 0 && field.enumNameAllUpper?has_content>
		<#assign usesEnum = (formKeys?seq_contains(field.attrName) && isOptionComp(field.formType!''))
			|| (queryKeys?seq_contains(field.attrName) && isOptionComp(field.queryFormType!''))
			|| (gridKeys?seq_contains(field.attrName) && isOptionComp(field.formType!''))>
		<#if usesEnum && !enumNames?seq_contains(field.enumNameAllUpper)>
			<#assign enumNames += [field.enumNameAllUpper]>
		</#if>
	</#if>
</#list>
import { ${moduleNameCase}${functionNamePascal}Api } from '@/api'
<#if enumNames?size gt 0>
import { ${enumNames?join(', ')} } from '@/constant/enum'
import { getLabel } from '@/utils/enum'
</#if>
import type { CrudField, ${moduleNamePascal}${functionNamePascal}Entity, ${moduleNamePascal}${functionNamePascal}Query, UseCrudFormOptions, UseCrudTableOptions } from '@/types'
import { useCrud } from '@/hooks/use-crud'
import CrudPage from '@/components/crud/CrudPage.vue'

defineOptions({
	name: '${moduleNamePascal}${functionNamePascal}'
})

// 统一字段声明
const fields: CrudField[] = [
<#list fieldList as field>
<#if field.entityBaseField == 0 && field.primaryPk == 0>
<#assign inForm = formKeys?seq_contains(field.attrName)>
<#assign inTable = gridKeys?seq_contains(field.attrName)>
<#assign inSearch = queryKeys?seq_contains(field.attrName) && field.attrName != dtRange && field.attrName != dRange>
<#if inForm || inTable || inSearch>
<#assign comp = compOf(field.formType!'')>
<#assign qComp = compOf(field.queryFormType!'')>
	{
		key: '${field.attrName}',
		label: '${field.fieldComment!}',
<#if inForm>
		inForm: true,
</#if>
<#if inSearch>
		inSearch: true,
<#if field.queryFieldSort??>
		searchIndex: ${field.queryFieldSort},
</#if>
</#if>
<#if inTable>
		inTable: true,
<#if field.gridFieldSort??>
		tableIndex: ${field.gridFieldSort},
</#if>
</#if>
<#if comp != 'input'>
		component: '${comp}',
</#if>
<#if field.enumNameAllUpper?has_content && isOptionComp(field.formType!'')>
		options: ${field.enumNameAllUpper}.items,
</#if>
<#if inSearch && (qComp != comp || (isOptionComp(field.queryFormType!'') && !isOptionComp(field.formType!'')))>
		search: { component: '${qComp}'<#if field.enumNameAllUpper?has_content && isOptionComp(field.queryFormType!'')>, options: ${field.enumNameAllUpper}.items</#if> },
</#if>
<#if inForm && field.formRequired == 1>
		form: { ruleList: [{ required: true, message: '${field.fieldComment!}不能为空', trigger: 'blur' }] },
</#if>
<#assign tableParts = []>
<#if inTable && field.enumNameAllUpper?has_content && isOptionComp(field.formType!'')>
<#assign tableParts += ['formatter: getLabel(' + field.enumNameAllUpper + ')']>
</#if>
<#if inTable && field.gridSort == 1>
<#assign tableParts += ["sortable: 'custom'"]>
</#if>
<#if tableParts?size gt 0>
		table: { ${tableParts?join(', ')} },
</#if>
	},
</#if>
</#if>
</#list>
<#if dtRange != ''>
<#assign dtField = queryList?filter(f -> f.attrName == dtRange)?first>
	// 时间区间查询：后端契约 startTime/endTime，defaultTime 保证末日整天覆盖
	{
		key: 'dateTimeRange',
		label: '${dtField.fieldComment!}',
		inSearch: true,
<#if dtField.queryFieldSort??>
		searchIndex: ${dtField.queryFieldSort},
</#if>
		component: 'datetime-range',
		search: { rangeFields: ['startTime', 'endTime'], defaultTime: [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)] }
	},
</#if>
<#if dRange != ''>
<#assign dField = queryList?filter(f -> f.attrName == dRange)?first>
	// 日期区间查询：后端契约 startDate/endDate
	{
		key: 'dateRange',
		label: '${dField.fieldComment!}',
		inSearch: true,
<#if dField.queryFieldSort??>
		searchIndex: ${dField.queryFieldSort},
</#if>
		component: 'date-range',
		search: { rangeFields: ['startDate', 'endDate'] }
	},
</#if>
]

// 初始化表单数据
<#assign formFields = formList?filter(f -> f.entityBaseField == 0 && f.primaryPk == 0)>
const initFormData = (): ${moduleNamePascal}${functionNamePascal}Entity => ({
	id: null,
<#list formFields as field>
	${field.attrName}: <#if compOf(field.formType!'') == 'checkbox'>[]<#else>''</#if><#sep>,</#sep>
</#list>
})

// 表单配置
const formConfig = reactive({
	initFormData,
	submitApi: ${moduleNameCase}${functionNamePascal}Api.submit,
	detailApi: ${moduleNameCase}${functionNamePascal}Api.detail
} as UseCrudFormOptions)

// 初始化查询表单数据
<#assign queryFields = queryList?filter(f -> f.attrName != dtRange && f.attrName != dRange)>
const initQueryData = (): ${moduleNamePascal}${functionNamePascal}Query => ({
<#list queryFields as field>
	${field.attrName}: <#if compOf(field.queryFormType!'') == 'checkbox'>[]<#else>''</#if>,
</#list>
<#if dtRange != ''>
	dateTimeRange: [],
</#if>
<#if dRange != ''>
	dateRange: []
</#if>
})

// 表格配置
const tableConfig = reactive({
	initQueryData,
	dataListApi: ${moduleNameCase}${functionNamePascal}Api.page,
	deleteApi: ${moduleNameCase}${functionNamePascal}Api.deleteList,
	deleteNameKey: '${tableTemplatePropertyData['deleteNameKey']!'id'}',
	tableKey: '${moduleName}-${functionNameKebabCase}'
} as UseCrudTableOptions)

// 统一 hook：fields 自动派生 formSchema / searchSchema / tableColumns
const { tableHook, formHook } = useCrud<${moduleNamePascal}${functionNamePascal}Entity, ${moduleNamePascal}${functionNamePascal}Query, ${moduleNamePascal}${functionNamePascal}Entity>({
	subject: '${tableComment}',
	fields,
	tableConfig,
	formConfig
})
</script>
```

注意：initQueryData 允许尾逗号（TS 合法）；`id: null` 要求 Entity 的 id 为 `id?: Key`（Key 含 null? 若 type-check 报 null 不兼容，则与现网 field-type 一致用 `id: null`——现网就是这么写的，Key 类型已兼容）。

- [ ] **Step 4: 预渲染**：tableId 172/173/171 × 三模板 renderTest（templateGroupType=1, templateGroupId=28）。断言：index 产物含 `useCrud`、`CrudPage`、`fields: CrudField[]`，不含 `useTableAction`/`entityPage`/`form.vue`；173 产物含 `dateTimeRange` 与枚举 `.items`；types 产物含 `id?: Key` 与 `?:`。
- [ ] **Step 5: apply-28.mjs**：updateContentBatch [179,2788,181]；`DELETE /gen/template/deleteList` body `[180]`。
- [ ] **Step 6: 复验**：preview productType=1 productIds=[172,173,171] 全节点成功；tree 确认 180 消失。

---

### Task 3: 组 30 项目模板重建

**Files:**
- Create: `%TEMP%\template-align\build-30.mjs`（闭包扫描 + override + 生成节点清单 plan-30.json）
- Create: `%TEMP%\template-align\overrides\*`（适配文件内容）
- Create: `%TEMP%\template-align\apply-30.mjs`

**Interfaces:**
- Consumes: api.mjs、flat-30.json（二进制 Data URL 来源）。
- Produces: plan-30.json = `[{templateName, fileName, templateType, parentPath, templateContent, templateDesc}]`；apply-30 先 deleteList 全部旧 id，再按父先子后 add。

- [ ] **Step 1: 闭包扫描器**（build-30.mjs 核心逻辑）
  - 根目录 `F:/project/idea/self/yanggu-code-generator/yanggu-code-generator-frontend`。
  - 入口：`src/main.ts` + 显式视图 `src/views/{auth/login.vue,auth/register.vue,user/profile.vue,error/400.vue,error/401.vue,error/403.vue,error/404.vue,error/500.vue,index/index.vue,icon-search/index.vue,test-echarts/index.vue}`。
  - 依赖解析：正则提取 `from '...'`、`import '...'`、`import('...')`、scss `@use '...'`/`@import '...'`；`@/` → src；相对路径按当前文件目录解析；候选后缀 `['', '.ts', '.vue', '.scss', '/index.ts', '/index.vue']`；`virtual:`、裸包名、`?raw` 跳过（资产除外）。
  - 排除：`views/gen/`、`views/menu-badge/`、`business/`、`mocks/`、`api/gen/`、`types/api/gen/`、`*.test.ts`、`utils/markdown.ts`、`styles/markdown.scss`。命中排除的依赖记录到报告（人工核对 override 是否已切断）。
  - 特例注入：`api/gen/menu-badge.ts` → 重定位 `api/menu-badge.ts`；`types/api/gen/menu-badge.ts` → `types/api/menu-badge.ts`（闭包遇到这两个路径时改读重定位 override）。
  - 资产：`src/assets/404.png`、`src/assets/favicon.ico` 用 flat-30 快照中 1890/307 的 Data URL（templateType=2）；`src/icons/svg/**` 全部 svg 文件按文本模板收入。
  - 根文件（不走闭包）：index.html、package.json、tsconfig.json、vite.config.ts、eslint.config.js、.prettierrc.cjs、.gitignore、.env、.env.development、.env.production、pnpm-workspace.yaml、auto-imports.d.ts、components.d.ts。
  - 输出每个文件：templateContent = override 存在则用 override；否则原文，若含 `${` 则整文件包 `<#noparse>\n...\n</#noparse>`。templateName 沿用「路径扁平化名」（如 `layout-navbar-index.vue` 风格：相对 src 路径去 `/` 换 `-`，根文件原名），fileName=真实文件名；目录节点 fileName=目录名。
- [ ] **Step 2: overrides**（关键内容）
  - `package.json`：基于当前 package.json，name/version/description 换 `${projectName}`/`${projectVersion}`/`${projectDesc}`；删 deps：@codemirror/*、codemirror、vue-codemirror、highlight.js、markdown-it、markdown-it-anchor；删 devDeps：@types/markdown-it、msw、vitest；scripts 删 test/test:watch；keywords 删 generator/code-generator。保留 lodash-es/sortablejs/qs/dayjs/nprogress/echarts/vue-echarts/enum-plus 等（闭包扫描报告确认消费）。
  - `vite.config.ts`：删 `import { mswInjectPlugin } ...` 行、`mswInjectPlugin()` 调用（含注释）、server.fs 块（含注释）；`port: 5000` → `port: ${projectPort}`。
  - `tsconfig.json`：include 数组删 `"vitest.config.ts"`。
  - `.env`：`VITE_APP_TITLE='${projectDesc}'`；`.env.development`：`VITE_API_URL=http://localhost:8080/${projectName}`；`.env.production` 原文。
  - `pnpm-workspace.yaml`：删 msw 两行。
  - `config/menu.ts`：删 MENU_BADGE_MANAGE_MENU 定义、DEFAULT_BUSINESS_MENUS 中 project-git 与 /gen 两个菜单对象及末尾 `MENU_BADGE_MANAGE_MENU` 引用；保留其余。
  - `views/index/index.vue`：简单欢迎页（el-card + 项目名 `${projectName}` + 描述 `${projectDesc}`，defineOptions name:'Index'）。
  - `styles/index.scss`：删 markdown @use 行。
  - `constant/enum.ts`：保留 import Enum、TagType/TagEffect 类型、LAYOUT_SIZE_TYPES、LayoutSize；删 TAG_TYPE_OPTIONS/TAG_EFFECT_OPTIONS 与全部生成器业务枚举；末尾追加：

```
<#list enumModelList as enumModel>
// ${enumModel.enumDesc}枚举
export const ${enumModel.enumNameAllUpper} = Enum({
<#list enumModel.enumItemList as item>
	${item.enumItemNameAllUpper}: { value: <#if item.enumItemCode?is_string>'${item.enumItemCode}'<#else>${item.enumItemCode}</#if>, label: '${item.enumItemDesc}' }<#if item_has_next>,</#if>
</#list>
} as const)

</#list>
```

  - `api/index.ts`：

```
/**
 * API 统一导出
 */

// 认证模块
export { authApi } from '@/api/auth'

// 菜单徽章
export * from '@/api/menu-badge'

<#list tableModelList as tableModel>
// ${tableModel.tableComment}API
export * from '@/api/${tableModel.moduleName}/${tableModel.functionNameKebabCase}'
</#list>
```

  - `types/api/index.ts`：common + `export * from '@/types/api/menu-badge'` + `<#list tableModelList>` 同构。
  - `api/menu-badge.ts`：原文改 import 类型路径不变（'@/types'）、baseUrl `/menu-badge`、导出名 `menuBadgeApi`（同步改 store 引用）、注释去掉 MSW 描述。
  - `store/menu-badge-store.ts`：`import { genMenuBadgeApi } from '@/api/gen/menu-badge'` → `import { menuBadgeApi } from '@/api/menu-badge'`，两处调用同步改名。
  - `store/system-setting-store.ts`：isOpenMenuBadge 默认值 true → false。
  - `types/api/menu-badge.ts`：原文。
- [ ] **Step 3: 逐节点预渲染**：plan-30 中每个 templateType=1 节点 renderTest（templateGroupType=0, templateGroupId=30, projectId=19, testId 不传）。二进制跳过。失败即修 override/闭包，全绿再继续。
- [ ] **Step 4: apply-30.mjs**：`DELETE /gen/template/deleteList`（flat-30 全部 174 id）→ 按目录深度升序 add（parentId 用已建目录映射；根 parentId=0）。add 返回 id 记录到 new-30-ids.json。
- [ ] **Step 5: 复验**：preview productType=0 productIds=[19] 全节点成功；`downloadZip` 项目 19 返回 200（AC-4）。

---

### Task 4: sql 重导出 + 镜像同步

**Files:**
- Modify: `sql/code_generator.sql`（仅 gen_template 段 + AUTO_INCREMENT）
- Modify: `template/default/frontend/**`（清空重建）
- Create: `%TEMP%\template-align\export-sql.mjs`、`sync-mirror.mjs`、`check-sql.mjs`、`check-mirror.mjs`、`diff-report.mjs`

- [ ] **Step 1: export-sql.mjs**：`POST /gen/template/list` body `{}` 取全量存活行（若 list 不含 templateContent 则改用 detailList 分批）；按 id 升序生成 `INSERT INTO \`gen_template\` VALUES (...);`，转义 `\`→`\\`、`'`→`\'`、LF→`\n`、CR→`\r`，Tab 字面量，NULL 列写 NULL，时间列 `'yyyy-MM-dd HH:mm:ss'`，is_delete=0；替换 sql 文件中 gen_template 的 INSERT 段（定位 `-- Records of gen_template` 区间到下一张表注释前），并把该表 CREATE 段 AUTO_INCREMENT 改为 max(id)+1。写回用 UTF8 无 BOM。
- [ ] **Step 2: check-sql.mjs**：行数=DB 存活行数；抽 5 行反转义后与 DB 内容全等；AUTO_INCREMENT>max(id)。
- [ ] **Step 3: sync-mirror.mjs**：删 `template/default/frontend` 下全部内容；按三组 tree：目录链用 fileName，文件用 templateName；templateType=2 解码 Data URL 写二进制，其余写原文。
- [ ] **Step 4: check-mirror.mjs**：文件数=三组文件节点数（含二进制）；逐文件比对（文本全等/二进制字节等）。
- [ ] **Step 5: diff-report.mjs**：重拉三组 tree 与快照对比输出节点增删改清单；拉组 1/29/31/68/79 tree 节点数与内容哈希，与改造前一致（改造前先跑一次基线）。

---

### Task 5: 门禁与收尾

- [ ] **Step 1**：G1 `cd yanggu-code-generator-frontend; npm run type-check`；G2 `npm run lint`（不带 --fix 语义：按 package.json script 原样）；G3 `npm run test`。
- [ ] **Step 2**：G4 `cd yanggu-code-generator-backend; mvn -q test-compile`；G5 `mvn -q test`。
- [ ] **Step 3**：G6/G9 `git status --short` + `git diff --stat`（未提交，对 BASE 用 `git diff c7de9220 --stat`）核对改动面仅 sql/、template/default/frontend/、docs/superpowers/；G7 对 diff 新增行跑 password 模式匹配无命中；G8 无新 commit 则天然满足。
- [ ] **Step 4**：向用户汇报：三组变更统计、验证输出摘要、已知限制（formLayout/popupType 不生效）、回滚方式；**不 commit**，等用户指示。

---

## 执行结果（2026-12-23 回填）

Task 1–5 全部执行完成，实际决策与偏差详见 spec §9（执行记录与决策回填）。要点：

- 组32：222 内容更新（非法枚举 key 加引号修订版）、313 改名 constant；enumId 7/3/21 渲染验证通过。
- 组28：179/2788/181 内容更新、180 删除；分支验证改用表 157/125（原 171/172/173 无查询/枚举配置）；preview 9 文件节点。
- 组30：旧 174 节点删除、新 208 节点（153 文件+55 目录）；151 文本节点 templateTest 全过；preview 189 文件；downloadZip 200。
- Task 4 修正：`/gen/template/list` 不存在、`/page` 只返回叶子 → 改用 MCP 导出 812 个存活 id + detailList 分批；check-sql 全量 812×13 列全等；镜像 157 文件逐文件校验通过；diff-report 确认组 1/29/31/68/79 深比全等。
- Task 5：G1–G9 全绿（G7 两处命中为 `password: ''` 空表单初始值/校验规则，误报）；未 commit；临时 template-live-ids.csv 已删除。
- 补丁（用户反馈 App.vue 幻影红点）：build-30 直读磁盘 CRLF 写库所致，fix-crlf.mjs 将 109 节点归一 LF，sql/镜像/差分/门禁复核全过；详见 spec §9.11。