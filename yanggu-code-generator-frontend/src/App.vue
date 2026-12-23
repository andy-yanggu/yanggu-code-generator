<template>
	<!-- value-on-clear：清空按钮统一写 null（默认 undefined 会被 JSON.stringify 丢键，后端无法感知置空）；
		 empty-values 保持默认 ['', null, undefined]，兼容全项目 initFormData 用 '' 初始化的约定 -->
	<el-config-provider :locale="zhCn" :size="appStore.layoutSize" :value-on-clear="() => null">
		<router-view></router-view>
	</el-config-provider>
</template>

<script setup lang="ts">
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { useAppStore } from '@/store'

dayjs.locale('zh-cn')

const appStore = useAppStore()
</script>
