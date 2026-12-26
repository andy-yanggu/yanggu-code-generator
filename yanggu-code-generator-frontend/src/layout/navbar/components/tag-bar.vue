<template>
	<el-tabs ref="tagWrapperRef" v-model="tagStore.activeTabPath" type="card" @tab-click="handleTabClick" @tab-remove="handleTabRemove">
		<!-- 标签 -->
		<el-tab-pane v-for="tag in tagStore.tagList" :key="tag.fullPath" :name="tag.fullPath" :closable="!tag.pinned && (tag.fullPath != defaultMenu || tagStore.tagLength > 1)">
			<template #label>
				<icon-text-tooltip :enable-icon="systemSettingStore.tag.isOpenTagIcon" :icon="tag.icon" :title="tag.title"></icon-text-tooltip>
				<!-- 固定标签显示 pin icon -->
				<svg-icon v-if="tag.pinned" icon="icon-pin" class="pin-icon" @click.stop="togglePin(tag)"></svg-icon>
			</template>
		</el-tab-pane>
	</el-tabs>

	<!-- 右键菜单：定位/显隐/关闭生命周期交给通用 ContextMenu，本组件只声明 items -->
	<context-menu ref="tagMenuRef" :items="tagMenuItems"></context-menu>
</template>

<script setup lang="ts">
import { Back, CloseBold, Refresh, Right } from '@element-plus/icons-vue'
import Sortable from 'sortablejs'
import { usePageRefresher } from '@/hooks'
import { useAppStore, useCacheStore, useSystemSettingStore, useTagStore } from '@/store'
import { NavbarTag } from '@/types'
import ContextMenu from '@/components/context-menu/index.vue'
import type { ContextMenuItem } from '@/components/context-menu/types'
import IconTextTooltip from '@/components/icon-text-tooltip/index.vue'
import { TabPaneName, TabsPaneContext } from 'element-plus'
import { isEmpty, isNotBlank } from '@/utils/tool'
import SvgIcon from '@/components/svg-icon/index.vue'

defineOptions({
	name: 'TagBar'
})

const route = useRoute()
const router = useRouter()
const tagMenuRef = ref<InstanceType<typeof ContextMenu> | null>(null)
const appStore = useAppStore()
const tagStore = useTagStore()
const cacheStore = useCacheStore()
const systemSettingStore = useSystemSettingStore()
const tagWrapperRef = ref()

watch(
	() => route.fullPath,
	() => (tagStore.activeTabPath = route.fullPath),
	{ immediate: true }
)

// 默认菜单
const defaultMenu = computed(() => systemSettingStore.menu.menuDefault)

// 标签页元素
const tabNavEl = computed(() => tagWrapperRef.value?.tabNavRef?.tabListRef)

const draggedTagPath = ref('')
const sortableInstance = ref<Sortable | null>(null)

const tabActive = useDebounceFn(() => {
	// console.log('判断函数被执行了', draggedTagPath.value)
	if (isNotBlank(draggedTagPath.value)) {
		router.push(draggedTagPath.value)
		draggedTagPath.value = ''
	}
}, 500)

// 初始化标签页拖拽
const initSortable = () => {
	const el = tabNavEl.value
	if (!el) {
		return
	}

	// 先销毁旧实例，避免重复绑定
	if (sortableInstance.value) {
		sortableInstance.value.destroy()
		sortableInstance.value = null
	}

	sortableInstance.value = new Sortable(el, {
		animation: 200,
		handle: '.el-tabs__item',

		onStart: evt => {
			const items = Array.from(evt.from.querySelectorAll('.el-tabs__item'))

			const draggedIndex = items.indexOf(evt.item)
			if (draggedIndex === -1) {
				return
			}

			const fullPath = evt.item.id.replace(/^tab-/, '')

			// 激活被拖拽的标签页
			if (systemSettingStore.tag.isOpenTagDragActivated && tagStore.activeTabPath !== fullPath) {
				// console.log('item:', evt.item.id, 'fullPath', fullPath)
				draggedTagPath.value = fullPath
			}
		},

		// 固定标签之间拖拽，非固定标签页之前拖拽，不能互相拖拽
		onMove: evt => {
			const items = Array.from(evt.from.querySelectorAll('.el-tabs__item'))

			const draggedIndex = items.indexOf(evt.dragged)
			const targetIndex = items.indexOf(evt.related)
			const tags = tagStore.tagList
			const draggedTag = tags[draggedIndex]

			const pinnedCount = tags.filter(t => t.pinned).length

			// 固定 → 禁止拖出固定区
			if (draggedTag.pinned && targetIndex >= pinnedCount) {
				return false
			}

			// 普通 → 禁止拖入固定区
			if (!draggedTag.pinned && targetIndex < pinnedCount) {
				return false
			}

			tabActive()

			return true
		},

		onEnd: evt => {
			const oldIndex = evt.oldIndex!
			const newIndex = evt.newIndex!

			if (oldIndex === newIndex) {
				return
			}

			const tags = [...tagStore.tagList]
			const movedTag = tags.splice(oldIndex, 1)[0]
			tags.splice(newIndex, 0, movedTag)

			tagStore.addAllTags(tagStore.sortTags(tags))
		}
	})
}

// 监听 tabNavEl 变化，在 DOM 就绪后初始化拖拽
watch(
	tabNavEl,
	el => {
		if (el) {
			nextTick(() => initSortable())
		}
	},
	{ immediate: true }
)

onUnmounted(() => {
	sortableInstance.value?.destroy()
	sortableInstance.value = null
})

// tab右键菜单
const onTabContextMenu = (e: MouseEvent) => {
	const item = (e.target as HTMLElement).closest('.el-tabs__item') as HTMLElement
	if (!item) {
		return
	}

	e.preventDefault()

	const fullPath = item.id.replace(/^tab-/, '')
	const index = tagStore.tagList.findIndex(t => t.fullPath === fullPath)
	if (index === -1) {
		return
	}

	tagMenuRef.value?.open(e, { tag: tagStore.tagList[index], index })
}

useEventListener(tabNavEl, 'contextmenu', onTabContextMenu)

// 右键菜单 target：同时携带 tag（动作输入）与全量列表 index（closeLeft/closeRight 用）
type TagMenuTarget = { tag: NavbarTag; index: number }

const tagMenuItems = computed<ContextMenuItem[]>(() => {
	const unpinned = tagStore.tagList.filter(t => !t.pinned)
	const unpinnedLength = unpinned.length
	const unpinnedIndexOf = (t: TagMenuTarget) => unpinned.findIndex(x => x.fullPath === t.tag.fullPath)
	return [
		{ key: 'refresh', label: '刷新页面', icon: Refresh, onClick: t => refreshCurrentTag(t.tag) },
		{ key: 'openWindow', label: '打开窗口', icon: 'icon-new-window', onClick: t => openNewWindow(t.tag) },
		{ key: 'fullscreen', label: '页面全屏', icon: 'icon-fullscreen', onClick: () => fullScreen() },
		{
			key: 'togglePin',
			label: t => (t.tag.pinned ? '取消固定' : '固定页面'),
			icon: (t: TagMenuTarget) => (t.tag.pinned ? 'icon-cancel-pin' : 'icon-pin'),
			onClick: t => togglePin(t.tag)
		},
		{
			key: 'closeCurrent',
			label: '关闭当前',
			icon: CloseBold,
			dividerBefore: true,
			visible: t => !t.tag.pinned && (t.tag.fullPath !== defaultMenu.value || unpinnedLength > 1),
			onClick: t => closeCurrentTag(t.tag)
		},
		{
			key: 'closeLeft',
			label: '关闭左侧',
			icon: Back,
			visible: t => !t.tag.pinned && unpinnedIndexOf(t) > 0,
			onClick: t => closeLeftTag(t)
		},
		{
			key: 'closeRight',
			label: '关闭右侧',
			icon: Right,
			visible: t => !t.tag.pinned && unpinnedIndexOf(t) < unpinnedLength - 1,
			onClick: t => closeRightTag(t)
		},
		{
			key: 'closeOther',
			label: '关闭其他',
			icon: 'icon-close-others',
			visible: t => !t.tag.pinned && unpinnedLength > 1,
			onClick: t => closeOtherTags(t.tag)
		},
		{
			key: 'closeAll',
			label: '关闭全部',
			icon: 'icon-close-all',
			visible: t => !t.tag.pinned && unpinnedLength > 1,
			onClick: () => closeAllTags()
		}
	]
})

// 处理点击标签
const handleTabClick = (tab: TabsPaneContext, _: Event) => {
	const fullPath = tab.paneName as string
	if (fullPath != route.fullPath) {
		router.push(fullPath)
	}
}

// 统一关闭入口
const canCloseTag = (tag: NavbarTag) => {
	// 首页保护
	if (tagStore.tagLength === 1 && tag.fullPath === defaultMenu.value) {
		return false
	}

	// 固定标签不能被关闭（必须先取消固定）
	return !tag.pinned
}

// 计算删除后的跳转目标
const resolveNextRouteAfterClose = (index: number, removedTag: NavbarTag) => {
	// 如果删的不是当前激活页，不需要跳转
	if (removedTag.fullPath !== route.fullPath) {
		return null
	}

	const tags = tagStore.tagList
	const lastIndex = tags.length - 1

	// 优先右侧
	if (index < lastIndex) {
		return tags[index + 1]?.fullPath
	}

	// 其次左侧
	if (index > 0) {
		return tags[index - 1]?.fullPath
	}

	// 兜底：首页
	return defaultMenu.value
}

// 统一删除函数
const closeTags = (tagsToClose: NavbarTag[]) => {
	if (isEmpty(tagsToClose)) {
		return
	}

	// 过滤掉不能关闭的标签
	const closableTags = tagsToClose.filter(canCloseTag)
	if (isEmpty(closableTags)) {
		return
	}

	const nameList = closableTags.map(tag => tag.name)

	// 删除缓存
	cacheStore.removeCacheComponentList(nameList)
	cacheStore.removeIframeCacheList(nameList)

	// 删除标签
	tagStore.removeTags(closableTags)
}

// 关闭单个标签
const closeSingleTag = (tag: NavbarTag) => {
	if (!canCloseTag(tag)) {
		return
	}

	const index = tagStore.tagList.findIndex(t => t.fullPath === tag.fullPath)
	if (index === -1) {
		return
	}

	const nextRoute = resolveNextRouteAfterClose(index, tag)

	closeTags([tag])

	if (nextRoute) {
		router.push(nextRoute)
	}
}

// 处理标签删除
// (name: TabPaneName) => name is string | number;
const handleTabRemove = (fullPath: TabPaneName) => {
	const tag = tagStore.tagList.find(t => t.fullPath === fullPath)
	if (tag) {
		closeSingleTag(tag)
	}
}

// 刷新当前标签页（菜单关闭由 ContextMenu 在点击时统一处理）
const refreshCurrentTag = async (tag: NavbarTag) => {
	if (route.fullPath !== tag.fullPath) {
		try {
			await router.push(tag.fullPath)
		} catch {
			// 导航被取消或失败，不执行刷新
			return
		}
	}
	refreshPage()
}

// 关闭当前标签
const closeCurrentTag = (tag: NavbarTag) => {
	closeSingleTag(tag)
}

// 关闭其他标签
const closeOtherTags = (tag: NavbarTag) => {
	const deleteTags = tagStore.tagList.filter(t => t.fullPath !== tag.fullPath)
	closeTags(deleteTags)
	router.push(tag.fullPath)
}

// 关闭所有标签
const closeAllTags = () => {
	const deleteTags = tagStore.tagList.filter(t => t.fullPath !== defaultMenu.value)

	closeTags(deleteTags)

	if (route.fullPath !== defaultMenu.value) {
		router.push(defaultMenu.value)
	}
}

// 关闭左侧标签
const closeLeftTag = (t: TagMenuTarget) => {
	const deleteTags = tagStore.tagList.filter((_, index) => index < t.index)

	closeTags(deleteTags)

	// 如果当前激活页被关了，切换到右测标签
	if (!tagStore.tagList.some(tag => tag.fullPath === route.fullPath)) {
		router.push(t.tag.fullPath)
	}
}

// 关闭右侧标签
const closeRightTag = (t: TagMenuTarget) => {
	const deleteTags = tagStore.tagList.filter((_, index) => index > t.index)

	closeTags(deleteTags)

	if (!tagStore.tagList.some(tag => tag.fullPath === route.fullPath)) {
		router.push(t.tag.fullPath)
	}
}

// 打开新窗口
const openNewWindow = (tag: NavbarTag) => {
	const resolve = router.resolve(tag.fullPath)
	// 构造完整 URL
	const fullUrl = window.location.origin + resolve.href
	window.open(fullUrl, '_blank')
}

// 窗口最大化
const fullScreen = () => {
	appStore.toolFullscreen()
	ElMessage.info('右上角点击退出全屏')
}

// 切换固定
const togglePin = (tag: NavbarTag) => {
	tagStore.togglePinTag(tag)
}

const { refreshPage } = usePageRefresher()
</script>

<style scoped>
:deep(.el-tabs__header) {
	margin-bottom: 0;
}
/* Pin 图标基础样式 */
.pin-icon {
	border-radius: 50%; /* 圆形背景 */
	text-align: center;
	transition: all 0.3s ease; /* 背景和颜色过渡 */
	margin-left: 5px;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	color: inherit;
}
:deep(.el-tabs__item:hover .icon-text-tooltip .svg-icon) {
	color: var(--el-color-primary) !important;
	transform: scale(var(--icon-hover-transform-scale)) translateY(var(--icon-hover-transform-translate-y));
}

/* Hover 高亮样式 */
.pin-icon:hover {
	color: var(--el-bg-color, #ffffff);
	background-color: var(--el-text-color-secondary, rgba(168, 171, 178, 0.96));
}
</style>
