// 菜单徽章类型：dot-红点 / count-数字 / text-文本
export type MenuBadgeType = 'dot' | 'count' | 'text'

// 菜单徽章项（list 接口返回 / store 缓存的最小单元）
export interface MenuBadgeItem {
	// 菜单绝对路径（与 userStore.menuList 处理后的 path 一致）
	path: string
	// 徽章类型
	type: MenuBadgeType
	// 徽章值：count 为数字，text 为字符串，dot 忽略；null 表示清除该徽章
	value?: number | string | null
	// 数字封顶值，超过显示 {max}+，默认 99
	max?: number
	// 颜色：primary/success/warning/danger/info 语义色，或任意 CSS 颜色值，默认 danger
	color?: string
}

// 菜单徽章更新入参（update 接口）
// 未传字段保留原值；value 传 null 表示清除该路径徽章
export interface MenuBadgeUpdateDTO {
	// 菜单绝对路径
	path: string
	// 徽章类型
	type?: MenuBadgeType
	// 徽章值
	value?: number | string | null
	// 数字封顶值
	max?: number
	// 颜色
	color?: string
}