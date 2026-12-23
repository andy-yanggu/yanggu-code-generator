<#noparse>
import { service } from '@/utils/request'
import type { MenuBadgeItem, MenuBadgeUpdateDTO } from '@/types'

const baseUrl: string = '/menu-badge'

/**
 * 菜单徽章 API
 *
 * 两个接口均 noErrorMessage：轮询失败静默降级，错误提示由调用方自行决定。
 */
export const menuBadgeApi = {
	// 徽章列表
	list: (): Promise<MenuBadgeItem[]> => service.get(`${baseUrl}/list`, { noErrorMessage: true }),

	// 更新徽章（value 传 null 清除）
	update: (dto: MenuBadgeUpdateDTO): Promise<MenuBadgeItem | null> => service.put(`${baseUrl}/update`, dto, { noErrorMessage: true })
}
</#noparse>