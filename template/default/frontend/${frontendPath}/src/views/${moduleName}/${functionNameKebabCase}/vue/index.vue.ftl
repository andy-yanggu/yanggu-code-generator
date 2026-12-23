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
		<#assign usesEnum = (formKeys?seq_contains(field.attrName) && isOptionComp(field.formType!'')) || (queryKeys?seq_contains(field.attrName) && isOptionComp(field.queryFormType!'')) || (gridKeys?seq_contains(field.attrName) && isOptionComp(field.formType!''))>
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