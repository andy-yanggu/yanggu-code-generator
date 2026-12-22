// 模板树的纯工具函数：不依赖任何响应式状态，纯输入 -> 输出，便于复用与单测

// 模板树节点
export interface Tree {
	// 主键ID
	id: number
	// 父级ID
	parentId: number
	// 模板名称
	templateName: string
	// 文件名称
	fileName: string
	// 描述
	templateDesc?: string
	// 模板类型（0-目录，1-模板文件，2-二进制文件）
	templateType: number
	// 原始内容（用于恢复）；归属域=edit-tabs（会话标记，随编辑侦测/保存回滚变化），见 2026-11-24 状态域拆分设计
	originalTemplateContent?: string
	// 模板内容
	templateContent?: string
	// 二进制原始文件名
	binaryOriginalFileName?: string
	// 创建时间；后端 BaseVO 已随 /tree 返回，JacksonConfig 全局格式化为 yyyy-MM-dd HH:mm:ss 字符串，前端无需再格式化
	createTime?: string
	// 最后更新时间；同上。取的是数据库 update_time，由 FieldFill.INSERT_UPDATE 填充，
	// 内容保存 / 表单字段编辑 / 拖拽改父级三条链路都会刷新它，所以它不代表「内容被改过」，只代表「这条记录最后一次落库」
	updateTime?: string
	// 子节点列表
	children?: Tree[]
	// 新增编辑状态属性；归属域=edit-tabs（会话标记），禁止在数据装载链路赋值
	isEdited?: boolean // 标记是否已编辑但未保存
	// 最近一次本地编辑的时刻（HH:mm:ss）；归属域=edit-tabs，纯会话态——不落库、刷新即失、切换模板组 reset 即失
	// 只在「已编辑未保存」期间有值，保存/丢弃/回刷成功即清空
	editTime?: string
}

// 图片扩展名清单：从不运行期变更，状态域拆分（Q3）后由 reactive 提为常量
export const IMAGE_TYPE_LIST = ['png', 'jpg', 'jpeg', 'gif', 'svg', 'bmp', 'git', 'ico']

// 根据 id 递归查找树节点
export const findByIdFromTree = (id: number, treeList: Tree[]): Tree | undefined => {
	for (const tree of treeList) {
		if (tree.id === id) {
			return tree
		}
		if (tree.children && tree.children.length > 0) {
			const tempTree = findByIdFromTree(id, tree.children!)
			if (tempTree) {
				return tempTree
			}
		}
	}
	return undefined
}

// 递归查找并拼接路径
export const getFullPathById = (id: number, nodes: Tree[], parentPath = ''): string => {
	for (const node of nodes) {
		const currentPath = parentPath ? `${parentPath}/${node.fileName}` : node.fileName
		if (node.id === id) {
			return currentPath
		}
		if (node.children?.length) {
			const result = getFullPathById(id, node.children, currentPath)
			if (result) {
				return result
			}
		}
	}
	return ''
}

// 构建树：为模板文件缓存原始内容，用于后续恢复编辑状态
export const buildTree = (treeList: Tree[]) => {
	treeList.forEach(treeItem => {
		if (treeItem.templateType === 1) {
			treeItem.originalTemplateContent = treeItem.templateContent
		}
		if (treeItem.children && treeItem.children.length > 0) {
			buildTree(treeItem.children)
		}
	})
}

// 找到所有的模板文件和二进制文件
export const buildFileList = (treeList: Tree[]) => {
	const templateContentList: Tree[] = []
	treeList.forEach(treeItem => {
		// 找到模板文件和二进制文件
		if (treeItem.templateType != 0) {
			templateContentList.push(treeItem)
		} else if (treeItem.children && treeItem.children.length > 0) {
			templateContentList.push(...buildFileList(treeItem.children))
		}
	})
	return templateContentList
}

// 回滚-勾选脏文件收集：每个勾选 key 经 findById 反查（stale key 静默过滤），
// 目录递归收集后代脏文件、文件节点直接判定；只收模板文件（1），目录/二进制（2）无编辑通道天然不可达。
// 返回原节点引用（tabList 与 treeList 共享引用，红点双向同步靠此同一性，禁止 clone）；Map 按 id 去重保持首次插入顺序
export const collectDirtyFiles = (checkedKeys: number[], findById: (id: number) => Tree | undefined): Tree[] => {
	const map = new Map<number, Tree>()
	const walk = (node: Tree) => {
		if (node.templateType !== 0) {
			if (node.templateType === 1 && node.isEdited) {
				map.set(node.id, node)
			}
		} else {
			node.children?.forEach(walk)
		}
	}
	checkedKeys.forEach(key => {
		const node = findById(key)
		if (node) {
			walk(node)
		}
	})
	return [...map.values()]
}

// 拼接文件名提示语：超过 3 个折叠为「前 3 个...等 N 个模板文件」
export const joinFileName = (editTabs: Tree[]): string => {
	if (editTabs.length > 3) {
		return (
			editTabs
				.slice(0, 3)
				.map(tab => tab.fileName)
				.join('、') + `...等${editTabs.length}个模板文件`
		)
	} else {
		return editTabs.map(tab => tab.fileName).join('、') + '模板文件'
	}
}

// 扩展名 → 文件类型图标映射（icon-ft-* 为 IDEA 原版文件类型图标，见 icons/iconfont/modules/file-type.ts）
// 纯查表：命中返回图标名，未命中返回 undefined，由 getIcon 按节点类型决定兜底图标
// IDEA 无专属图标的类型（pdf/office/音视频等）归 icon-ft-any，与 IDEA 显示通用文件图标的行为一致
const FILE_TYPE_ICON_MAP: Record<string, string> = {
	java: 'icon-ft-java',
	vue: 'icon-ft-vue',
	ts: 'icon-ft-ts',
	js: 'icon-ft-js',
	mjs: 'icon-ft-js',
	cjs: 'icon-ft-js',
	html: 'icon-ft-html',
	htm: 'icon-ft-html',
	css: 'icon-ft-css',
	scss: 'icon-ft-css',
	less: 'icon-ft-css',
	xml: 'icon-ft-xml',
	sql: 'icon-ft-sql',
	md: 'icon-ft-md',
	markdown: 'icon-ft-md',
	json: 'icon-ft-json',
	yml: 'icon-ft-yaml',
	yaml: 'icon-ft-yaml',
	png: 'icon-ft-image',
	jpg: 'icon-ft-image',
	jpeg: 'icon-ft-image',
	svg: 'icon-ft-image',
	gif: 'icon-ft-image',
	bmp: 'icon-ft-image',
	ico: 'icon-ft-image',
	pdf: 'icon-ft-any',
	zip: 'icon-ft-archive',
	rar: 'icon-ft-archive',
	'7z': 'icon-ft-archive',
	tar: 'icon-ft-archive',
	gz: 'icon-ft-archive',
	jar: 'icon-ft-archive',
	class: 'icon-ft-class',
	py: 'icon-ft-any',
	exe: 'icon-ft-any',
	txt: 'icon-ft-text',
	log: 'icon-ft-text',
	doc: 'icon-ft-any',
	docx: 'icon-ft-any',
	xls: 'icon-ft-any',
	xlsx: 'icon-ft-any',
	ppt: 'icon-ft-any',
	pptx: 'icon-ft-any',
	mp4: 'icon-ft-any',
	mp3: 'icon-ft-any',
	iso: 'icon-ft-any',
	gitignore: 'icon-ft-gitignore',
	dockerfile: 'icon-ft-docker'
}

// 按文件名取文件类型图标：先剥模板后缀 .ftl（如 index.vue.ftl），再取最后一段扩展名查表
// 保持 0 import 纯函数（AGENTS §3.6）；无扩展名/未收录扩展名返回 undefined，兜底交给调用方
export const getFileIcon = (fileName?: string): string | undefined => {
	if (!fileName) {
		return undefined
	}
	const lower = fileName.toLowerCase()
	const name = lower.endsWith('.ftl') ? lower.slice(0, -4) : lower
	const dot = name.lastIndexOf('.')
	if (dot < 0) {
		return undefined
	}
	return FILE_TYPE_ICON_MAP[name.slice(dot + 1)]
}

// 获取节点的图标：目录区分展开/收起；模板文件与二进制按扩展名取文件类型图标，未命中再按类型兜底
// imageTypeList 由调用方注入（v2 侧传 IMAGE_TYPE_LIST 常量），保持本模块无状态
export const getIcon = (node: { expanded?: boolean }, data: Tree, imageTypeList: string[]): string => {
	if (data.templateType === 0) {
		if (node.expanded) {
			return 'icon-folder-open'
		} else {
			return 'icon-folder'
		}
	} else if (data.templateType === 1) {
		return getFileIcon(data.fileName) ?? 'icon-file-text'
	} else if (data.templateType === 2) {
		const isImage = imageTypeList.some(item => data.binaryOriginalFileName?.endsWith(item))
		if (isImage) {
			return getFileIcon(data.binaryOriginalFileName) ?? 'icon-file-image'
		}
		return getFileIcon(data.binaryOriginalFileName) ?? 'icon-file-unknown'
	} else {
		return 'icon-file-unknown'
	}
}

// 模板类型徽标文案；用 Partial 让下标结果为 string | undefined，兜底分支才是类型可达的
const TEMPLATE_TYPE_LABEL: Partial<Record<number, string>> = { 0: '目录', 1: '模板文件', 2: '二进制文件' }

// 模板类型转中文徽标文案：脏数据/新增类型兜底为「未知类型」，避免浮层上渲染出 undefined
export const getTemplateTypeLabel = (templateType: number): string => {
	return TEMPLATE_TYPE_LABEL[templateType] ?? '未知类型'
}

// 节点浮层的一行键值
export interface NodeTipRow {
	label: string
	value: string
}

// 构造节点浮行的唯一所在地：顺序固定 状态（仅未保存时）-> 备注 -> 创建时间 -> 最后更新，空值整行丢弃（不渲染占位横线）
// 保持纯函数以便在 vitest 的 node 环境下直接单测
export const buildNodeTipRows = (node: Tree): NodeTipRow[] => {
	const rows: NodeTipRow[] = []
	if (node.isEdited) {
		// editTime 缺失时退化为纯状态词：refreshTabData 能把 isEdited 单独置回 true，兜底免得渲染出「未保存 undefined」
		rows.push({ label: '状态', value: node.editTime ? `未保存 ${node.editTime}` : '未保存' })
	}
	if (node.templateDesc) {
		rows.push({ label: '备注', value: node.templateDesc })
	}
	if (node.createTime) {
		rows.push({ label: '创建时间', value: node.createTime })
	}
	if (node.updateTime) {
		rows.push({ label: '最后更新', value: node.updateTime })
	}
	return rows
}

// 会话内编辑时刻格式化（24 小时制 HH:mm:ss，逐段补零）
// 抽成纯函数是为了能直接断言补零，且不依赖 dayjs —— 本模块约定 0 import（见 AGENTS §3.6）
// 只取时刻不取日期：它本就是「本次会话内的未保存改动」，跨天场景下日期无意义且刷新即失
export const formatEditClock = (date: Date): string => {
	const pad = (value: number) => String(value).padStart(2, '0')
	return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}
