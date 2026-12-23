import { ElTag } from 'element-plus'
import type { VNode } from 'vue'
import type { AnyEnum } from 'enum-plus'
import type { TagEffect, TagType } from '@/constant/enum'
import DictTag from '@/components/dict-tag/index.vue'

/**
 * 获取表格枚举文本（单独给el-table-column的formatter属性使用）
 */
export const getLabel = (enumObj: AnyEnum) => {
	return (_: any, __: any, value: any): string => {
		return enumObj.label(value) ?? ''
	}
}

/**
 * 获取表格枚举标签组件（单独给el-table-column的formatter属性使用，渲染为dict-tag）
 * el-table 的 formatter 原生支持返回 VNode；枚举项声明 type 字段（constant/enum.ts 的 TagType）
 * 即按对应颜色渲染 el-tag，未声明时走 dict-tag 的默认展示。
 * 参数签名与 getLabel 逐位对齐 TableFieldSchema.formatter 契约。
 */
export const getDictTag = (enumObj: AnyEnum) => {
	return (_row: any, _column?: any, cellValue?: any): VNode => {
		return h(DictTag, { value: cellValue, enumObj })
	}
}

/** 枚举项已保存的 el-tag 样式字段（GenEnumItemEntity 的 tagType/tagEffect/tagColor 子集） */
export interface EnumItemTagStyle {
	tagType?: string | null
	tagEffect?: string | null
	tagColor?: string | null
}

/**
 * 按枚举项保存的样式字段渲染 el-tag（与 getDictTag 同为返回 VNode 的渲染出口，
 * 可直接作 TableFieldSchema.formatter，也可在模板里经 `<component :is="...">` 渲染）。
 *
 * 归一规则：行数据的 tag 三字段是 string | null，且 'default' 是后端列默认值、不在 el-tag 的
 * type 白名单里，故非法/未配置统一传 undefined 走 el-tag 默认样式（否则开发态会有 prop 校验告警）。
 * 文案由调用方决定（枚举项管理页取描述，项目页展开区取「描述（编码）」）。
 */
export const renderEnumItemTag = (style: EnumItemTagStyle, text: string): VNode =>
	h(
		ElTag,
		{
			type: style.tagType && style.tagType !== 'default' ? (style.tagType as TagType) : undefined,
			effect: style.tagEffect ? (style.tagEffect as TagEffect) : undefined,
			color: style.tagColor || undefined
		},
		() => text
	)
