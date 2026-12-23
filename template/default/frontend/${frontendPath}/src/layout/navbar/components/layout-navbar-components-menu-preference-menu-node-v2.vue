<#noparse>
<template>
	<div class="pref-menu" :style="depthStyle">
		<!-- 菜单 header 行：服务端图标（可缺）/ 标题区域（双击行进入编辑）/ 三 chip / gutter (修改徽标 + 展开箭头) -->
		<div class="pref-menu-header" :class="{ 'is-hit': isSelfHit }" @click="onHeaderClick" @dblclick.stop="onHeaderDblClick">
			<svg-icon v-if="node.icon" :icon="node.icon" class="pref-menu-icon"></svg-icon>

			<template v-if="isEditing">
				<el-input
					ref="editInputRef"
					v-model="draftTitle"
					size="small"
					clearable
					placeholder="请输入自定义标题"
					class="pref-menu-edit-input"
					@click.stop
					@keydown.enter.stop="saveEdit"
					@keydown.esc.stop="cancelEdit"
				></el-input>
				<div class="pref-menu-edit-btns" @click.stop>
					<el-button type="primary" :icon="Check" link size="small" @click="saveEdit"></el-button>
					<el-button :icon="Close" link size="small" @click="cancelEdit"></el-button>
				</div>
			</template>
			<template v-else>
				<!-- 方案 A：直显生效名；自定义时主色+虚线下划线，tooltip 分行带标签显示当前名称/服务端原名，消解截断歧义 -->
				<el-tooltip placement="top" :show-after="400">
					<template #content>
						<div v-if="customTitle" class="pref-title-tip">
							<div>当前名称：{{ effectiveTitle }}</div>
							<div class="pref-title-tip-origin">服务端原名：{{ node.title }}</div>
						</div>
						<div v-else>{{ node.title }}</div>
					</template>
					<span class="pref-menu-title" :class="{ 'is-custom': !!customTitle }">
						<span v-for="(seg, i) in titleSegments" :key="i" :class="{ 'pref-hit': seg.hit }">{{ seg.text }}</span>
					</span>
				</el-tooltip>

				<div class="pref-chips">
					<span class="pref-chip" :class="{ 'is-on': effectiveCache, 'is-modified': isCacheModified }">
						<span class="pref-chip-label">缓存</span>
						<span class="pref-chip-value">{{ effectiveCache ? '●' : '○' }}</span>
						<span v-if="isCacheModified" class="pref-chip-dot"></span>
					</span>
					<span class="pref-chip" :class="{ 'is-on': showMenu, 'is-modified': isShowMenuModified }">
						<span class="pref-chip-label">菜单</span>
						<span class="pref-chip-value">{{ showMenu ? '●' : '○' }}</span>
						<span v-if="isShowMenuModified" class="pref-chip-dot"></span>
					</span>
					<span class="pref-chip" :class="{ 'is-on': showTab, 'is-modified': isShowTabModified }">
						<span class="pref-chip-label">标签</span>
						<span class="pref-chip-value">{{ showTab ? '●' : '○' }}</span>
						<span v-if="isShowTabModified" class="pref-chip-dot"></span>
					</span>
				</div>
			</template>

			<div class="pref-gutter">
				<!-- gutter 语义序：状态(●) → 导航 affordance(⌄)，箭头固定最右与手风琴惯例一致 -->
				<span v-if="hasAnyFieldModified" class="pref-dot" title="该菜单有偏好修改"></span>
				<el-icon class="pref-menu-arrow" :class="{ 'is-expanded': isExpanded }"><ArrowDown /></el-icon>
			</div>
		</div>

		<!-- 展开配置面板：三 switch + 仅恢复此菜单（标题编辑已上提至 header） -->
		<el-collapse-transition>
			<div v-show="isExpanded" class="pref-menu-panel">
				<div class="pref-panel-row">
					<el-text class="pref-panel-label">页面缓存</el-text>
					<el-text class="pref-panel-default">默认：{{ node.serverCache ? '开' : '关' }}</el-text>
					<el-switch v-model="effectiveCache" inline-prompt active-text="开" inactive-text="关"></el-switch>
				</div>
				<div class="pref-panel-row">
					<el-text class="pref-panel-label">显示在菜单</el-text>
					<el-text class="pref-panel-default">默认：{{ node.serverHideMenu ? '关' : '开' }}</el-text>
					<el-switch v-model="showMenu" inline-prompt active-text="开" inactive-text="关"></el-switch>
				</div>
				<div class="pref-panel-row">
					<el-text class="pref-panel-label">显示在标签栏</el-text>
					<el-text class="pref-panel-default">默认：{{ node.serverHideTab ? '关' : '开' }}</el-text>
					<el-switch v-model="showTab" inline-prompt active-text="开" inactive-text="关"></el-switch>
				</div>

				<div v-if="hasAnyFieldModified" class="pref-panel-actions">
					<el-button link size="small" type="danger" @click="restoreThisMenu">仅恢复此菜单</el-button>
				</div>
			</div>
		</el-collapse-transition>
	</div>
</template>

<script setup lang="ts">
import { ArrowDown, Check, Close } from '@element-plus/icons-vue'
import { storeToRefs } from 'pinia'
import { useMenuPreferenceStore } from '@/store'
import type { MenuPreferenceItem } from '@/types'
import SvgIcon from '@/components/svg-icon/index.vue'
import { type PreferenceTreeNode, splitHighlight } from './menu-preference-v2-utils'

defineOptions({
	name: 'MenuPreferenceMenuNodeV2'
})

const props = defineProps<{
	node: PreferenceTreeNode
	depth: number
	keyword: string
}>()

const menuPreferenceStore = useMenuPreferenceStore()
const { preferenceMap } = storeToRefs(menuPreferenceStore)

// 面板展开状态：menu-node 本地管理，不冒泡到 section
const isExpanded = ref(false)
// 标题 inline 编辑态：双击行开启（与目录行一致）
const isEditing = ref(false)
const draftTitle = ref('')
const editInputRef = ref<{ focus?: () => void } | null>(null)

const preference = computed<MenuPreferenceItem | undefined>(() => preferenceMap.value[props.node.path])

const effectiveTitle = computed(() => preference.value?.title || props.node.title)
const customTitle = computed(() => (preference.value?.title && preference.value.title !== props.node.title ? preference.value.title : null))

// 统一写入：单字段 patch，syncPreference 内部会清洗等于默认的字段
const saveField = (field: keyof MenuPreferenceItem, value: boolean, serverDefault: boolean) => {
	menuPreferenceStore.syncPreference(props.node.path, { [field]: value } as MenuPreferenceItem, { [field]: serverDefault } as MenuPreferenceItem)
}

const effectiveCache = computed<boolean>({
	get: () => preference.value?.cache ?? props.node.serverCache,
	set: val => saveField('cache', val, props.node.serverCache)
})
const showMenu = computed<boolean>({
	get: () => !(preference.value?.hideMenu ?? props.node.serverHideMenu),
	set: val => saveField('hideMenu', !val, props.node.serverHideMenu)
})
const showTab = computed<boolean>({
	get: () => !(preference.value?.hideTab ?? props.node.serverHideTab),
	set: val => saveField('hideTab', !val, props.node.serverHideTab)
})

// 修改标记：直接以 pref 字段是否被存储为准（syncPreference 保证存进去的一定偏离默认）
const isCacheModified = computed(() => preference.value?.cache !== undefined)
const isShowMenuModified = computed(() => preference.value?.hideMenu !== undefined)
const isShowTabModified = computed(() => preference.value?.hideTab !== undefined)
const isTitleModified = computed(() => !!preference.value?.title && preference.value.title !== props.node.title)
const hasAnyFieldModified = computed(() => isTitleModified.value || isCacheModified.value || isShowMenuModified.value || isShowTabModified.value)

// 搜索命中相关
const titleSegments = computed(() => splitHighlight(effectiveTitle.value, props.keyword))
const isSelfHit = computed(() => {
	const kw = props.keyword.trim().toLowerCase()
	return !!kw && props.node.title.toLowerCase().includes(kw)
})

const depthStyle = computed(() => ({ paddingLeft: `${props.depth * 20}px` }))

const toggleExpand = () => {
	isExpanded.value = !isExpanded.value
}

// 双击与单击的时序处理：单击延迟 220ms 执行展开/折叠；期间发生 dblclick 则取消，直接进入标题编辑
let clickTimer: ReturnType<typeof setTimeout> | null = null

const onHeaderClick = () => {
	if (isEditing.value) {
		return
	}
	if (clickTimer) {
		clearTimeout(clickTimer)
		clickTimer = null
		return
	}
	clickTimer = setTimeout(() => {
		toggleExpand()
		clickTimer = null
	}, 220)
}

const onHeaderDblClick = () => {
	if (isEditing.value) {
		return
	}
	if (clickTimer) {
		clearTimeout(clickTimer)
		clickTimer = null
	}
	startEdit()
}

const startEdit = () => {
	draftTitle.value = effectiveTitle.value
	isEditing.value = true
	nextTick(() => editInputRef.value?.focus?.())
}

const cancelEdit = () => {
	isEditing.value = false
}

const saveEdit = () => {
	const trimmed = draftTitle.value.trim()
	// 空串或等于原值：写入 undefined，让 syncPreference 清洗掉 title 字段
	const next = trimmed && trimmed !== props.node.title ? trimmed : undefined
	menuPreferenceStore.syncPreference(props.node.path, { title: next } as MenuPreferenceItem, { title: props.node.title } as MenuPreferenceItem)
	isEditing.value = false
}

// 关键词变化时静默退出编辑（避免输入框残留在被过滤掉的行上）
watch(
	() => props.keyword,
	() => {
		if (isEditing.value) {
			isEditing.value = false
		}
	}
)

const restoreThisMenu = async () => {
	try {
		await ElMessageBox.confirm(`恢复【${props.node.title}】的所有偏好为服务端默认？`, '提示', {
			type: 'warning',
			confirmButtonText: '确定',
			cancelButtonText: '取消'
		})
		menuPreferenceStore.removePreference(props.node.path)
		ElMessage.success('已恢复该菜单为默认')
	} catch {
		// 用户取消：静默
	}
}
</script>

<style scoped>
/* 方案一（v1 同款）：菜单行常驻卡片边框，白底；圆角裁切交给容器 */
.pref-menu {
	margin-bottom: 8px;
	border: 1px solid var(--el-border-color-lighter);
	border-radius: 6px;
	background-color: var(--el-bg-color);
	overflow: hidden;
}

.pref-menu-header {
	display: flex;
	align-items: center;
	gap: 6px;
	height: 44px;
	padding: 0 12px;
	cursor: pointer;
	user-select: none;
	transition: background-color 0.15s;
}

.pref-menu-header:hover {
	background-color: var(--el-fill-color-lighter);
}

.pref-menu-header.is-hit {
	background-color: var(--el-color-warning-light-9);
}

.pref-menu-icon {
	color: inherit;
	font-size: 14px;
	flex-shrink: 0;
}

.pref-menu-title {
	max-width: 220px;
	/* 窄面板下优先截断标题而非顶飞 chip（chip/gutter 均 flex-shrink:0） */
	flex-shrink: 1;
	min-width: 48px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	color: var(--el-text-color-primary);
	font-size: 13px;
}

/* 自定义名直显：主色 + 虚线下划线标记“这是覆盖值” */
.pref-menu-title.is-custom {
	color: var(--el-color-primary);
	text-decoration: underline dotted;
	text-underline-offset: 3px;
}

/* tooltip 内容：分行带标签，第一行永远是完整生效名 */
.pref-title-tip {
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.pref-title-tip-origin {
	opacity: 0.7;
}

.pref-chips {
	display: flex;
	align-items: center;
	gap: 4px;
	margin-left: auto;
	margin-right: 8px;
	flex-shrink: 0;
}

.pref-chip {
	position: relative;
	display: inline-flex;
	align-items: center;
	gap: 2px;
	padding: 2px 8px;
	background-color: var(--el-fill-color);
	border-radius: 10px;
	font-size: 11px;
	line-height: 1.4;
	color: var(--el-text-color-regular);
	white-space: nowrap;
}

.pref-chip .pref-chip-value {
	color: var(--el-text-color-secondary);
	font-size: 10px;
}

.pref-chip.is-on .pref-chip-value {
	color: var(--el-color-primary);
}

.pref-chip.is-modified {
	background-color: var(--el-color-primary-light-9);
}

.pref-chip-dot {
	position: absolute;
	top: -1px;
	right: -1px;
	width: 5px;
	height: 5px;
	border-radius: 50%;
	background-color: var(--el-color-primary);
	box-shadow: 0 0 0 1.5px var(--el-bg-color);
}

.pref-gutter {
	display: flex;
	align-items: center;
	gap: 4px;
	min-width: 30px;
	justify-content: flex-end;
	flex-shrink: 0;
}

.pref-menu-edit-input {
	width: 200px;
	flex-shrink: 0;
}

.pref-menu-edit-btns {
	display: flex;
	gap: 2px;
}

.pref-menu-arrow {
	font-size: 12px;
	color: var(--el-text-color-secondary);
	transition: transform 0.2s ease;
}

.pref-menu-arrow.is-expanded {
	transform: rotate(180deg);
}

.pref-dot {
	display: inline-block;
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background-color: var(--el-color-primary);
}

/* v1 .item-toggles 同款：header→分割线 8px，分割线→首行 6px，行距 gap 6px，左右内衬 12px 对齐卡片 */
.pref-menu-panel {
	display: flex;
	flex-direction: column;
	gap: 6px;
	margin: 8px 12px 12px;
	padding-top: 6px;
	border-top: 1px solid var(--el-border-color-extra-light);
}

.pref-panel-row {
	display: flex;
	align-items: center;
	gap: 8px;
	min-height: 32px;
}

.pref-panel-label {
	width: 88px;
	flex-shrink: 0;
	font-size: 12px;
	color: var(--el-text-color-primary);
}

.pref-panel-default {
	flex: 1;
	font-size: 11px;
	color: var(--el-text-color-secondary);
}

.pref-panel-actions {
	display: flex;
	justify-content: flex-end;
	margin-top: 6px;
	padding-top: 6px;
	border-top: 1px dashed var(--el-border-color-lighter);
}

.pref-hit {
	background-color: var(--el-color-warning-light-5);
	padding: 0 2px;
	border-radius: 2px;
}

:deep(.el-switch) {
	--el-switch-on-color: var(--el-color-primary);
	--el-switch-off-color: var(--el-color-danger);
}
</style>

</#noparse>