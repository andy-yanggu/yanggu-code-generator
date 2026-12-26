package ${projectPackage}.${projectNameDot}.domain.query;

<#if projectTemplatePropertyData['enableKnife4j']>
import io.swagger.v3.oas.annotations.media.Schema;
</#if>
import lombok.Data;
import lombok.EqualsAndHashCode;
import ${projectPackage}.${projectNameDot}.common.domain.query.PageQuery;

import java.io.Serial;
import java.io.Serializable;
<#assign hasBetweenDateTime = false>
<#assign hasBetweenDate = false>
<#list queryList as field>
    <#if field.queryType == 'between' && field.queryFormType == 'datetime'>
        <#assign hasBetweenDateTime = true>
    <#elseif field.queryType == 'between' && field.queryFormType == 'date'>
        <#assign hasBetweenDate = true>
    </#if>
</#list>
<#if hasBetweenDateTime>
import java.time.LocalDateTime;
</#if>
<#if hasBetweenDate>
import java.time.LocalDate;
</#if>
<#list importList as i>
import ${i!};
</#list>

/**
 * ${tableComment}查询实体类
 */
@Data
<#if projectTemplatePropertyData['enableKnife4j']>
@Schema(description = "${tableComment}查询实体类")
</#if>
@EqualsAndHashCode(callSuper = true)
public class ${classNameUpper}Query extends PageQuery implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

<#list queryList as field>
    <#if field.fieldComment!?length gt 0>
    /**
     * ${field.fieldComment}
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "${field.fieldComment}")
    </#if>
    </#if>
    private ${field.attrType} ${field.attrName};

</#list>
<#if hasBetweenDateTime>
    /**
     * 开始时间
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "开始时间")
    </#if>
    private LocalDateTime startTime;

    /**
     * 结束时间
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "结束时间")
    </#if>
    private LocalDateTime endTime;

</#if>
<#if hasBetweenDate>
    /**
     * 开始日期
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "开始日期")
    </#if>
    private LocalDate startDate;

    /**
     * 结束日期
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "结束日期")
    </#if>
    private LocalDate endDate;

</#if>
}