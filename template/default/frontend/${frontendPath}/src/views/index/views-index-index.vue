<template>
	<div class="welcome">
		<el-card class="welcome__card">
			<template #header>
				<span class="welcome__title">${projectName}</span>
			</template>
			<p class="welcome__desc">${projectDesc}</p>
			<p class="welcome__tip">欢迎使用本系统，请从左侧菜单开始使用。</p>
		</el-card>
	</div>
</template>

<script setup lang="ts">
defineOptions({
	name: 'Index'
})
</script>

<style scoped>
.welcome {
	max-width: 720px;
	margin: 40px auto;
	padding: 0 20px;
}

.welcome__title {
	font-size: 18px;
	font-weight: 600;
}

.welcome__desc {
	margin: 0 0 12px;
	color: var(--el-text-color-primary);
}

.welcome__tip {
	margin: 0;
	color: var(--el-text-color-secondary);
}
</style>