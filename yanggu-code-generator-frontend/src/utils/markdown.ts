import MarkdownIt from 'markdown-it'
import anchor from 'markdown-it-anchor'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import typescript from 'highlight.js/lib/languages/typescript'
import yaml from 'highlight.js/lib/languages/yaml'

/**
 * Markdown → HTML 纯渲染工具。
 * 零响应式、不碰 DOM、不调接口，保证可在 vitest(node) 下直接单测。
 * 仅按需注册 README 实际用到的语言（bash / ts），避免把 highlight.js 全量打进包。
 */

// ======== 代码高亮：只注册用到的语言 ========
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sh', bash)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('ts', typescript)
hljs.registerLanguage('yaml', yaml)

// ======== 仓库链接基址 ========
// 主页渲染的是仓库根 README.md；若其中出现相对链接，在浏览器里会 404，
// 需改写成 Gitee blob 全链接后新窗口打开。产品图片走仓库根 images/（见下方 image 规则，glob 导入）。
const GITEE_BLOB_BASE = 'https://gitee.com/andy_yanggu/yanggu-code-generator/blob/master'
// README 相对仓库根所在目录：当前为仓库根，故为空
const README_DIR = ''

/** 把 markdown 里的相对路径解析为仓库根路径片段（处理 ../ 与 ./） */
const resolveRepoPath = (href: string): string => {
	const segments = `${README_DIR}/${href}`.split('/')
	const stack: string[] = []
	for (const seg of segments) {
		if (seg === '' || seg === '.') {
			continue
		}
		if (seg === '..') {
			stack.pop()
			continue
		}
		stack.push(seg)
	}
	return stack.join('/')
}

/** 是否为站内锚点之外的「相对链接」（需改写为仓库全链接） */
const isRelativeLink = (href: string): boolean => {
	return !/^([a-z][a-z\d+\-.]*:|#)/i.test(href)
}

// ======== slugify：保留中日韩文字 + 强制字母前缀 ========
// 1) 默认 slugify 会把中文标题里的汉字全替换成 _，导致多个中文标题 id 碰撞；\p{L} 保留 Unicode 字母（含 CJK）。
// 2) 必须加字母前缀：README 有「1. 架构分层」这类以数字开头的标题，纯数字起始的 id
//    会让 el-anchor 的 querySelector('#1-xxx') 抛错（id 不能以数字开头，属非法 CSS 选择器）
//    而被 getElement 的 try/catch 吞掉，表现为点了目录该项不滚动。
const slugify = (value: string): string => {
	const base = value
		.trim()
		.toLowerCase()
		.replace(/\s+/g, '-')
		.replace(/[^\p{L}\p{N}\-_]/gu, '')
	return `sec-${base}`
}

const md = new MarkdownIt({
	// 不允许 markdown 里内联原始 HTML，规避文档被注入脚本（README 也未用到）
	html: false,
	linkify: true,
	typographer: false,
	highlight: (code: string, lang: string): string => {
		if (lang && hljs.getLanguage(lang)) {
			return `<pre class="hljs"><code class="language-${lang}">${hljs.highlight(code, { language: lang, ignoreIllegals: true }).value}</code></pre>`
		}
		// 无语言标注的代码块（README 的架构示意图）：仅转义，不高亮
		return `<pre class="hljs hljs-plain"><code>${md.utils.escapeHtml(code)}</code></pre>`
	},
})

// 默认不渲染 permalink，无需显式传 permalink: false（v10 该选项只接受生成函数）
md.use(anchor, { level: [2, 3], slugify })

// ======== 链接改写：相对链接 → Gitee 全链接，外链统一新窗口 ========
const defaultLinkOpen =
	md.renderer.rules.link_open ??
	((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))

md.renderer.rules.link_open = (tokens, idx, options, env, self): string => {
	const token = tokens[idx]
	// attrGet 的类型是 string | number | null，统一收敛为 string 再判断
	const href = String(token.attrGet('href') ?? '')
	if (isRelativeLink(href)) {
		token.attrSet('href', `${GITEE_BLOB_BASE}/${resolveRepoPath(href)}`)
	}
	// 站内锚点（#xxx）不加 target，其余一律新窗口 + 安全 rel
	if (!href.startsWith('#')) {
		token.attrSet('target', '_blank')
		token.attrSet('rel', 'noopener noreferrer')
	}
	return defaultLinkOpen(tokens, idx, options, env, self)
}

// ======== 图片：单一数据源，复用仓库根 images/（不再拷到 public，消除冗余副本）========
// 用 import.meta.glob 把仓库根 images/*.png 作为构建资源导入，拿到 Vite 处理后的 URL
// （dev 直读源文件，build 产出带 hash 的 asset）；渲染时按文件名把 ./images/x.png 改写为该 URL。
const imageModules = import.meta.glob('../../../images/*.png', {
	eager: true,
	query: '?url',
	import: 'default',
}) as Record<string, string>

const imageUrlByName: Record<string, string> = {}
for (const [filePath, url] of Object.entries(imageModules)) {
	const name = filePath.split('/').pop()
	if (name) {
		imageUrlByName[name] = url
	}
}

const defaultImage =
	md.renderer.rules.image ??
	((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))

md.renderer.rules.image = (tokens, idx, options, env, self): string => {
	const token = tokens[idx]
	const src = String(token.attrGet('src') ?? '')
	const name = src.split('/').pop()
	const mapped = name ? imageUrlByName[name] : undefined
	if (mapped) {
		token.attrSet('src', mapped)
	}
	token.attrSet('loading', 'lazy')
	token.attrSet('decoding', 'async')
	return defaultImage(tokens, idx, options, env, self)
}

/** 渲染 markdown 源文本为 HTML 字符串 */
export const renderMarkdown = (src: string): string => md.render(src)
