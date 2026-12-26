package ${projectPackage}.${projectNameDot}.controller;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotEmpty;
<#if projectTemplatePropertyData['enableKnife4j']>
import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.Parameter;
</#if>
import ${projectPackage}.${projectNameDot}.common.domain.vo.PageVO;
import ${projectPackage}.${projectNameDot}.common.validation.group.InsertGroup;
import ${projectPackage}.${projectNameDot}.common.validation.group.UpdateGroup;
import ${projectPackage}.${projectNameDot}.service.${classNameUpper}Service;
import ${projectPackage}.${projectNameDot}.domain.dto.${classNameUpper}DTO;
import ${projectPackage}.${projectNameDot}.domain.query.${classNameUpper}Query;
import ${projectPackage}.${projectNameDot}.domain.vo.${classNameUpper}VO;
import org.springframework.web.bind.annotation.*;
<#if hasFunction(generatorFunction, 7)>
import org.springframework.http.ResponseEntity;
</#if>
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.validation.annotation.Validated;
<#if hasFunction(generatorFunction, 6)>
import org.springframework.web.multipart.MultipartFile;
<#if projectTemplatePropertyData['enableKnife4j']>
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.Schema;
</#if>
</#if>

import java.util.List;

/**
 * ${tableComment}管理
 */
@Validated
@RestController
<#if projectTemplatePropertyData['enableKnife4j']>
@Tag(name = "${tableComment}管理")
</#if>
@RequestMapping("/${functionName}")
public class ${classNameUpper}Controller {

    @Autowired
    private ${classNameUpper}Service ${className}Service;

<#-- 判断某个功能编号是否在 generatorFunction 列表中 -->
<#function hasFunction generatorFunction target>
    <#if generatorFunction?? && (generatorFunction?seq_contains(target))>
        <#return true>
    </#if>
    <#return false>
</#function>
<#if hasFunction(generatorFunction, 0)>
    /**
     * 新增${tableComment}
     */
    @PostMapping("/add")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 1)
    @Operation(summary = "新增${tableComment}")
    </#if>
    public void add(@RequestBody @Validated(InsertGroup.class) ${classNameUpper}DTO dto) {
        ${className}Service.add(dto);
    }

</#if>
<#if hasFunction(generatorFunction, 1)>
    /**
     * 修改${tableComment}
     */
    @PutMapping("/update")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 2)
    @Operation(summary = "修改${tableComment}")
    </#if>
    public void update(@RequestBody @Validated(UpdateGroup.class) ${classNameUpper}DTO dto) {
        ${className}Service.update(dto);
    }

</#if>
<#function getPrimaryKeyType fieldList>
    <#list fieldList as field>
        <#if field.primaryPk == 1>
            <#return field.attrType>
        </#if>
    </#list>
    <#return Long>
</#function>
<#assign primaryKeyType = getPrimaryKeyType(fieldList)>
<#if hasFunction(generatorFunction, 2)>
    /**
     * 删除${tableComment}
     *
     * @param id ${tableComment}ID
     */
    @DeleteMapping("/delete")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 3)
    @Operation(summary = "删除${tableComment}")
    @Parameter(name = "id", description = "${tableComment}ID", required = true)
    </#if>
    public void delete(@RequestParam("id") @NotNull(message = "${tableComment}ID不能为空") ${primaryKeyType} id) {
        ${className}Service.delete(id);
    }

</#if>
<#if hasFunction(generatorFunction, 2)>
    /**
     * 批量删除${tableComment}
     *
     * @param idList ${tableComment}ID列表
     */
    @DeleteMapping("/deleteList")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 4)
    @Operation(summary = "批量删除${tableComment}")
    </#if>
    public void deleteList(@RequestBody @NotEmpty(message = "${tableComment}ID列表不能为空") List<${primaryKeyType}> idList) {
        ${className}Service.deleteList(idList);
    }

</#if>
<#if hasFunction(generatorFunction, 3)>
    /**
     * ${tableComment}详情
     *
     * @param id ${tableComment}ID
     */
    @GetMapping("/detail")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 5)
    @Operation(summary = "${tableComment}详情")
    @Parameter(name = "id", description = "${tableComment}ID", required = true)
    </#if>
    public ${classNameUpper}VO detail(@RequestParam("id") @NotNull(message = "${tableComment}ID不能为空") ${primaryKeyType} id) {
        return ${className}Service.detail(id);
    }

</#if>
<#if hasFunction(generatorFunction, 3)>
    /**
     * ${tableComment}详情列表
     *
     * @param idList ${tableComment}ID列表
     */
    @PostMapping("/detailList")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 6)
    @Operation(summary = "${tableComment}详情列表")
    </#if>
    public List<${classNameUpper}VO> detailList(@RequestBody @NotEmpty(message = "${tableComment}ID列表不能为空") List<${primaryKeyType}> idList) {
        return ${className}Service.detailList(idList);
    }

</#if>
<#if hasFunction(generatorFunction, 4)>
    /**
     * ${tableComment}分页
     */
    @PostMapping("/page")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 7)
    @Operation(summary = "${tableComment}分页")
    </#if>
    public PageVO<${classNameUpper}VO> page(@RequestBody @Validated ${classNameUpper}Query query) {
        return ${className}Service.page(query);
    }

</#if>
<#if hasFunction(generatorFunction, 5)>
    /**
     * ${tableComment}列表
     */
    @PostMapping("/list")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 8)
    @Operation(summary = "${tableComment}列表")
    </#if>
    public List<${classNameUpper}VO> list(@RequestBody @Validated ${classNameUpper}Query query) {
        return ${className}Service.list(query);
    }

</#if>
<#if hasFunction(generatorFunction, 6)>
    /**
     * 导入${tableComment}
     *
     * @param file 文件
    */
    @PostMapping("/import")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(<#if author!?length gt 0>author = "${author}", </#if>order = 11)
    @Operation(summary = "导入${tableComment}")
    @Parameter(name = "file", description = "文件", in = ParameterIn.DEFAULT, required = true,
    schema = @Schema(name = "file", format = "binary"))
    </#if>
    public void import(@RequestParam("file") MultipartFile file) throws Exception {
        ${className}Service.import(file);
    }

</#if>
<#if hasFunction(generatorFunction, 7)>
    /**
     * 导出${tableComment}
     *
     * @param idList ${tableComment}ID列表
    */
    @GetMapping("/export")
    <#if projectTemplatePropertyData['enableKnife4j']>
    @ApiOperationSupport(order = 12)
    @Operation(summary = "导出${tableComment}")
    @Parameter(name = "idList", description = "${tableComment}ID列表", required = true)
    </#if>
    public ResponseEntity<byte[]> export(@RequestParam("idList") @NotEmpty(message = "${tableComment}ID列表不能为空") List<Long> idList) {
        return ${className}Service.export(idList);
    }

</#if>
}
