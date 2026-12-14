/**
 * 菜单徽章模块 Mock Handlers
 *
 * 对应 API：src/api/gen/menu-badge.ts
 * 基础路径：/gen/menu-badge
 *
 * 后端暂未实现菜单徽章接口，本模块以内存 Map 模拟持久化：
 * - list：返回当前全部徽章
 * - update：按 path upsert；value 传 null 表示清除该徽章
 * 种子数据覆盖 dot / count(99+) / text 三种形态，便于联调展示效果。
 */

import { HttpResponse } from 'msw'
import { http, ok } from './_shared'
import type { MenuBadgeItem, MenuBadgeUpdateDTO } from '@/types'

// 内存徽章库（模拟后端存储，刷新页面重置为种子数据）
const badgeDb = new Map<string, MenuBadgeItem>([
	['/index', { path: '/index', type: 'count', value: 120, max: 99, color: 'warning' }],
	['/gen', { path: '/gen', type: 'dot', color: 'warning' }],
	['/gen/project', { path: '/gen/project', type: 'dot', color: 'danger' }],
	['/test-echarts', { path: '/test-echarts', type: 'text', value: 'NEW', color: 'success' }]
])

export const menuBadgeHandlers = [
	// 徽章列表
	http.get('/gen/menu-badge/list', () => ok([...badgeDb.values()])),

	// 更新徽章（upsert；value=null 清除）
	http.put('/gen/menu-badge/update', async ({ request }) => {
		const dto = (await request.json()) as MenuBadgeUpdateDTO
		if (!dto || !dto.path) {
			return HttpResponse.json({ code: 400, message: 'path 不能为空', data: null })
		}

		// 清除徽章
		if (dto.value === null) {
			badgeDb.delete(dto.path)
			return ok(null)
		}

		const existing = badgeDb.get(dto.path)
		const next: MenuBadgeItem = {
			path: dto.path,
			type: dto.type ?? existing?.type ?? 'count',
			value: dto.value !== undefined ? dto.value : existing?.value,
			max: dto.max ?? existing?.max ?? 99,
			color: dto.color ?? existing?.color ?? 'danger'
		}
		badgeDb.set(dto.path, next)
		return ok(next)
	})
]