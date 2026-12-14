import { describe, expect, it } from 'vitest'
import { BADGE_MAX_DEFAULT, buildBadgeMap, getBadgeColor, getBadgeText, isBadgeVisible } from '@/utils/menu-badge'

describe('isBadgeVisible', () => {
	it('空徽章不可见', () => {
		expect(isBadgeVisible(undefined)).toBe(false)
		expect(isBadgeVisible(null)).toBe(false)
	})

	it('dot 恒可见，忽略 value', () => {
		expect(isBadgeVisible({ type: 'dot' })).toBe(true)
		expect(isBadgeVisible({ type: 'dot', value: 0 })).toBe(true)
	})

	it('count 仅正数可见', () => {
		expect(isBadgeVisible({ type: 'count', value: 1 })).toBe(true)
		expect(isBadgeVisible({ type: 'count', value: 0 })).toBe(false)
		expect(isBadgeVisible({ type: 'count', value: -3 })).toBe(false)
		expect(isBadgeVisible({ type: 'count' })).toBe(false)
		expect(isBadgeVisible({ type: 'count', value: '5' })).toBe(false)
	})

	it('text 仅非空字符串可见', () => {
		expect(isBadgeVisible({ type: 'text', value: 'NEW' })).toBe(true)
		expect(isBadgeVisible({ type: 'text', value: '' })).toBe(false)
		expect(isBadgeVisible({ type: 'text', value: '   ' })).toBe(false)
		expect(isBadgeVisible({ type: 'text', value: 5 })).toBe(false)
	})

	it('未知类型不可见', () => {
		expect(isBadgeVisible({ type: 'unknown', value: 1 })).toBe(false)
	})
})

describe('getBadgeText', () => {
	it('count 未超封顶值原样展示', () => {
		expect(getBadgeText({ type: 'count', value: 5 })).toBe('5')
		expect(getBadgeText({ type: 'count', value: BADGE_MAX_DEFAULT })).toBe('99')
	})

	it('count 超封顶值展示 {max}+', () => {
		expect(getBadgeText({ type: 'count', value: 120 })).toBe('99+')
		expect(getBadgeText({ type: 'count', value: 120, max: 10 })).toBe('10+')
	})

	it('text 原样返回', () => {
		expect(getBadgeText({ type: 'text', value: 'NEW' })).toBe('NEW')
	})

	it('dot 无文本', () => {
		expect(getBadgeText({ type: 'dot', value: 9 })).toBe('')
	})
})

describe('getBadgeColor', () => {
	it('缺省 danger', () => {
		expect(getBadgeColor()).toBe('var(--el-color-danger)')
		expect(getBadgeColor('')).toBe('var(--el-color-danger)')
	})

	it('语义色映射 Element Plus 变量', () => {
		expect(getBadgeColor('warning')).toBe('var(--el-color-warning)')
		expect(getBadgeColor('success')).toBe('var(--el-color-success)')
	})

	it('自定义色值透传', () => {
		expect(getBadgeColor('#ff8800')).toBe('#ff8800')
	})
})

describe('buildBadgeMap', () => {
	it('以 path 为键构建映射', () => {
		const list = [
			{ path: '/index', type: 'count', value: 3 },
			{ path: '/gen', type: 'dot' }
		]
		const map = buildBadgeMap(list)
		expect(map['/index'].value).toBe(3)
		expect(map['/gen'].type).toBe('dot')
		expect(Object.keys(map)).toHaveLength(2)
	})

	it('空列表返回空映射', () => {
		expect(buildBadgeMap([])).toEqual({})
	})

	it('同 path 后者覆盖前者', () => {
		const map = buildBadgeMap([
			{ path: '/a', value: 1 },
			{ path: '/a', value: 2 }
		])
		expect(map['/a'].value).toBe(2)
	})
})