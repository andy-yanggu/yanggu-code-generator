<template>
	<icon-button :el-icon="data.icon" :tooltip="data.tooltip" size="18px" @click="appStore.toggleCollapse()"></icon-button>
</template>
<script setup lang="ts">
import IconButton from '@/components/icon-button/index.vue'
import { useAppStore } from '@/store'
import { Expand, Fold } from '@element-plus/icons-vue'

defineOptions({
	name: 'ToggleCollapse'
})

const appStore = useAppStore()

const data = computed(() => {
	const collapse = appStore.isCollapse
	return {
		icon: collapse ? Expand : Fold,
		tooltip: collapse ? '展开菜单' : '收起菜单'
	}
})
</script>
