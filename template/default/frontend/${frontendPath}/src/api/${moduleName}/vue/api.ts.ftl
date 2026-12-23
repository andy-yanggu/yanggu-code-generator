import { createCrudApi, EnabledCrudApi } from '@/api/common'
import { ${moduleNamePascal}${functionNamePascal}Entity, ${moduleNamePascal}${functionNamePascal}Query } from '@/types'

const baseUrl: string = '/${moduleNameCase}/${functionName}'

// ${tableComment}API
export const ${moduleNameCase}${functionNamePascal}Api: EnabledCrudApi<${moduleNamePascal}${functionNamePascal}Entity, ${moduleNamePascal}${functionNamePascal}Query> = {
	// 通用CRUD接口
	...createCrudApi<${moduleNamePascal}${functionNamePascal}Entity, ${moduleNamePascal}${functionNamePascal}Query>(baseUrl)
}