// 菜单偏好面板 v2 的纯函数集合：树构建 / 过滤 / 关键词高亮 / 修改判定
// 与项目 v2 tree-utils 惯例一致：零依赖响应式、不弹窗、可单测。
import { ROUTE_META_DEFAULTS } from '@/config/router'
import type { MenuInfo, MenuPreferenceItem } from '@/types'

// 偏好树节点：与 v1 section 内联定义等价，抽出到共享层供 dir/menu 节点组件复用
export interface PreferenceTreeNode {
	path: string
	title: string
	icon: string
	type: number
	serverCache: boolean
	serverHideMenu: boolean
	serverHideTab: boolean
	children: PreferenceTreeNode[]
}

/**
 * 构建偏好树：过滤 type === 2 的隐藏节点，拼接绝对路径
 * 与 v1 buildPreferenceTree 行为一致，此处保持独立以便 v2 演进
 */
export const buildPreferenceTree = (menuList: MenuInfo[], parentPath = ''): PreferenceTreeNode[] => {
	return menuList
		.filter(item => item.meta.type !== 2)
		.map(item => {
			let fullPath: string
			if (item.path?.startsWith('/')) {
				fullPath = item.path
			} else {
				const cleanParentPath = parentPath.replace(/\/$/, '')
				fullPath = cleanParentPath + '/' + (item.path || '')
			}
			const node: PreferenceTreeNode = {
				path: fullPath,
				title: item.meta.title,
				icon: item.meta.icon || '',
				type: item.meta.type,
				serverCache: item.meta.cache ?? ROUTE_META_DEFAULTS.cache,
				serverHideMenu: item.meta.hideMenu ?? ROUTE_META_DEFAULTS.hideMenu,
				serverHideTab: item.meta.hideTab ?? ROUTE_META_DEFAULTS.hideTab,
				children: []
			}
			if (item.children?.length) {
				node.children = buildPreferenceTree(item.children, fullPath)
			}
			return node
		})
}

/**
 * 按关键词过滤：
 * - 命中父节点：保留完整子树，不再过滤子项
 * - 未命中父节点但子树内有命中：保留该父节点并只展示命中链
 */
export const filterTree = (nodes: PreferenceTreeNode[], kw: string): PreferenceTreeNode[] => {
	const needle = kw.trim().toLowerCase()
	if (!needle) {
		return nodes
	}
	const walk = (node: PreferenceTreeNode): PreferenceTreeNode | null => {
		if (node.title.toLowerCase().includes(needle)) {
			return node
		}
		const children = node.children.map(walk).filter((n): n is PreferenceTreeNode => !!n)
		if (children.length > 0) {
			return { ...node, children }
		}
		return null
	}
	return nodes.map(walk).filter((n): n is PreferenceTreeNode => !!n)
}

/** 收集树中所有目录 path（搜索命中时用于自动展开） */
export const collectDirPaths = (nodes: PreferenceTreeNode[]): string[] => {
	const paths: string[] = []
	const walk = (list: PreferenceTreeNode[]) => {
		for (const n of list) {
			if (n.children.length > 0) {
				paths.push(n.path)
				walk(n.children)
			}
		}
	}
	walk(nodes)
	return paths
}

/** 统计给定树里所有节点数量（用于搜索命中提示） */
export const countNodes = (nodes: PreferenceTreeNode[]): number => {
	let count = 0
	const walk = (list: PreferenceTreeNode[]) => {
		for (const n of list) {
			count += 1
			walk(n.children)
		}
	}
	walk(nodes)
	return count
}

/** 拆分文本为高亮段，避免使用 v-html 引发 XSS 与 lint 冲突 */
export interface HighlightSegment {
	text: string
	hit: boolean
}
export const splitHighlight = (text: string, kw: string): HighlightSegment[] => {
	const needle = kw.trim().toLowerCase()
	if (!needle) {
		return [{ text, hit: false }]
	}
	const lower = text.toLowerCase()
	const segments: HighlightSegment[] = []
	let i = 0
	while (i < text.length) {
		const idx = lower.indexOf(needle, i)
		if (idx < 0) {
			segments.push({ text: text.slice(i), hit: false })
			break
		}
		if (idx > i) {
			segments.push({ text: text.slice(i, idx), hit: false })
		}
		segments.push({ text: text.slice(idx, idx + needle.length), hit: true })
		i = idx + needle.length
	}
	return segments
}

/** 判断一条 pref 是否至少有一个字段被覆盖（syncPreference 已清洗等于默认的字段，因此剩余即偏离） */
export const isPrefNonEmpty = (pref: MenuPreferenceItem | undefined): boolean => {
	if (!pref) {
		return false
	}
	return pref.title !== undefined || pref.cache !== undefined || pref.hideMenu !== undefined || pref.hideTab !== undefined
}

/** 目录节点自身或其子树内是否存在生效偏好（用于聚合修改徽标） */
export const hasAnyDescendantModified = (
	node: PreferenceTreeNode,
	getPref: (path: string) => MenuPreferenceItem | undefined
): boolean => {
	if (isPrefNonEmpty(getPref(node.path))) {
		return true
	}
	return node.children.some(child => hasAnyDescendantModified(child, getPref))
}

/** 收集树里所有节点 path 与目录 path，供底部统计与 orphan 判定使用 */
export const collectPathIndex = (nodes: PreferenceTreeNode[]) => {
	const allPaths = new Set<string>()
	const dirPaths = new Set<string>()
	const walk = (list: PreferenceTreeNode[]) => {
		for (const n of list) {
			allPaths.add(n.path)
			if (n.children.length > 0) {
				dirPaths.add(n.path)
				walk(n.children)
			}
		}
	}
	walk(nodes)
	return { allPaths, dirPaths }
}
