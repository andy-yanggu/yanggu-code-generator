<template>
	<!-- Ctrl+S 挂根容器而非 code-mirror：焦点落在 tab 名或头部按钮上时也能保存（左侧树面板不在本容器内，仍不拦截） -->
	<el-container v-if="state.tabList.length > 0" style="height: 100%" @keydown.ctrl.s.prevent="handleSaveShortcut">
		<!-- 头部操作区域 -->
		<el-header style="display: flex; flex-direction: column; padding: 0 5px 5px 5px; margin-bottom: 15px">
			<el-row class="head-row">
				<el-col class="path-col">
					<text-tooltip :title="`路径：${fullFilePath}`" :tooltip-content="fullFilePath" max-width="100%"></text-tooltip>
				</el-col>
				<el-col class="action-col">
					<el-tooltip content="用当前编辑内容试渲染" placement="bottom">
						<el-button v-if="![0, 2].includes(activeTabItem.templateType)" size="small" type="warning" :icon="DocumentChecked" @click="testTemplateContent"> 测试 </el-button>
					</el-tooltip>
					<!-- 禁用态也照弹：实测 disabled 只抑制 click，mouseenter/mouseover 与 :hover 仍命中按钮本身，所以不必外层再包一个 span 去承载 tooltip -->
					<!-- 快捷键行只在可保存时出现：无改动时按了是 no-op，提示它反而误导 -->
					<el-tooltip placement="bottom">
						<template #content>
							<div class="save-tooltip">
								<span>{{ activeTabItem.isEdited ? '保存当前文件' : '当前文件无改动' }}</span>
								<span v-if="activeTabItem.isEdited" class="save-tooltip-key">Ctrl + S</span>
							</div>
						</template>
						<el-button :disabled="!activeTabItem.isEdited" size="small" type="primary" :icon="Edit" :loading="submitLoading" @click="saveTemplateContent"> 保存 </el-button>
					</el-tooltip>
					<!-- 文案说清行为边界：只翻 fullScreen 走 CSS 铺满，没走原生全屏，所以 ESC 退不掉 -->
					<el-tooltip content="编辑区铺满窗口（ESC 无效）" placement="bottom">
						<el-button size="small" @click="emit('toggle-full-screen')">
							<svg-icon :icon="fullScreen ? 'icon-fullscreen-exit' : 'icon-fullscreen'" style="margin-right: 5px"></svg-icon>
							{{ fullScreen ? '退出' : '全屏' }}
						</el-button>
					</el-tooltip>
					<el-tooltip content="Freemarker 变量目录" placement="bottom">
						<el-button size="small" :type="variablePanelVisible ? 'primary' : 'default'" plain @click="emit('toggle-variable-panel')">
							<svg-icon icon="icon-variable" style="margin-right: 5px"></svg-icon>
							变量
						</el-button>
					</el-tooltip>
				</el-col>
			</el-row>
			<el-divider style="margin: 5px 0 0"></el-divider>
			<el-tabs ref="tabsRef" v-model="state.activeItemId" tab-position="top" type="card" @tab-click="handleTabClick" @tab-remove="handleTabRemove">
				<el-tab-pane v-for="tabItem in state.tabList" :key="tabItem.id" :name="tabItem.id" closable>
					<template #label>
						<node-tooltip :node="tabItem">
							<div class="tab-label">
								<!-- 修改时添加小红点 -->
								<el-badge is-dot :hidden="!tabItem.isEdited">
									<div style="display: flex; align-items: center; gap: 5px">
										<svg-icon :icon="getIcon({ expanded: false }, tabItem)"></svg-icon>
										{{ tabItem.fileName }}
									</div>
								</el-badge>
							</div>
						</node-tooltip>
					</template>
				</el-tab-pane>
			</el-tabs>
			<!-- tab右键菜单：通用 ContextMenu，target 携带被右键的 tab 项与索引 -->
			<context-menu ref="tabMenuRef" :items="tabMenuItems"></context-menu>
			<!-- 测试页面 -->
			<template-test ref="templateTestRef" @refresh-data-list="refreshActiveItemContent"></template-test>
		</el-header>

		<!-- 代码区域 -->
		<el-main style="padding: 5px; overflow: hidden">
			<template v-if="activeTabItem.templateType === 1">
				<el-scrollbar ref="codeScrollbarRef" style="height: 100%">
					<code-mirror ref="codeMirrorRef" v-model="activeTabItem.templateContent!"></code-mirror>
				</el-scrollbar>
			</template>
			<template v-else-if="activeTabItem.templateType === 2">
				<div style="display: flex; align-items: center; justify-content: center; height: 100%">
					<template v-if="IMAGE_TYPE_LIST.some(tempType => activeTabItem.binaryOriginalFileName?.endsWith(tempType))">
						<el-image :src="activeTabItem.templateContent" fit="fill"></el-image>
					</template>
					<template v-else>
						<el-text size="large" tag="b">文件暂不支持预览（目前只支持图片）</el-text>
					</template>
				</div>
			</template>
		</el-main>
	</el-container>
	<el-main v-else style="display: flex; flex-direction: column; height: 100%">
		<div class="editor-empty">
			<el-text size="large" tag="b">请点击左侧的模板进行查看和修改</el-text>
			<el-divider class="guide-divider"></el-divider>
			<div class="guide-block">
				<el-text tag="b" size="small">编辑区操作</el-text>
				<ul class="guide-list">
					<li>内容改动后右上角「保存」会亮起，按 Ctrl + S 或点按钮保存</li>
					<li>只有「模板文件」能改内容和插入变量，目录与二进制文件只能查看</li>
					<li>tab 可拖拽调序，右键菜单可回滚当前、关闭当前 / 其他 / 左侧 / 右侧 / 未改 / 全部</li>
					<li>右侧「变量」面板列出可插入的 Freemarker 变量，点击即插到光标处</li>
				</ul>
			</div>
		</div>
	</el-main>
</template>

<script setup lang="ts">
import type { TabsPaneContext } from 'element-plus'
import CodeMirror from '@/business/code-mirror/index.vue'
import TemplateTest from '@/views/gen/template/test.vue'
import NodeTooltip from '@/views/gen/template/node-tooltip.vue'
import TextTooltip from '@/components/text-tooltip/index.vue'
import SvgIcon from '@/components/svg-icon/index.vue'
import ContextMenu from '@/components/context-menu/index.vue'
import type { ContextMenuItem } from '@/components/context-menu/types'
import { Back, CloseBold, DocumentChecked, Edit, Remove, Right } from '@element-plus/icons-vue'
import Sortable from 'sortablejs'
import { IMAGE_TYPE_LIST, type Tree } from './tree-utils'
import type { TemplateTreeState } from './use-template-tree-state'

defineOptions({
	name: 'GenTemplateEditorPanel'
})

const props = defineProps<{
	treeState: TemplateTreeState
	templateGroupId: number
	templateGroupType: number
	fullScreen: boolean
	variablePanelVisible: boolean
}>()

const emit = defineEmits<{
	(e: 'toggle-full-screen'): void
	(e: 'toggle-variable-panel'): void
}>()

const {
	state,
	submitLoading,
	activeTabItem,
	fullFilePath,
	getIcon,
	getElementFromTabList,
	saveTemplateContent,
	refreshActiveItemContent,
	handleTabRemove,
	closeCurrentTab,
	closeOtherTabs,
	closeLeftTabs,
	closeRightTabs,
	closeUneditedTabs,
	closeAllTabs,
	rollbackNode
} = props.treeState

const tabsRef = ref()
const templateTestRef = ref()
const codeScrollbarRef = ref()
const tabMenuRef = ref<InstanceType<typeof ContextMenu> | null>(null)
// 带组件实例类型，让 vue-tsc 能校验 code-mirror 新暴露的 insertAtCursor 契约
const codeMirrorRef = ref<InstanceType<typeof CodeMirror> | null>(null)

// 快捷键保存：saveActive 只守了 isEdited 没守在途，容器级监听让连按更容易命中，故在此挡重复提单
const handleSaveShortcut = () => {
	if (!submitLoading.value) {
		saveTemplateContent()
	}
}

// 代码编辑区滚动到顶部（树节点滚动在 tree-panel 内各自处理）
watch(
	() => state.activeItemId,
	() => {
		nextTick(() => {
			codeScrollbarRef.value?.scrollTo({
				top: 0,
				behavior: 'smooth'
			})
		})
	}
)

// 初始化tab拖拽效果
watch(
	() => state.tabList.length > 0,
	() => {
		nextTick(() => {
			initTabSortable()
		})
	}
)

// 实现tab的拖拽排序
const initTabSortable = () => {
	if (!tabsRef.value) {
		return
	}

	const tabsWrapper = tabsRef.value.$el.querySelector('.el-tabs__nav') as HTMLElement
	if (!tabsWrapper) {
		return
	}

	new Sortable(tabsWrapper, {
		animation: 200,
		handle: '.tab-label', // 拖拽手柄
		filter: '.el-icon', // 排除关闭按钮
		preventOnFilter: true,
		onEnd: evt => {
			// el-tab会有一个高亮的样式需要排除掉
			const oldIndex = evt.oldIndex! - 1
			const newIndex = evt.newIndex! - 1
			// 从原数组中取出移动的 tab
			const movedTab = state.tabList.splice(oldIndex, 1)[0]
			// 插入到新位置
			state.tabList.splice(newIndex, 0, movedTab)
			// 设置当前激活的tab
			if (movedTab.id != state.activeItemId) {
				state.activeItemId = movedTab.id
			}
		}
	})
}

// tab点击
const handleTabClick = (tab: TabsPaneContext, _: Event) => {
	state.activeItemId = tab.paneName as number
}

// tab右键菜单 target：被右键的 tab 项与其索引
type TabMenuTarget = { item: Tree; index: number }

const tabMenuItems = computed<ContextMenuItem<TabMenuTarget>[]>(() => [
	// 回滚置顶：只丢内容不关 tab（区别于关闭确认的「否(N)」退出链路），仅脏 tab 显示
	{ key: 'rollback', label: '回滚当前', icon: 'icon-rollback', visible: t => !!t.item.isEdited, onClick: t => rollbackNode(t.item) },
	{ key: 'closeCurrent', label: '关闭当前', icon: CloseBold, onClick: t => closeCurrentTab(t.item, t.index) },
	{ key: 'closeOthers', label: '关闭其他', icon: 'icon-close-others', visible: () => state.tabList.length > 1, onClick: t => closeOtherTabs(t.item) },
	{ key: 'closeLeft', label: '关闭左侧', icon: Back, visible: t => t.index > 0, onClick: t => closeLeftTabs(t.item, t.index) },
	{
		key: 'closeRight',
		label: '关闭右侧',
		icon: Right,
		visible: t => t.index < state.tabList.length - 1,
		onClick: t => closeRightTabs(t.item, t.index)
	},
	{
		key: 'closeUnedited',
		label: '关闭未改',
		icon: Remove,
		visible: () => state.tabList.some(item => !item.isEdited),
		onClick: t => closeUneditedTabs(t.index)
	},
	{ key: 'closeAll', label: '关闭全部', icon: 'icon-close-all', visible: () => state.tabList.length > 1, onClick: () => closeAllTabs() }
])

// 标签页元素
const tabNavEl = computed(() => tabsRef.value?.tabNavRef?.tabListRef)

// tab右键菜单
const onTabContextMenu = (e: MouseEvent) => {
	const item = (e.target as HTMLElement).closest('.el-tabs__item') as HTMLElement
	if (!item) {
		return
	}

	e.preventDefault()

	const tempId = Number.parseInt(item.id.replace(/^tab-/, ''))
	const index = state.tabList.findIndex(t => t.id === tempId)
	if (index === -1) {
		return
	}

	tabMenuRef.value?.open(e, { item: getElementFromTabList(tempId)!, index })
}

useEventListener(tabNavEl, 'contextmenu', onTabContextMenu)

// 测试模板内容
const testTemplateContent = () => {
	nextTick(() => {
		templateTestRef.value.init(props.templateGroupId, props.templateGroupType, activeTabItem.value.id, activeTabItem.value.templateContent)
	})
}

// 供容器转发给变量面板：把文本写进编辑器光标处，编辑器未就绪返回 false
const insertAtCursor = (text: string, caret: number): boolean => {
	return codeMirrorRef.value?.insertAtCursor(text, caret) ?? false
}

defineExpose({
	insertAtCursor
})
</script>

<style scoped>
.tab-label {
	position: relative;
	display: inline-block;
}

/* 两种容器：tab 和 tree node 都可以挂红点 */
:deep(.el-badge__content.is-fixed.is-dot) {
	right: 0;
}
:deep(.el-badge__content.is-dot) {
	height: 6px;
	width: 6px;
	/* EP 默认带 1px 白边框，border-box 下红芯只剩 4px，深色浮层上还会露白圈，去掉保证实心 6px */
	border: none;
}
/* 路径与按钮各占一侧，不再用 :span 切宽度 */
.head-row {
	margin-bottom: 10px;
	align-items: center;
}

/* 路径列可压缩（text-tooltip 自带省略号），按钮列 flex: none 不参与压缩：
   展开变量面板后编辑区变窄，按钮行实测差 47px 就会换行，把 el-header 从 95px 顶到 119px */
.path-col {
	padding-left: 10px;
	flex: 1 1 0;
	min-width: 0;
}

.action-col {
	flex: none;
	text-align: right;
	white-space: nowrap;
}

/* tab 栏高度随内容自适应：原先写死 --el-tabs-header-height: 35px，而标签内容实测只有 21.2px，上下各空 7px */
:deep(.el-tabs--card > .el-tabs__header) {
	height: auto;
	/* EP 默认 15px，与 tab 栏高度无关，一并收窄，让编辑器更早开始 */
	margin-bottom: 8px;
}

/* 只写上下两侧：EP 的 is-closable:hover 靠改 padding-left/right 给关闭按钮腾位置，写成 shorthand 会因同权重+后置而把它盖掉 */
:deep(.el-tabs--card > .el-tabs__header .el-tabs__item) {
	/* 上侧比下侧多 1px：脏文件红点用 translateY(-50%) 挂在标签上沿之外，而 nav-wrap 是 overflow: hidden，全 0 会裁掉红点顶部 0.8px */
	padding-top: 3px;
	padding-bottom: 2px;
}

/* tab 多到出现滚动箭头时：EP 写死 line-height: 44px，栏高降到 26.8 后箭头中心比标题低 8.9px 且被 nav-wrap 裁切，改居中对齐 */
:deep(.el-tabs--card > .el-tabs__header .el-tabs__nav-prev),
:deep(.el-tabs--card > .el-tabs__header .el-tabs__nav-next) {
	top: 50%;
	line-height: 1;
	transform: translateY(-50%);
}

/* 空态说明：主句与条目同处一个居中列，条目限宽避免超宽行难读 */
.editor-empty {
	flex: 1;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
}

.guide-divider {
	width: 280px;
	margin: 14px 0;
}

.guide-block {
	display: flex;
	flex-direction: column;
	gap: 6px;
	max-width: 580px;
}

.guide-list {
	margin: 0;
	padding-left: 18px;
	font-size: 13px;
	line-height: 1.9;
	color: var(--el-text-color-secondary);
}

/* tooltip 内容 teleport 到 body，但 slot 在本组件作用域编译，仍带 scoped 属性可直接命中；
   EP tooltip 默认深底，压透明度而不是换灰字色 */
.save-tooltip {
	display: flex;
	flex-direction: column;
	gap: 2px;
}
.save-tooltip-key {
	font-size: 11px;
	opacity: 0.7;
}
</style>
