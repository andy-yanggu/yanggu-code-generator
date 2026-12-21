package ${projectPackage}.${projectNameDot}.domain.query;

import io.swagger.v3.oas.annotations.media.Schema;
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
@Schema(description = "${tableComment}查询实体类")
@EqualsAndHashCode(callSuper = true)
public class ${classNameUpper}Query extends PageQuery implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

<#list queryList as field>
    <#if field.fieldComment!?length gt 0>
    /**
     * ${field.fieldComment}
     */
    @Schema(description = "${field.fieldComment}")
    </#if>
    private ${field.attrType} ${field.attrName};

</#list>
<#if hasBetweenDateTime>
    /**
     * 开始时间
     */
    @Schema(description = "开始时间")
    private LocalDateTime startTime;

    /**
     * 结束时间
     */
    @Schema(description = "结束时间")
    private LocalDateTime endTime;

</#if>
<#if hasBetweenDate>
    /**
     * 开始日期
     */
    @Schema(description = "开始日期")
    private LocalDate startDate;

    /**
     * 结束日期
     */
    @Schema(description = "结束日期")
    private LocalDate endDate;

</#if>
}