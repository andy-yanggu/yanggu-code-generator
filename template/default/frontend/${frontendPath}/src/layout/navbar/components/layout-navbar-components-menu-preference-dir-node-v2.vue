<#noparse>
<template>
	<div class="pref-dir" :style="depthStyle">
		<!-- 目录 header：折叠箭头 / 服务端图标（可缺）/ 标题（双击行进入编辑）/ 子项数 badge / 修改徽标 -->
		<div class="pref-dir-header" :class="{ 'is-expanded': isExpanded, 'is-hit': isSelfHit }" @click="onHeaderClick" @dblclick.stop="onHeaderDblClick">
			<el-icon class="pref-dir-arrow" :class="{ 'is-expanded': isExpanded }"><CaretRight /></el-icon>
			<svg-icon v-if="node.icon" :icon="node.icon" class="pref-dir-icon"></svg-icon>

			<template v-if="isEditing">
				<el-input
					ref="editInputRef"
					v-model="draftTitle"
					size="small"
					clearable
					placeholder="请输入自定义标题"
					class="pref-dir-edit-input"
					@click.stop
					@keydown.enter.stop="saveEdit"
					@keydown.esc.stop="cancelEdit"
				></el-input>
				<div class="pref-dir-edit-btns" @click.stop>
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
					<span class="pref-dir-title" :class="{ 'is-custom': !!customTitle }">
						<span v-for="(seg, i) in titleSegments" :key="i" :class="{ 'pref-hit': seg.hit }">{{ seg.text }}</span>
					</span>
				</el-tooltip>

				<!-- 区分目录/菜单的信息锁点：目录行右侧提供"共 N 项" badge，菜单行对应位置是三 chip -->
				<span class="pref-count-badge" title="该目录下包含的子项数量">共 {{ node.children.length }} 项</span>

				<div class="pref-gutter">
					<span v-if="showModifiedDot" class="pref-dot" :title="dotTitle"></span>
				</div>
			</template>
		</div>

		<!-- 子节点：目录内嵌套 dir / menu，递归 -->
		<el-collapse-transition>
			<div v-show="isExpanded" class="pref-dir-children">
				<template v-for="child in node.children" :key="child.path">
					<menu-preference-dir-node-v2
						v-if="child.children.length > 0"
						:node="child"
						:depth="depth + 1"
						:keyword="keyword"
						:expanded-dirs="expandedDirs"
					></menu-preference-dir-node-v2>
					<menu-preference-menu-node-v2 v-else :node="child" :depth="depth + 1" :keyword="keyword"></menu-preference-menu-node-v2>
				</template>
			</div>
		</el-collapse-transition>
	</div>
</template>

<script setup lang="ts">
import { CaretRight, Check, Close } from '@element-plus/icons-vue'
import { storeToRefs } from 'pinia'
import { useMenuPreferenceStore } from '@/store'
import type { MenuPreferenceItem } from '@/types'
import SvgIcon from '@/components/svg-icon/index.vue'
import { hasAnyDescendantModified, type PreferenceTreeNode, splitHighlight } from './menu-preference-v2-utils'
import MenuPreferenceDirNodeV2 from './menu-preference-dir-node-v2.vue'
import MenuPreferenceMenuNodeV2 from './menu-preference-menu-node-v2.vue'

defineOptions({
	name: 'MenuPreferenceDirNodeV2'
})

const props = defineProps<{
	node: PreferenceTreeNode
	depth: number
	keyword: string
	/** 由 section 持有的目录展开集合；此处按引用读写内部，不做整体替换（合规 vue/no-mutating-props shallowOnly） */
	expandedDirs: Set<string>
}>()

const menuPreferenceStore = useMenuPreferenceStore()
const { preferenceMap } = storeToRefs(menuPreferenceStore)

const isEditing = ref(false)
const draftTitle = ref('')
const editInputRef = ref<{ focus?: () => void } | null>(null)

const isExpanded = computed(() => props.expandedDirs.has(props.node.path))

const preference = computed<MenuPreferenceItem | undefined>(() => preferenceMap.value[props.node.path])
const customTitle = computed(() => (preference.value?.title && preference.value.title !== props.node.title ? preference.value.title : null))
const effectiveTitle = computed(() => customTitle.value || props.node.title)
const isOwnTitleModified = computed(() => !!customTitle.value)
const showModifiedDot = computed(() => hasAnyDescendantModified(props.node, path => preferenceMap.value[path]))
const dotTitle = computed(() => (isOwnTitleModified.value ? '目录名已自定义' : '该目录子树内有配置改动'))

const titleSegments = computed(() => splitHighlight(effectiveTitle.value, props.keyword))
const isSelfHit = computed(() => {
	const kw = props.keyword.trim().toLowerCase()
	return !!kw && props.node.title.toLowerCase().includes(kw)
})

const depthStyle = computed(() => ({ paddingLeft: `${props.depth * 20}px` }))

const toggleExpand = () => {
	if (props.expandedDirs.has(props.node.path)) {
		props.expandedDirs.delete(props.node.path)
	} else {
		props.expandedDirs.add(props.node.path)
	}
}

// 双击与单击的时序处理：单击延迟 220ms 执行 toggle；期间发生 dblclick 则取消 toggle，直接进入编辑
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
	draftTitle.value = customTitle.value || props.node.title
	isEditing.value = true
	nextTick(() => editInputRef.value?.focus?.())
}

const cancelEdit = () => {
	isEditing.value = false
}

const saveEdit = () => {
	const trimmed = draftTitle.value.trim()
	const next = trimmed && trimmed !== props.node.title ? trimmed : undefined
	menuPreferenceStore.syncPreference(props.node.path, { title: next } as MenuPreferenceItem, { title: props.node.title } as MenuPreferenceItem)
	isEditing.value = false
}

// 关键词变化时，正在编辑的行静默退出编辑（避免输入框残留在被过滤掉的行上）
watch(
	() => props.keyword,
	() => {
		if (isEditing.value) {
			isEditing.value = false
		}
	}
)
</script>

<style scoped>
.pref-dir {
	margin-bottom: 4px;
}

.pref-dir-header {
	position: relative;
	display: flex;
	align-items: center;
	gap: 6px;
	height: 40px;
	padding: 0 12px;
	background-color: var(--el-fill-color-lighter);
	border-radius: 6px;
	cursor: pointer;
	user-select: none;
	transition: background-color 0.15s;
}

.pref-dir-header:hover {
	background-color: var(--el-fill-color);
}

.pref-dir-header.is-hit {
	background-color: var(--el-color-warning-light-9);
}

.pref-dir-arrow {
	font-size: 12px;
	color: var(--el-text-color-secondary);
	transition: transform 0.2s ease;
	flex-shrink: 0;
}

.pref-dir-arrow.is-expanded {
	transform: rotate(90deg);
}

.pref-dir-icon {
	/* 不再强制主色：回退为继承当前文字颜色，与菜单行一致，避免与服务端 icon 自身的颜色预期相冲 */
	color: inherit;
	font-size: 14px;
	flex-shrink: 0;
}

.pref-dir-title {
	/* 不用 flex:1，否则会把"→ 自定义标题"推到行尾；右侧定位交给 badge 的 margin-left:auto */
	max-width: 200px;
	/* 窄面板下优先截断标题而非顶飞 badge/gutter */
	flex-shrink: 1;
	min-width: 48px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	color: var(--el-text-color-primary);
	font-size: 13px;
	font-weight: 500;
}

/* 自定义名直显：主色 + 虚线下划线标记“这是覆盖值” */
.pref-dir-title.is-custom {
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

.pref-gutter {
	display: flex;
	align-items: center;
	gap: 4px;
	min-width: 20px;
	justify-content: flex-end;
	flex-shrink: 0;
}

/* 目录行专属："共 N 项" badge，与菜单行的三 chip 形成"数字 vs 开关"的信息层区分 */
.pref-count-badge {
	margin-left: auto;
	margin-right: 6px;
	padding: 1px 8px;
	background-color: var(--el-fill-color);
	color: var(--el-text-color-secondary);
	border-radius: 8px;
	font-size: 11px;
	line-height: 1.5;
	white-space: nowrap;
	flex-shrink: 0;
}

.pref-dot {
	display: inline-block;
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background-color: var(--el-color-primary);
}

/* v1 el-collapse-item__wrap/content 同款：内容区 8px 内衬 + 8px 缩进，子项 gap 4px */
.pref-dir-children {
	padding: 8px 8px 8px 16px;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.pref-dir-edit-input {
	width: 200px;
}

.pref-dir-edit-btns {
	display: flex;
	gap: 2px;
}

.pref-hit {
	background-color: var(--el-color-warning-light-5);
	padding: 0 2px;
	border-radius: 2px;
}
</style>

</#noparse>