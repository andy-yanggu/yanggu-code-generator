import { MenuInfo } from '@/types'

/**
 * 常量菜单（不依赖后端，始终显示）
 * 如：首页、个人中心等
 */
export const CONSTANT_MENUS: MenuInfo[] = [
	{
		path: '/index',
		component: 'index/index',
		name: 'Index',
		meta: {
			title: '首页',
			icon: 'icon-home',
			cache: true,
			type: 1
		}
	}
	// 可以添加其他需要在侧边栏显示的常量菜单
]

/**
 * 默认业务菜单（无后端时的降级菜单）
 * 如果后端返回菜单，则使用后端菜单覆盖此配置
 */
export const DEFAULT_BUSINESS_MENUS: MenuInfo[] = [
	{
		path: '/test-echarts',
		component: 'test-echarts/index',
		name: 'TestEcharts',
		meta: {
			title: '测试echarts',
			icon: 'icon-areachart',
			type: 1,
			cache: true
		}
	},
	{
		path: '/icon-search',
		component: 'icon-search/index',
		name: 'IconSearch',
		meta: {
			title: '图标搜索',
			icon: 'icon-search',
			type: 1,
			cache: true
		}
	},
	{
		path: '/test-external',
		name: 'TestExternal',
		meta: {
			title: '外链测试',
			icon: 'icon-link',
			type: 0
		},
		children: [
			{
				path: 'iframe',
				name: 'TestExternalIframeJava',
				meta: {
					title: 'java官网（iframe）',
					icon: 'icon-java',
					type: 3,
					externalUrl: 'https://www.java.com',
					cache: true
				}
			},
			{
				path: 'iframe2',
				name: 'TestExternalIframeVite',
				meta: {
					title: 'vite官网（iframe）（不缓存）',
					icon: 'icon-Batchfolding',
					type: 3,
					externalUrl: 'https://cn.vitejs.dev/',
					cache: false
				}
			},
			{
				path: 'iframe3',
				name: 'TestExternalIframeElementPlus',
				meta: {
					title: 'element-plus',
					icon: 'icon-java',
					type: 3,
					externalUrl: 'https://element-plus.org/zh-CN/component/overview',
					cache: true
				}
			},
			{
				path: 'new-window',
				name: 'TestExternalNewWindow',
				meta: {
					title: '阿里巴巴（新窗口）',
					icon: 'icon-alibaba',
					type: 4,
					externalUrl: 'https://www.alibaba.com'
				}
			}
		]
	}
]

// 菜单徽章轮询间隔（毫秒）：总开关开启时定时拉取徽章列表
export const MENU_BADGE_POLL_INTERVAL = 30000