/**
 * API 统一导出
 */

// 认证模块
export { authApi } from '@/api/auth'

// 菜单徽章
export * from '@/api/menu-badge'

<#list tableModelList as tableModel>
// ${tableModel.tableComment}API
export * from '@/api/${tableModel.moduleName}/${tableModel.functionNameKebabCase}'
</#list>