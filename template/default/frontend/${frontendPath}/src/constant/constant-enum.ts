import { Enum } from 'enum-plus'

// el-tag 的 type 联合（与 Element Plus 保持一致），供枚举项的 type 字段标注，拼错颜色名编译期即报错
export type TagType = 'primary' | 'success' | 'info' | 'warning' | 'danger'

// el-tag 的 effect 联合（与 Element Plus 保持一致）：与 type 正交，5×3=15 种视觉组合
// 约定：同一枚举内重色的项用 effect 区分（首个保持默认 light，后续用 plain），不传即走 el-tag 默认值
export type TagEffect = 'light' | 'dark' | 'plain'

// 布局大小枚举
export const LAYOUT_SIZE_TYPES = Enum({
	Large: { value: 'large', label: '较大' },
	Default: { value: 'default', label: '默认' },
	Small: { value: 'small', label: '稍小' }
} as const)

export type LayoutSize = (typeof LAYOUT_SIZE_TYPES.values)[number]

<#list enumModelList as enumModel>
// ${enumModel.enumDesc}枚举
export const ${enumModel.enumNameAllUpper} = Enum({
<#list enumModel.enumItemList as item>
	<#if item.enumItemNameAllUpper?matches('^[A-Za-z_$][A-Za-z0-9_$]*')>${item.enumItemNameAllUpper}<#else>'${item.enumItemNameAllUpper}'</#if>: { value: <#if item.enumItemCode?is_string>'${item.enumItemCode}'<#else>${item.enumItemCode}</#if>, label: '${item.enumItemDesc}' }<#if item_has_next>,</#if>
</#list>
} as const)

</#list>