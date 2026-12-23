import { Enum } from 'enum-plus'

// ${enumDesc}枚举
export const ${enumNameAllUpper} = Enum({
<#list enumItemList as item>
	<#if item.enumItemNameAllUpper?matches('^[A-Za-z_$][A-Za-z0-9_$]*')>${item.enumItemNameAllUpper}<#else>'${item.enumItemNameAllUpper}'</#if>: { value: <#if item.enumItemCode?is_string>'${item.enumItemCode}'<#else>${item.enumItemCode}</#if>, label: '${item.enumItemDesc}' }<#if item_has_next>,</#if>
</#list>
} as const)