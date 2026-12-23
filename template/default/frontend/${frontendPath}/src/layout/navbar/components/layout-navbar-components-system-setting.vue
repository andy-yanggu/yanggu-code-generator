<template>
	<icon-button :el-icon="Setting" tooltip="系统设置" size="18px" @click="visible = true"></icon-button>
	<el-drawer
		v-model="visible"
		title="系统设置"
		size="30%"
		body-class="system-setting-drawer-body"
		footer-class="system-setting-drawer-footer"
		destroy-on-close
	>
		<el-scrollbar>
			<el-collapse ref="collapseRef" v-model="activeCollapseItems" class="system-setting-collapse">
				<el-collapse-item title="菜单设置" name="menu">
					<setting-item v-model="systemSettingStore.menu.isOpenLogo" label="展示logo"></setting-item>
					<el-row class="setting-row">
						<el-text class="setting-label">折叠宽度</el-text>
						<div class="setting-control">
							<el-text class="setting-range">{{ MENU_FOLD_WIDTH.min }}px</el-text>
							<el-slider
								v-model="systemSettingStore.menu.menuFoldWidth"
								:min="MENU_FOLD_WIDTH.min"
								:max="MENU_FOLD_WIDTH.max"
								:format-tooltip="(val: number) => val + 'px'"
								class="setting-slider"
							></el-slider>
							<el-text class="setting-range">{{ MENU_FOLD_WIDTH.max }}px</el-text>
							<el-text class="setting-value">{{ systemSettingStore.menu.menuFoldWidth }}px</el-text>
						</div>
					</el-row>
					<el-row class="setting-row">
						<el-text class="setting-label">展开宽度</el-text>
						<div class="setting-control">
							<el-text class="setting-range">{{ MENU_EXPAND_WIDTH.min }}px</el-text>
							<el-slider
								v-model="systemSettingStore.menu.menuExpandWidth"
								:min="MENU_EXPAND_WIDTH.min"
								:max="MENU_EXPAND_WIDTH.max"
								:format-tooltip="(val: number) => val + 'px'"
								class="setting-slider"
							></el-slider>
							<el-text class="setting-range">{{ MENU_EXPAND_WIDTH.max }}px</el-text>
							<el-text class="setting-value">{{ systemSettingStore.menu.menuExpandWidth }}px</el-text>
						</div>
					</el-row>
					<setting-item
						v-model="systemSettingStore.menu.isOpenMenuCollapseAnimation"
						label="展开收起动画"
						tooltip="开启后菜单展开和收起时会有平滑过渡动画效果"
					></setting-item>
					<setting-item
						v-model="systemSettingStore.menu.isOpenMenuUniqueOpened"
						label="手风琴模式"
						tooltip="开启后同一时间只允许一个子菜单展开，打开新子菜单时其他子菜单自动收起"
					></setting-item>
					<setting-item
						v-model="systemSettingStore.menu.isOpenMenuBadge"
						label="菜单徽章"
						tooltip="开启后目录/菜单可展示红点、数字、文本徽章，并定时轮询刷新徽章值；关闭后不轮询、不展示"
					></setting-item>
					<el-row class="setting-row">
						<el-text style="margin-right: 5px">默认菜单</el-text>
						<div style="display: flex; align-items: center">
							<el-tree-select
								v-model="systemSettingStore.menu.menuDefault"
								:data="userStore.menuList"
								:props="{ label: (data: MenuInfo) => menuPreferenceStore.getEffective(data.path, data.meta).title, value: 'path' }"
								node-key="path"
								filterable
								default-expand-all
								placeholder="请选择默认菜单"
								style="width: 180px"
							>
								<template #default="{ data }">
									<icon-text-tooltip :icon="data.meta.icon" :title="menuPreferenceStore.getEffective(data.path, data.meta).title"></icon-text-tooltip>
								</template>
							</el-tree-select>
						</div>
					</el-row>
				</el-collapse-item>
				<el-collapse-item title="工具栏设置" name="toolbar">
					<setting-item v-model="systemSettingStore.toolbar.isOpenMenuCollapseButton" label="菜单展开/折叠按钮"></setting-item>
					<setting-item v-model="systemSettingStore.toolbar.isOpenBreadcrumb" label="面包屑"></setting-item>
					<setting-item v-model="systemSettingStore.toolbar.isOpenBreadcrumbIcon" label="面包屑图标"></setting-item>
					<setting-item v-model="systemSettingStore.toolbar.isOpenMenuSearch" label="菜单搜索"></setting-item>
					<setting-item v-model="systemSettingStore.toolbar.isOpenRefreshPage" label="刷新页面"></setting-item>
					<setting-item v-model="systemSettingStore.toolbar.isOpenLayoutSetting" label="布局大小"></setting-item>
					<setting-item v-model="systemSettingStore.toolbar.isOpenFullscreen" label="开启/退出全屏"></setting-item>
					<setting-item v-model="systemSettingStore.toolbar.isOpenThemeSwitch" label="日间/夜间主题切换"></setting-item>
				</el-collapse-item>
				<el-collapse-item title="标签页设置" name="tag">
					<setting-item v-model="systemSettingStore.tag.isOpenTag" label="启用"></setting-item>
					<setting-item v-model="systemSettingStore.tag.isOpenTagIcon" label="图标"></setting-item>
					<setting-item
						v-model="systemSettingStore.tag.isOpenTagCache"
						label="持久化"
						tooltip="开启后即使刷新页面或重启浏览器已打开的标签页仍将保留"
					></setting-item>
					<setting-item
						v-model="systemSettingStore.tag.isOpenTagDragActivated"
						label="拖拽后激活标签"
						tooltip="开启后拖拽标签页位置时会自动激活被拖拽的标签页"
					></setting-item>
				</el-collapse-item>
				<el-collapse-item title="其他设置" name="other">
					<setting-item
						v-model="systemSettingStore.other.isOpenPageCache"
						label="页面缓存"
						tooltip="开启后切换菜单时页面数据保留，避免重复加载"
					></setting-item>
					<setting-item
						v-model="systemSettingStore.other.isOpenDynamicTitle"
						label="动态标题"
						tooltip="开启后页面标题会根据当前菜单动态显示"
					></setting-item>
					<setting-item
						v-model="systemSettingStore.other.isOpenProgress"
						label="载入进度条"
						tooltip="开启后切换菜单或者刷新页面时会看到页面顶部有进度条"
					></setting-item>
				</el-collapse-item>
				<el-collapse-item title="菜单偏好设置" name="menuPreference">
					<menu-preference-section-v2></menu-preference-section-v2>
				</el-collapse-item>
			</el-collapse>
		</el-scrollbar>
		<template #footer>
			<el-button :icon="CopyDocument" type="primary" size="small" @click="copySystemSetting()">复制设置</el-button>
			<el-button :icon="Refresh" size="small" style="margin-right: 5px" @click="handlerResetSystemSetting()">重置设置</el-button>
		</template>
	</el-drawer>
</template>

<script setup lang="ts">
import { CopyDocument, Refresh, Setting } from '@element-plus/icons-vue'
import { copyToClipboard, setDefaultTitle, setTitle } from '@/utils/tool'
import { useCacheStore, useMenuPreferenceStore, useSystemSettingStore, useTagStore, useUserStore } from '@/store'
import { MENU_EXPAND_WIDTH, MENU_FOLD_WIDTH } from '@/config'
import { MenuInfo, NavbarTag } from '@/types'
import { cacheChangeBus, hideTabChangeBus, titleChangeBus } from '@/utils/event-bus'
import SettingItem from '@/layout/navbar/components/system-setting-item.vue'
import MenuPreferenceSectionV2 from '@/layout/navbar/components/menu-preference-section-v2.vue'
import IconTextTooltip from '@/components/icon-text-tooltip/index.vue'
import IconButton from '@/components/icon-button/index.vue'

defineOptions({
	name: 'SystemSetting'
})

const tagStore = useTagStore()
const cacheStore = useCacheStore()
const userStore = useUserStore()
const systemSettingStore = useSystemSettingStore()
const menuPreferenceStore = useMenuPreferenceStore()
const collapseRef = ref()
const router = useRouter()

const visible = ref(false)
const ALL_COLLAPSE_NAMES = () => ['menu', 'toolbar', 'tag', 'other', 'menuPreference']
const activeCollapseItems = ref(ALL_COLLAPSE_NAMES())
const route = useRoute()

watch(visible, newValue => {
	if (newValue) {
		nextTick(() => {
			collapseRef.value?.setActiveNames(ALL_COLLAPSE_NAMES())
		})
	}
})

// 递归查找菜单标题
const findMenuTitle = (menuList: MenuInfo[], targetPath: string): string | null => {
	for (const item of menuList) {
		const fullPath = item.path?.startsWith('/') ? item.path : ''
		if (fullPath === targetPath || item.path === targetPath) {
			return item.meta.title
		}
		if (item.children?.length) {
			const found = findMenuTitle(item.children, targetPath)
			if (found) return found
		}
	}
	return null
}

// 监听 hideTab 偏好变更
const stopHideTabListener = hideTabChangeBus.on(event => {
	// console.log('hideTabChangeBus', event)
	if (event.after === true) {
		// hideTab → true：删除对应标签
		const tag = tagStore.tagList.find(t => t.fullPath === event.path)
		if (tag) tagStore.removeTag(tag)
	} else if (!event.after && systemSettingStore.tag.isOpenTag) {
		// hideTab → false 或 undefined（偏好已清除，回退到服务端默认）：重新添加标签
		const resolved = router.resolve(event.path)
		if (resolved) {
			const { title } = menuPreferenceStore.getEffective(event.path, resolved.meta)
			tagStore.addTag({
				fullPath: event.path,
				name: resolved.name as string,
				title,
				icon: (resolved.meta.icon as string) || ''
			})
		}
	}
	tagStore.forcePersist()
})

// 监听 title 偏好变更
const stopTitleListener = titleChangeBus.on(event => {
	// console.log('titleChangeBus', event)
	const tag = tagStore.tagList.find(t => t.fullPath === event.path)
	if (tag) {
		tag.title = event.after || findMenuTitle(userStore.menuList, event.path) || tag.title
		tagStore.forcePersist()
	}
})

// 监听 cache 偏好变更 → 立即同步缓存
const stopCacheListener = cacheChangeBus.on(event => {
	// console.log('cacheChangeBus', event)
	// event.after 是偏好值（可能为 undefined，表示回退到服务端默认）
	// 必须计算 effective value（偏好 + 服务端默认）来判断实际缓存状态
	const resolved = router.resolve(event.path)
	const { cache: effectiveCache } = menuPreferenceStore.getEffective(event.path, resolved.meta)
	const routeName = resolved.name as string

	if (effectiveCache && systemSettingStore.other.isOpenPageCache) {
		// 有效缓存开启：添加到对应缓存
		const type = (resolved.meta.type as number) || 0
		if (type === 3) {
			// iframe 缓存：需要 externalUrl 和 routeName
			const externalUrl = resolved.meta.externalUrl as string
			if (externalUrl && routeName) {
				cacheStore.addIframeCache({ name: routeName, src: externalUrl, fullPath: event.path })
			}
		} else if (type === 1 && routeName) {
			// 普通菜单缓存
			cacheStore.addCacheComponent(routeName)
		}
	} else {
		// 有效缓存关闭：立即从缓存中删除
		// iframe 缓存按 name 匹配，组件缓存也按 name 匹配
		if (routeName) {
			cacheStore.removeIframeCacheList([routeName])
			cacheStore.removeCacheComponent(routeName)
		}
	}
})

onUnmounted(() => {
	stopHideTabListener()
	stopTitleListener()
	stopCacheListener()
})

// 标签是否开启
watch(
	() => systemSettingStore.tag.isOpenTag,
	newValue => {
		// 为false的情况
		if (!newValue) {
			tagStore.removeAllTags()
		} else {
			const tag: NavbarTag = {
				fullPath: route.fullPath,
				name: route.name as string,
				title: route.meta.title as string,
				icon: route.meta.icon as string
			}
			tagStore.addTag(tag)
		}
	}
)

// 标签页缓存
watch(
	() => systemSettingStore.tag.isOpenTagCache,
	() => {
		// 开关切换时，强制触发一次 tagStore 持久化
		// serializer 会根据最新的 isOpenTagCache 决定写入内容
		tagStore.forcePersist()
	}
)

// 页面缓存
watch(
	() => systemSettingStore.other.isOpenPageCache,
	newValue => {
		// 为false的情况
		if (!newValue) {
			cacheStore.removeAllCache()
			cacheStore.removeAllIframeCache()
		}
	}
)

// 动态标题
watch(
	() => systemSettingStore.other.isOpenDynamicTitle,
	newValue => {
		// 为false的情况
		if (!newValue) {
			setDefaultTitle()
		} else {
			setTitle(route.meta.title as string)
		}
	}
)

// 复制系统设置到剪切板
const copySystemSetting = () => {
	const stateData = {
		menu: systemSettingStore.menu,
		toolbar: systemSettingStore.toolbar,
		tag: systemSettingStore.tag,
		other: systemSettingStore.other,
		menuPreference: menuPreferenceStore.preferenceMap
	}
	copyToClipboard(JSON.stringify(stateData, null, 2)).then(() => {
		ElMessage.success('系统设置已复制到剪贴板')
	})
}

// 重置系统设置
const handlerResetSystemSetting = () => {
	systemSettingStore.resetSetting()
	menuPreferenceStore.resetAll()
	ElMessage.success('系统设置重置成功')
}
</script>

<style lang="scss">
.system-setting-drawer-body {
	padding: 10px 5px 10px 10px;
}
.system-setting-drawer-footer {
	border-top: 1px solid var(--el-border-color);
	padding: 10px 10px 10px 15px;
}
</style>
<style scoped lang="scss">
:deep(.system-setting-collapse) {
	border: none;
	--el-collapse-header-bg-color: transparent;
	--el-collapse-content-bg-color: transparent;
	> .el-collapse-item {
		margin-bottom: 4px;
		> .el-collapse-item__header {
			// 此 header 由 EP 给定为 width:100%，下面 3px 左边框与内衬能算在 100% 之内、不撑出横向
			// 滚动条，靠的是全局 * { box-sizing: border-box }，故无需在此重复声明 box-sizing
			height: 34px;
			padding: 0 20px 0 14px;
			border-bottom: 1px solid var(--el-border-color-lighter);
			border-left: 3px solid var(--el-color-primary);
			background-color: var(--el-fill-color-light);
			font-size: 14px;
		}
		// 内容区留白：用子代链限定只命中顶层分组，避免穿透到 menu-preference-section-v2 内嵌的 dir-collapse
		> .el-collapse-item__wrap > .el-collapse-item__content {
			padding: 20px;
		}
	}
	> .el-collapse-item:last-child {
		margin-bottom: 0;
	}
}

.setting-icon {
	cursor: pointer;
}

.setting-row {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 10px;
}

.setting-label {
	margin-right: 5px;
}

.setting-control {
	display: flex;
	align-items: center;
}

.setting-slider {
	min-width: 100px;
	flex: 1;
	margin: 0 6px;
	padding-left: 5px;
	padding-right: 5px;
	--el-slider-button-size: 15px;
}

.setting-range {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.setting-value {
	min-width: 40px;
	text-align: right;
	margin-left: 6px;
}

.setting-tree-select {
	width: 180px;
}
</style>
