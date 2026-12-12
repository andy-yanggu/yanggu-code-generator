<template>
	<div class="md-doc">
		<!-- 正文：README.md 经 ?raw 读入后由 markdown-it 渲染，主题跟随 html.dark 自动切换 -->
		<!-- 内容是仓库自有的可信 markdown，非用户输入，关闭 v-html 告警（markdown-it 已开 html:false） -->
		<!-- eslint-disable-next-line vue/no-v-html -->
		<article ref="articleRef" class="md-doc__body markdown-body" v-html="html"></article>

		<!-- 本页目录：滚动容器是 layout 的 el-scrollbar__wrap，必须显式指定 container 才能正确高亮/滚动 -->
		<aside class="md-doc__toc">
			<p class="md-doc__toc-title">本页目录</p>
			<el-anchor v-if="container" :container="container" :offset="12" :bound="16" @click="preventHashJump">
				<el-anchor-link v-for="item in headings" :key="item.id" :href="`#${item.id}`" :title="item.text" :class="`md-doc__toc-item--${item.level}`"></el-anchor-link>
			</el-anchor>
		</aside>
	</div>
</template>

<script setup lang="ts">
// ElAnchor / ElAnchorLink 尚未收录进 components.d.ts，显式导入以保证 vue-tsc 模板类型检查通过
import { ElAnchor, ElAnchorLink } from 'element-plus'
// 仓库根 README.md（产品功能介绍 + 截图）；该文件在前端工程根之外，dev 需 vite server.fs.allow 配合
import README_SRC from '../../../../README.md?raw'
import { renderMarkdown } from '@/utils/markdown'

defineOptions({
	name: 'Index'
})

const articleRef = ref<HTMLElement>()
const container = shallowRef<HTMLElement>()
const headings = ref<{ id: string; text: string; level: number }[]>([])

const html = renderMarkdown(README_SRC)

/**
 * 拦截目录链接的默认跳转。
 * 项目用的是 Hash 路由（createWebHashHistory），el-anchor-link 渲染成原生 <a href="#id">，
 * EP 的 handleClick 不会 preventDefault，浏览器默认会把 location.hash 整体改成 #id 而冲掉 /#/index 路由。
 * 这里手动拦住默认行为（EP 仍会自己调 animateScrollTo 在滚动容器内定位）；emit 同步透传原始 MouseEvent，preventDefault 有效。
 */
const preventHashJump = (e: MouseEvent) => {
	e.preventDefault()
}

onMounted(async () => {
	await nextTick()
	const article = articleRef.value
	if (!article) {
		return
	}
	// 目录项从渲染后的 DOM 读取（与 markdown-it-anchor 生成的标题 id 天然一致，避免重复实现 slug 规则）
	headings.value = Array.from(article.querySelectorAll<HTMLHeadingElement>('h2, h3')).map((el) => ({
		id: el.id,
		text: el.textContent ?? '',
		level: Number(el.tagName.slice(1)),
	}))
	// 向上找到真正的滚动元素作为锚点容器（closest 默认返回 Element，显式收窄为 HTMLElement）
	container.value = article.closest<HTMLElement>('.el-scrollbar__wrap') ?? undefined
})
</script>

<style scoped>
.md-doc {
	display: flex;
	align-items: flex-start;
	gap: 28px;
	max-width: 1160px;
	margin: 0 auto;
	padding: 20px 28px 64px;
}

.md-doc__body {
	flex: 1;
	min-width: 0;
}

.md-doc__toc {
	position: sticky;
	top: 0;
	flex: 0 0 220px;
	max-height: calc(100vh - 140px);
	padding-left: 8px;
	overflow-y: auto;
}

.md-doc__toc-title {
	margin: 0 0 8px;
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-secondary);
}

/* 三级标题缩进一档，形成层级视觉差 */
.md-doc__toc :deep(.md-doc__toc-item--3) {
	padding-left: 16px;
	font-size: 13px;
}

/* 窄屏隐藏目录，正文占满宽度 */
@media (max-width: 1100px) {
	.md-doc__toc {
		display: none;
	}
}
</style>
