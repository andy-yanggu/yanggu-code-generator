<template>
	<div class="menu-badge-page">
		<div class="page-header">修改菜单徽章</div>
		<div class="page-body">
			<el-form ref="formRef" :model="form" :rules="rules" label-width="100px" class="badge-form">
				<el-form-item label="菜单" prop="path">
					<el-tree-select
						v-model="form.path"
						:data="userStore.menuList"
						:props="treeProps"
						node-key="path"
						filterable
						default-expand-all
						check-strictly
						placeholder="请选择菜单"
						@change="handleMenuChange"
					>
						<template #default="{ data }">
							<icon-text-tooltip :icon="data.meta.icon" :title="menuPreferenceStore.getEffective(data.path, data.meta).title"></icon-text-tooltip>
						</template>
					</el-tree-select>
				</el-form-item>
				<el-form-item label="徽章值" prop="value">
					<el-input v-model="form.value" placeholder="请输入徽章值" :disabled="form.dot" clearable></el-input>
				</el-form-item>
				<el-form-item label="徽章类型" prop="type">
					<el-select v-model="form.type" placeholder="请选择徽章类型" :disabled="form.dot">
						<el-option label="数字" value="count"></el-option>
						<el-option label="文本" value="text"></el-option>
					</el-select>
				</el-form-item>
				<el-form-item label="颜色" prop="color">
					<el-select v-model="form.color">
						<el-option v-for="c in COLOR_OPTIONS" :key="c.value" :label="c.label" :value="c.value"></el-option>
					</el-select>
				</el-form-item>
				<el-form-item label="圆点">
					<el-switch v-model="form.dot"></el-switch>
				</el-form-item>
				<el-form-item>
					<el-button type="primary" :loading="submitting" @click="handleUpdate">更新</el-button>
					<el-button type="danger" plain :disabled="!form.path" :loading="clearing" @click="handleClear">清除徽章</el-button>
				</el-form-item>
			</el-form>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import { useMenuBadgeStore, useMenuPreferenceStore, useUserStore } from '@/store'
import type { MenuBadgeType, MenuInfo } from '@/types'
import IconTextTooltip from '@/components/icon-text-tooltip/index.vue'

defineOptions({
	name: 'MenuBadge'
})

const userStore = useUserStore()
const menuPreferenceStore = useMenuPreferenceStore()
const menuBadgeStore = useMenuBadgeStore()

// 语义色选项：与 utils/menu-badge 的 getBadgeColor 映射同源；danger 即缺省色
const COLOR_OPTIONS = [
	{ value: 'danger', label: '红（danger，缺省）' },
	{ value: 'warning', label: '橙（warning）' },
	{ value: 'success', label: '绿（success）' },
	{ value: 'primary', label: '蓝（primary）' },
	{ value: 'info', label: '灰（info）' }
]

// 表单模型：dot 开启时徽章值/徽章类型不参与提交；颜色对三种形态均生效
const form = reactive({
	path: '',
	value: '',
	type: 'count' as MenuBadgeType,
	color: 'danger',
	dot: false
})

const formRef = ref<FormInstance>()
const submitting = ref(false)
const clearing = ref(false)

// 菜单树：标题走偏好有效值，与系统设置里的默认菜单选择器同源
const treeProps = {
	label: (data: MenuInfo) => menuPreferenceStore.getEffective(data.path, data.meta).title,
	value: 'path',
	children: 'children'
}

// 徽章值校验：圆点模式跳过；数字必须为有限数值；文本不能为空
const validateValue = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
	if (form.dot) {
		callback()
		return
	}
	if (form.type === 'count') {
		if (value.trim() === '' || !Number.isFinite(Number(value))) {
			callback(new Error('数字徽章的徽章值必须为数值'))
			return
		}
	} else if (value.trim() === '') {
		callback(new Error('文本徽章的徽章值不能为空'))
		return
	}
	callback()
}

const rules: FormRules = {
	path: [{ required: true, message: '请选择菜单', trigger: 'change' }],
	type: [{ required: true, message: '请选择徽章类型', trigger: 'change' }],
	value: [{ validator: validateValue, trigger: 'blur' }]
}

// 切换菜单时回填当前徽章，便于在现有值上修改
const handleMenuChange = (path: string) => {
	const badge = menuBadgeStore.getBadge(path)
	form.dot = badge?.type === 'dot'
	form.type = badge && badge.type !== 'dot' ? badge.type : 'count'
	form.value = badge?.value != null ? String(badge.value) : ''
	form.color = badge?.color ?? 'danger'
	formRef.value?.clearValidate()
}

// 提交更新：走徽章更新接口（当前 MSW mock），成功后 store 缓存同步、菜单立即响应
const handleUpdate = async () => {
	if (!formRef.value) {
		return
	}
	const valid = await formRef.value.validate().catch(() => false)
	if (!valid) {
		return
	}
	submitting.value = true
	try {
		const ok = await menuBadgeStore.updateBadge(
			form.dot
				? { path: form.path, type: 'dot', color: form.color }
				: {
						path: form.path,
						type: form.type,
						value: form.type === 'count' ? Number(form.value) : form.value,
						color: form.color
					}
		)
		if (ok) {
			ElMessage.success('菜单徽章已更新')
		} else {
			ElMessage.error('菜单徽章更新失败')
		}
	} finally {
		submitting.value = false
	}
}

// 清除徽章：value=null 真删除（mock 删条目 + store 删缓存），二次确认防误触；
// 补齐 text/dot 徽章在页面上的清除路径（校验不允许空值提交，故不能靠更新清空）
const handleClear = async () => {
	if (!form.path) {
		return
	}
	const confirmed = await ElMessageBox.confirm(`清除后菜单 ${form.path} 的徽章将立即消失（真删除），是否继续？`, '清除徽章', {
		confirmButtonText: '清除',
		cancelButtonText: '取消',
		type: 'warning'
	}).catch(() => false)
	if (!confirmed) {
		return
	}
	clearing.value = true
	try {
		const ok = await menuBadgeStore.clearBadge(form.path)
		if (ok) {
			ElMessage.success('徽章已清除')
			form.value = ''
			form.dot = false
			form.type = 'count'
			form.color = 'danger'
			formRef.value?.clearValidate()
		} else {
			ElMessage.error('徽章清除失败')
		}
	} finally {
		clearing.value = false
	}
}
</script>

<style scoped>
.menu-badge-page {
	min-height: 100%;
	background-color: var(--el-bg-color);
}

.page-header {
	padding: 16px 20px;
	font-size: 16px;
	font-weight: 600;
	border-bottom: 1px solid var(--el-border-color-lighter);
}

.page-body {
	padding: 40px 20px;
}

.badge-form {
	max-width: 560px;
}

.badge-form .el-tree-select,
.badge-form .el-select {
	width: 100%;
}
</style>