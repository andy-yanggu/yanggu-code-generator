<template>
	<div class="menu-item">
		<span class="menu-icon-wrap">
			<svg-icon v-if="icon" :icon="icon" is-pointer></svg-icon>
			<!-- 折叠态：徽章统一降级为图标右上角红点 -->
			<span v-if="isCollapse && badgeVisible" class="menu-badge-collapse-dot" :style="{ backgroundColor: badgeColor }"></span>
		</span>
		<text-tooltip :title="title" :max-width="menuTitleMaxWidth" text-class="menu-title"></text-tooltip>
		<!-- 展开态：红点/数字/文本徽章，行尾右对齐；title 提供精确值（99+ 截断时可见原值） -->
		<span
			v-if="!isCollapse && badgeVisible"
			class="menu-badge"
			:class="{ 'is-dot': badge?.type === 'dot' }"
			:style="{ backgroundColor: badgeColor }"
			:title="badgeTitle"
			>{{ badgeText }}</span
		>
	</div>
</template>

<script setup lang="ts">
import SvgIcon from '@/components/svg-icon/index.vue'
import TextTooltip from '@/components/text-tooltip/index.vue'
import { useAppStore, useMenuBadgeStore, useSystemSettingStore } from '@/store'
import { getBadgeColor, getBadgeText, isBadgeVisible } from '@/utils/menu-badge'

defineOptions({
	name: 'MenuItemContent'
})

const props = defineProps({
	icon: {
		type: String,
		required: false,
		default: ''
	},
	title: {
		type: String,
		required: true
	},
	// 菜单绝对路径：徽章缓存的键；不传则不展示徽章
	path: {
		type: String,
		required: false,
		default: ''
	}
})

const appStore = useAppStore()
const systemSettingStore = useSystemSettingStore()
const menuBadgeStore = useMenuBadgeStore()

// 折叠态
const isCollapse = computed(() => appStore.isCollapse)

// 当前菜单徽章（总开关关闭时恒为 undefined）
const badge = computed(() => (props.path ? menuBadgeStore.getBadge(props.path) : undefined))
const badgeVisible = computed(() => isBadgeVisible(badge.value))
const badgeText = computed(() => (badge.value ? getBadgeText(badge.value) : ''))
const badgeColor = computed(() => getBadgeColor(badge.value?.color))
// 数字徽章被 max 截断时，悬浮可见精确值
const badgeTitle = computed(() => {
	if (badge.value?.type === 'count' && typeof badge.value.value === 'number') {
		return String(badge.value.value)
	}
	return badgeText.value
})

const menuTitleMaxWidth = computed(() => {
	// 有徽章时为行尾徽章预留宽度，避免标题把徽章顶出可视区
	const badgeReserve = badgeVisible.value && !isCollapse.value ? 44 : 0
	return systemSettingStore.menu.menuExpandWidth - 100 - badgeReserve + 'px'
})
</script>

<style scoped>
.menu-item {
	display: flex;
	align-items: center; /* 图标+文字垂直居中 */
	flex: 1;
	min-width: 0;
}

/* 图标容器：折叠态红点的定位锚点 */
.menu-icon-wrap {
	position: relative;
	display: inline-flex;
	flex-shrink: 0;
}

/* 折叠态红点：锚定图标右上角 */
.menu-badge-collapse-dot {
	position: absolute;
	top: -2px;
	right: calc(var(--menu-icon-gap) - 4px);
	width: 8px;
	height: 8px;
	border-radius: 50%;
}

/* 展开态徽章：行尾右对齐的胶囊 */
.menu-badge {
	margin-left: auto;
	padding: 0 6px;
	height: 18px;
	line-height: 18px;
	border-radius: 9px;
	font-size: 12px;
	color: #fff;
	flex-shrink: 0;
}

/* 红点形态：无文字的小圆点 */
.menu-badge.is-dot {
	width: 8px;
	height: 8px;
	padding: 0;
	border-radius: 50%;
}
</style>