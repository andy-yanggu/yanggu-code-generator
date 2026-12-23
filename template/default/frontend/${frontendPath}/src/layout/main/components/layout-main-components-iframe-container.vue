<#noparse>
<template>
	<!-- 缓存池化（v-show控制展示和隐藏）：渲染池条目自己的固定组件，不能借 router-view —— -->
	<!-- router-view 解析的是当前路由的组件，当前页是业务菜单时会把整份当前页组件重复实例化成幽灵副本（重复请求 + 数据干扰） -->
	<transition-group name="slide" tag="div">
		<div v-for="item in cacheStore.iframeCacheList" v-show="route.fullPath === item.fullPath" :key="`iframe-${item.fullPath}`">
			<iframe-page :iframe-src="item.src" :cache="true"></iframe-page>
		</div>
	</transition-group>
</template>

<script setup lang="ts">
import IframePage from '@/components/router/iframe-page.vue'
import { useCacheStore, useMenuPreferenceStore } from '@/store'

const cacheStore = useCacheStore()
const menuPreferenceStore = useMenuPreferenceStore()
const route = useRoute()

defineOptions({
	name: 'IframeContainer'
})

// 监听路由切换
watch(
	() => [route.fullPath, route.meta.type, route.meta.cache],
	() => {
		// 只处理 iframe 类型的路由 (type === 3)
		const externalUrl = route.meta.externalUrl as string
		const { cache: effectiveCache } = menuPreferenceStore.getEffective(route.path, route.meta)
		if (route.meta.type !== 3 || !effectiveCache || !externalUrl) {
			return
		}

		const newRouteName = route.name as string

		// 缓存模式：加入池子
		cacheStore.addIframeCache({ name: newRouteName, src: externalUrl, fullPath: route.fullPath })
	},
	{ immediate: true }
)
</script>

</#noparse>