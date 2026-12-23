/**
 * API 类型统一导出
 */
// common 模块类型
export * from '@/types/api/common'

// 菜单徽章类型
export * from '@/types/api/menu-badge'

<#list tableModelList as tableModel>
// ${tableModel.tableComment}类型
export * from '@/types/api/${tableModel.moduleName}/${tableModel.functionNameKebabCase}'
</#list>