<template>
	<el-card v-if="visible" class="layout-query-card" shadow="hover">
		<el-form ref="formRef" :inline="true" :model="model" :rules="fieldRules" @keyup.enter="handleSearch">
			<el-form-item v-for="(field, index) in normalizedFields" :key="field.key" :prop="field.prop">
				<template #label>
					<form-label-tooltip v-if="field.tooltip" :label="field.label" :tooltip="field.tooltip" />
					<span v-else>{{ field.label }}</span>
				</template>
				<!-- 插槽覆盖（按 field.key 匹配） -->
				<slot :name="field.key" :field="field" :form="model">
					<dynamic-field v-model="model[field.prop]" :field="formFields[index]"></dynamic-field>
				</slot>
			</el-form-item>
			<el-form-item>
				<el-button type="primary" :icon="Search" :loading="loading" @click="handleSearch">查询</el-button>
			</el-form-item>
			<el-form-item>
				<el-button :icon="Refresh" @click="handleReset">重置</el-button>
			</el-form-item>
		</el-form>
	</el-card>
</template>

<script setup lang="ts">
import { Refresh, Search } from '@element-plus/icons-vue'
import type { FormFieldSchema, SearchFieldSchema } from '@/types/schema'
import { normalizeSearchField } from '@/types/schema'
import type { FormItemRule } from 'element-plus'
import DynamicField from './internal/DynamicField.vue'
import FormLabelTooltip from '@/components/form/label-tooltip/index.vue'

defineOptions({
	name: 'CrudSearchForm'
})

const model = defineModel<Record<string, any>>({ required: true })

const props = defineProps<{
	fields: SearchFieldSchema[]
	visible: boolean
	loading?: boolean
}>()

const emit = defineEmits<{
	(e: 'search'): void
	(e: 'reset'): void
}>()

const formRef = ref()

// 归一化搜索字段
const normalizedFields = computed(() => props.fields.map(normalizeSearchField))

// 从字段 schema 收集校验规则
const fieldRules = computed<Record<string, FormItemRule[]>>(() => {
	const rules: Record<string, FormItemRule[]> = {}
	for (const field of normalizedFields.value) {
		if (field.ruleList?.length) {
			rules[field.prop] = [...field.ruleList]
		}
	}
	return rules
})

// SearchFieldSchema → FormFieldSchema（DynamicField 接收 FormFieldSchema）
// 两者共享 InputFieldSchema 基类型（component / options / clearable / filterable / ruleList 等），
// 剔除搜索独有的 rangeFields 后结构兼容，直接 cast 即可。未来 InputFieldSchema 新增属性时自动透传。
// 绑定名加 _ 前缀只为满足 eslint 的 argsIgnorePattern；解构的 key 必须仍写 rangeFields，
// 写成 { _rangeFields } 会让 vue-tsc 报 TS2339（类型上不存在该属性）。
const searchToFormField = ({ rangeFields: _rangeFields, ...field }: SearchFieldSchema): FormFieldSchema =>
	field as FormFieldSchema

// 提前映射成 DynamicField 需要的字段（与 normalizedFields 下标一一对应）。
// 不要在模板里直接调 searchToFormField：模板读了 model[field.prop]，输入一个字符就会重渲染，
// 每次渲染都为每个字段新建对象，导致所有 DynamicField 的 field prop 全部换引用。
const formFields = computed(() => normalizedFields.value.map(searchToFormField))

// 查询（内部校验）
const handleSearch = async () => {
	try {
		await formRef.value?.validate()
		emit('search')
	} catch {
		// 校验不通过
	}
}

// 重置
const handleReset = () => {
	formRef.value?.resetFields()
	emit('reset')
}

// 对外暴露校验相关方法：QueryTable 会把本组件实例 bind 给 hook，
// hook 的 query.reset() 在重置查询条件时需同步清掉 el-form-item 的校验红字。
// 这里包一层箭头函数而非直接暴露 formRef：调用方不需要知道 el-form 的存在，
// 且 formRef 在搜索区被 v-if 折叠时为 undefined，内部已做了安全降级。
const clearValidate = () => formRef.value?.clearValidate()
const resetFields = () => formRef.value?.resetFields()

defineExpose({ clearValidate, resetFields })
</script>
