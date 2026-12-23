<#noparse>
// 菜单徽章纯函数集合：可见性判定 / 展示文本 / 颜色解析 / 列表转映射
// 与 tree-utils / variable-utils 惯例一致：零 import、不依赖响应式、不调 API、不弹窗，可在 node 环境直接单测。

// 徽章的最小结构约束（与 MenuBadgeItem 结构兼容，避免类型层依赖）
export interface BadgeLike {
	type?: string
	value?: number | string | null
	max?: number
	color?: string
}

// 数字徽章默认封顶值（与 Element Plus el-badge 的 max 默认值一致）
export const BADGE_MAX_DEFAULT = 99

// 语义色 → Element Plus CSS 变量；非语义色原样透传
const SEMANTIC_COLORS = ['primary', 'success', 'warning', 'danger', 'info']

/**
 * 徽章是否可见
 * dot 恒可见；count 仅正数可见（0/负数隐藏）；text 仅非空字符串可见；空徽章不可见
 */
export const isBadgeVisible = (badge?: BadgeLike | null): boolean => {
	if (!badge) {
		return false
	}
	if (badge.type === 'dot') {
		return true
	}
	if (badge.type === 'count') {
		return typeof badge.value === 'number' && badge.value > 0
	}
	if (badge.type === 'text') {
		return typeof badge.value === 'string' && badge.value.trim() !== ''
	}
	return false
}

/**
 * 徽章展示文本
 * count 超过封顶值显示 {max}+；text 原样返回；dot 无文本
 */
export const getBadgeText = (badge: BadgeLike): string => {
	if (badge.type === 'count' && typeof badge.value === 'number') {
		const max = badge.max ?? BADGE_MAX_DEFAULT
		return badge.value > max ? `${max}+` : String(badge.value)
	}
	if (badge.type === 'text' && typeof badge.value === 'string') {
		return badge.value
	}
	return ''
}

/**
 * 徽章背景色：语义色映射到 Element Plus 变量，自定义色值透传，缺省 danger
 */
export const getBadgeColor = (color?: string): string => {
	if (!color) {
		return 'var(--el-color-danger)'
	}
	if (SEMANTIC_COLORS.includes(color)) {
		return `var(--el-color-${color})`
	}
	return color
}

/**
 * 徽章列表 → 以 path 为键的映射（store 缓存结构）
 */
export const buildBadgeMap = <T extends { path: string }>(list: T[]): Record<string, T> => {
	const map: Record<string, T> = {}
	for (const item of list) {
		map[item.path] = item
	}
	return map
}
</#noparse>