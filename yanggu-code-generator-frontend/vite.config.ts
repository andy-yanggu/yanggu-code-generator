import { resolve } from 'path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons-ng'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { mswInjectPlugin } from './vite-plugin-msw-inject.ts'

// 参考：https://cn.vitejs.dev/config/
export default defineConfig({
	base: './',
	resolve: {
		// 配置别名
		alias: {
			'@': resolve(import.meta.dirname, './src')
		}
	},
	plugins: [
		// 修复 Vite import.meta.glob 文件监听缺失：
		// glob 展开后的模块文件未被加入文件监听列表
		// 手动添加目录后，Vite 原生 HMR 即可正常工作
		{
			name: 'icon-module-watcher',
			configureServer(server) {
				const modulesDir = resolve(import.meta.dirname, 'src/icons/iconfont/modules')
				server.watcher.add(modulesDir)
			}
		},
		vue(),
		createSvgIconsPlugin({
			iconDirs: [resolve(import.meta.dirname, 'src/icons/svg')],
			symbolId: 'icon-[dir]-[name]'
		}),
		// Element Plus 组件按需引入（样式已在 main.ts 全量导入，无需按需导入）
		Components({
			dirs: [],
			resolvers: [ElementPlusResolver({ importStyle: false })]
		}),
		// Vue/VueRouter/Pinia/ElementPlus API 自动导入
		AutoImport({
			// 模板里单独使用的 API（如 @cancel="ElMessage.info(...)"）也要注入，
			// 否则编译成 _ctx.ElMessage 运行时为 undefined
			vueTemplate: true,
			imports: [
				'vue',
				'vue-router',
				'pinia',
				'@vueuse/core',
				{
					'element-plus/es': ['ElMessage', 'ElMessageBox', 'ElNotification', 'ElLoading']
				}
			]
		}),
		// MSW mock 零侵入注入（仅开发环境 + VITE_ENABLE_MOCK=true 时生效）
		mswInjectPlugin()
	],
	build: {
		rolldownOptions: {
			output: {
				// 打包时移除 console / debugger（Oxc 压缩器，默认 false 需显式开启）
				minify: {
					compress: {
						dropConsole: true,
						dropDebugger: true
					}
				},
				// 依赖与业务代码分离，大依赖独立 chunk 提升缓存命中率
				// echarts 组必须把 vue-echarts 一起收进来：否则 vue-echarts 落在 vendor（入口静态可达），
				// 它对 echarts 的静态 import 会把 567 kB 的 echarts 重新拉进首屏 modulepreload
				codeSplitting: {
					groups: [
						{ test: /node_modules[\\/]element-plus/, name: 'element-plus' },
						{ test: /node_modules[\\/](echarts|zrender|vue-echarts)/, name: 'echarts' },
						{ test: /node_modules[\\/]/, name: 'vendor' }
					]
				}
			}
		}
	},
	server: {
		host: '0.0.0.0',
		port: 5000, // 端口号
		open: false, // 是否自动打开浏览器
		// 主页以 ?raw 读取仓库根 README.md（位于前端工程根之外），
		// 不放行则 dev 下会报“outside of Vite serving allow list”；build 不受此限制
		fs: {
			allow: [resolve(import.meta.dirname, '..')]
		}
	}
})
