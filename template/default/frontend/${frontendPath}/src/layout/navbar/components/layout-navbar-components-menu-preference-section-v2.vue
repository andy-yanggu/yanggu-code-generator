<template>
	<div class="preference-section-v2">
		<!-- 顶部说明：能力差异前置 -->
		<el-text size="small" type="info">基于服务端默认值进行个性化覆盖</el-text>
		<el-text size="small" type="info" class="hint-line">双击行可重命名 · 单击目录行展开/折叠 · 单击菜单行配置缓存与显示</el-text>

		<!-- 搜索 -->
		<el-input v-model="keyword" placeholder="请输入菜单名称或目录名" clearable :prefix-icon="Search" size="small" class="search-input"></el-input>
		<div v-if="keyword && matchCount > 0" class="search-count">搜索中：命中 {{ matchCount }} 条 · 已自动展开目录</div>

		<!-- 树 -->
		<el-scrollbar max-height="500px">
			<div v-if="filteredTree.length > 0" class="pref-tree">
				<template v-for="node in filteredTree" :key="node.path">
					<menu-preference-dir-node-v2
						v-if="node.children.length > 0"
						:node="node"
						:depth="0"
						:keyword="keyword"
						:expanded-dirs="expandedDirs"></menu-preference-dir-node-v2>
					<menu-preference-menu-node-v2 v-else :node="node" :depth="0" :keyword="keyword"></menu-preference-menu-node-v2>
				</template>
			</div>
			<div v-else class="no-results">
				<el-text type="info" size="small">{{ keyword ? '无匹配菜单' : '暂无可配置的菜单' }}</el-text>
			</div>
		</el-scrollbar>

		<!-- 底部统计 + 全局重置 -->
		<div class="footer-area">
			<div class="summary">
				<template v-if="stats.total > 0">
					已配置 {{ stats.total }} 项偏好 · 涉及 {{ stats.menuCount }} 个菜单<template v-if="stats.dirCount > 0"> · {{ stats.dirCount }} 个目录</template><template v-if="stats.orphanCount > 0">
						<span class="orphan-tip"> · {{ stats.orphanCount }} 条历史偏好</span>
					</template>
				</template>
				<template v-else>尚未修改任何偏好</template>
			</div>
			<el-button :icon="RefreshLeft" size="small" :disabled="stats.total === 0" @click="handleReset">重置菜单设置</el-button>
		</div>
	</div>
</template>

<script setup lang="ts">
import { RefreshLeft, Search } from '@element-plus/icons-vue'
import { storeToRefs } from 'pinia'
import { useMenuPreferenceStore, useUserStore } from '@/store'
import MenuPreferenceDirNodeV2 from './menu-preference-dir-node-v2.vue'
import MenuPreferenceMenuNodeV2 from './menu-preference-menu-node-v2.vue'
import { buildPreferenceTree, collectDirPaths, collectPathIndex, countNodes, filterTree, isPrefNonEmpty } from './menu-preference-v2-utils'

defineOptions({
	name: 'MenuPreferenceSectionV2'
})

const userStore = useUserStore()
const menuPreferenceStore = useMenuPreferenceStore()
const { preferenceMap } = storeToRefs(menuPreferenceStore)

const keyword = ref('')
// Set 承载目录展开状态；作为 props 引用传给子节点，子节点内部 add/delete 属于合规的 shallowOnly 允许范围
const expandedDirs = ref<Set<string>>(new Set())

const fullTree = computed(() => buildPreferenceTree(userStore.menuList))
const filteredTree = computed(() => filterTree(fullTree.value, keyword.value))

const matchCount = computed(() => {
	if (!keyword.value.trim()) {
		return 0
	}
	return countNodes(filteredTree.value)
})

// 搜索时自动展开全部命中路径下的目录；清空关键词时重置为全收起
watch(keyword, () => {
	if (keyword.value.trim()) {
		expandedDirs.value = new Set(collectDirPaths(filteredTree.value))
	} else {
		expandedDirs.value = new Set()
	}
})

// 底部统计：字段总数 / 已配置菜单数 / 已配置目录数 / 历史偏好数（preferenceMap 里存在但当前树中已无对应 path）
const stats = computed(() => {
	const { allPaths, dirPaths } = collectPathIndex(fullTree.value)
	let total = 0
	let menuCount = 0
	let dirCount = 0
	let orphanCount = 0
	for (const [path, pref] of Object.entries(preferenceMap.value)) {
		if (!isPrefNonEmpty(pref)) {
			continue
		}
		const fieldCount = Object.values(pref).filter(v => v !== undefined).length
		total += fieldCount
		if (!allPaths.has(path)) {
			orphanCount += 1
			continue
		}
		if (dirPaths.has(path)) {
			dirCount += 1
		} else {
			menuCount += 1
		}
	}
	return { total, menuCount, dirCount, orphanCount }
})

const handleReset = async () => {
	try {
		await ElMessageBox.confirm('确认将所有菜单/目录偏好恢复为服务端默认？此操作不可撤销', '重置菜单偏好', {
			type: 'warning',
			confirmButtonText: '确定',
			cancelButtonText: '取消'
		})
		menuPreferenceStore.resetAll()
		ElMessage.success('菜单偏好已恢复默认')
	} catch {
		// 用户取消：静默
	}
}
</script>

<style scoped>
.preference-section-v2 {
	padding: 0 4px;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.hint-line {
	display: block;
	margin-top: 2px;
	margin-bottom: 4px;
	font-weight: 500;
}

.search-input {
	margin: 6px 0 4px;
}

.search-count {
	font-size: 11px;
	color: var(--el-text-color-secondary);
	padding: 0 4px;
	margin-bottom: 4px;
}

.pref-tree {
	display: flex;
	flex-direction: column;
	gap: 4px;
	padding: 4px 0;
}

.no-results {
	padding: 20px 0;
	text-align: center;
}

.footer-area {
	display: flex;
	flex-direction: column;
	gap: 6px;
	align-items: center;
	margin-top: 12px;
	padding-top: 12px;
	border-top: 1px solid var(--el-border-color-extra-light);
}

.summary {
	font-size: 12px;
	color: var(--el-text-color-regular);
	text-align: center;
}

.orphan-tip {
	color: var(--el-text-color-secondary);
}
</style>
