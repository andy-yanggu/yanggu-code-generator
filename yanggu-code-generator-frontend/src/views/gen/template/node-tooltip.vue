<template>
	<el-tooltip :placement="placement" :show-after="300">
		<template #content>
			<div class="node-tip">
				<div class="node-tip-head">
					<dict-tag :value="node.templateType" :enum-obj="TEMPLATE_TYPES"></dict-tag>
					<!-- 图标与树/标签页同一 getIcon 出口；浮层拿不到展开态，目录固定收起态（口径与 tab 一致） -->
					<svg-icon :icon="nodeIcon"></svg-icon>
					<!-- 红点与树/标签页同语义（都读 isEdited），这里包文件名；未保存+时刻已下沉为 body 的状态行 -->
					<el-badge is-dot :hidden="!node.isEdited">
						<span class="node-tip-name">{{ node.fileName }}</span>
					</el-badge>
				</div>
				<!-- 全空时只留标题行，不渲染空的 grid 容器（也就不会出现一条孤零零的分隔线） -->
				<div v-if="tipRows.length > 0" class="node-tip-body">
					<template v-for="row in tipRows" :key="row.label">
						<span class="node-tip-label">{{ row.label }}</span>
						<span class="node-tip-value">{{ row.value }}</span>
					</template>
				</div>
			</div>
		</template>
		<!-- 触发元素一律由调用方从默认插槽传入：树节点的 .custom-tree-node / tab 的 .tab-label 都被本组件外部的
		     scoped 样式与 Sortable 的 handle 选择器依赖，而 Vue 的 scopeId 只加到子组件根元素，
		     把结构搬进来会让 hover 才出现的编辑图标和 tab 拖拽手柄一起失效 -->
		<slot></slot>
	</el-tooltip>
</template>

<script setup lang="ts">
import type { Placement } from 'element-plus'
import { buildNodeTipRows, getIcon, IMAGE_TYPE_LIST, type Tree } from './tree-utils'
import { TEMPLATE_TYPES } from '@/constant/enum.ts'
import DictTag from '@/components/dict-tag/index.vue'
import SvgIcon from '@/components/svg-icon/index.vue'

defineOptions({
	name: 'GenTemplateNodeTooltip'
})

const props = withDefaults(
	defineProps<{
		// 树节点或 tab 项（两者共享同一批对象引用，字段同源）
		node: Tree
		// 浮层方向；默认 top（树节点与 tab 标签统一往上弹，不遮挡相邻行），调用方按需覆盖
		placement?: Placement
	}>(),
	{
		placement: 'top'
	}
)

const tipRows = computed(() => buildNodeTipRows(props.node))
// 目录固定收起态文件夹：浮层不感知树的展开状态，与 tab 标签同一口径
const nodeIcon = computed(() => getIcon({ expanded: false }, props.node, IMAGE_TYPE_LIST))
</script>

<style scoped>
.node-tip {
	/* 备注可能是一段长文案，不限宽会把 popper 撑满整屏 */
	max-width: 320px;
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.node-tip-head {
	display: flex;
	align-items: center;
	gap: 6px;
	padding-bottom: 6px;
	/* 用 currentColor 混合而不是写死白色：el-tooltip 有 dark / light 两种 effect，写死会在某一种下不可见 */
	border-bottom: 1px solid color-mix(in srgb, currentColor 25%, transparent);
}

.node-tip-name {
	word-break: break-all;
}

/* 红点与树/标签页同口径：EP 默认 is-dot 是 8px，那边都压到 6px，这里不跟就会显大 */
:deep(.el-badge__content.is-fixed.is-dot) {
	right: 0;
}
:deep(.el-badge__content.is-dot) {
	height: 6px;
	width: 6px;
	/* EP 默认带 1px 白边框，border-box 下红芯只剩 4px，深色浮层上还会露白圈，去掉保证实心 6px */
	border: none;
}

.node-tip-body {
	display: grid;
	grid-template-columns: auto 1fr;
	gap: 4px 12px;
	align-items: baseline;
}

/* label 压暗靠 opacity 而不是 type="info"：深色 popper 上 --el-color-info 对比度不足，且换 effect 会一起失效 */
.node-tip-label {
	opacity: 0.65;
	white-space: nowrap;
}

/* pre-line 保留备注里用户自己敲的换行；break-word 兜住长路径式的连续字符 */
.node-tip-value {
	white-space: pre-line;
	word-break: break-word;
}
</style>
