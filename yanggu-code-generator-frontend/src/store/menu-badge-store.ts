import { genMenuBadgeApi } from '@/api/gen/menu-badge'
import { MENU_BADGE_POLL_INTERVAL } from '@/config'
import { useSystemSettingStore } from '@/store/system-setting-store'
import { buildBadgeMap } from '@/utils/menu-badge'
import type { MenuBadgeItem, MenuBadgeUpdateDTO } from '@/types'

/**
 * 菜单徽章 store
 *
 * 徽章值以接口（当前为 MSW mock）为真相源，本 store 只做缓存与轮询：
 * - 总开关 systemSettingStore.menu.isOpenMenuBadge 关闭时停止轮询并清空缓存，渲染层取不到徽章
 * - 开启时立即拉取一次，之后按 MENU_BADGE_POLL_INTERVAL 定时轮询
 * - 轮询失败静默降级：保留上一次徽章值，不弹错误提示
 * - updateBadge/clearBadge 走更新接口，成功后同步本地缓存
 */
export const useMenuBadgeStore = defineStore('menu-badge', () => {
	const systemSettingStore = useSystemSettingStore()

	// 徽章缓存：path → 徽章项
	const badgeMap = ref<Record<string, MenuBadgeItem>>({})

	// 轮询句柄与并发守卫（非响应式内部状态）
	let timer: ReturnType<typeof setInterval> | null = null
	let fetching = false

	// 总开关
	const enabled = computed(() => systemSettingStore.menu.isOpenMenuBadge)

	// 取指定路径徽章（总开关关闭时恒为 undefined）
	const getBadge = (path: string): MenuBadgeItem | undefined => {
		return enabled.value ? badgeMap.value[path] : undefined
	}

	// 拉取徽章列表（轮询与手动刷新共用；并发请求直接跳过）
	const refresh = async () => {
		if (!enabled.value || fetching) {
			return
		}
		fetching = true
		try {
			badgeMap.value = buildBadgeMap(await genMenuBadgeApi.list())
		} catch {
			// 静默降级：保留上一次徽章值
		} finally {
			fetching = false
		}
	}

	// 更新徽章（value 传 null 清除）；成功返回 true，失败保留原值返回 false
	const updateBadge = async (dto: MenuBadgeUpdateDTO): Promise<boolean> => {
		try {
			const item = await genMenuBadgeApi.update(dto)
			if (item) {
				badgeMap.value[item.path] = item
			} else {
				delete badgeMap.value[dto.path]
			}
			return true
		} catch {
			return false
		}
	}

	// 清除指定路径徽章
	const clearBadge = (path: string): Promise<boolean> => {
		return updateBadge({ path, value: null })
	}

	// 启动轮询（幂等）
	const startPolling = () => {
		if (timer !== null) {
			return
		}
		void refresh()
		timer = setInterval(() => void refresh(), MENU_BADGE_POLL_INTERVAL)
	}

	// 停止轮询
	const stopPolling = () => {
		if (timer !== null) {
			clearInterval(timer)
			timer = null
		}
	}

	// 总开关驱动轮询生命周期：开→立即拉取并轮询；关→停轮询并清缓存
	watch(
		enabled,
		value => {
			if (value) {
				startPolling()
			} else {
				stopPolling()
				badgeMap.value = {}
			}
		},
		{ immediate: true }
	)

	return {
		badgeMap,
		enabled,
		getBadge,
		refresh,
		updateBadge,
		clearBadge,
		startPolling,
		stopPolling
	}
})