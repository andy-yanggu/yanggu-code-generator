import { useMenuBadgeStore } from '@/store'
import type { MenuBadgeUpdateDTO } from '@/types'

/**
 * 菜单徽章 composable：业务页面对外暴露的徽章读写入口
 *
 * 使用方式：
 *   const { badge, setCount, setDot, setText, clear } = useMenuBadge('/gen/project')
 *   await setCount(12)          // 数字徽章
 *   await setDot('warning')     // 红点徽章
 *   await setText('NEW')        // 文本徽章
 *   await clear()               // 清除徽章
 *
 * 写操作走更新接口（当前 MSW mock），成功后 store 缓存同步，菜单立即响应；
 * 读操作返回响应式 computed，轮询刷新后自动更新。
 */
export const useMenuBadge = (path: MaybeRefOrGetter<string>) => {
	const menuBadgeStore = useMenuBadgeStore()

	// 当前路径徽章（总开关关闭时为 undefined）
	const badge = computed(() => menuBadgeStore.getBadge(toValue(path)))

	// 通用更新：未传字段保留原值
	const setBadge = (patch: Omit<MenuBadgeUpdateDTO, 'path'>): Promise<boolean> => {
		return menuBadgeStore.updateBadge({ path: toValue(path), ...patch })
	}

	// 数字徽章
	const setCount = (value: number, color?: string): Promise<boolean> => {
		return setBadge({ type: 'count', value, color })
	}

	// 红点徽章
	const setDot = (color?: string): Promise<boolean> => {
		return setBadge({ type: 'dot', color })
	}

	// 文本徽章
	const setText = (value: string, color?: string): Promise<boolean> => {
		return setBadge({ type: 'text', value, color })
	}

	// 清除徽章
	const clear = (): Promise<boolean> => {
		return menuBadgeStore.clearBadge(toValue(path))
	}

	return {
		badge,
		setBadge,
		setCount,
		setDot,
		setText,
		clear,
		refresh: menuBadgeStore.refresh
	}
}