package ${projectPackage}.${projectNameDot}.domain.vo;

<#if projectTemplatePropertyData['enableKnife4j']>
import io.swagger.v3.oas.annotations.media.Schema;
</#if>
import lombok.Data;
<#if voBaseClass??>
import ${projectPackage}.${projectNameDot}.common.domain.vo.BaseVO;
import lombok.EqualsAndHashCode;
</#if>

import java.io.Serial;
import java.io.Serializable;
<#list importList as i>
import ${i!};
</#list>

/**
 * ${tableComment}VO实体类
 */
@Data
<#if projectTemplatePropertyData['enableKnife4j']>
@Schema(description = "${tableComment}VO实体类")
</#if>
<#if voBaseClass??>
@EqualsAndHashCode(callSuper = true)
</#if>
public class ${classNameUpper}VO<#if voBaseClass??> extends ${voBaseClass.className}</#if> implements Serializable {

	@Serial
	private static final long serialVersionUID = 1L;

<#list fieldList as field>
	<#if field.voBaseField == 0>
	<#if field.fieldComment!?length gt 0>
	/**
	 * ${field.fieldComment}
	 */
	<#if projectTemplatePropertyData['enableKnife4j']>
	@Schema(description = "${field.fieldComment}")
	</#if>
	</#if>
	<#if field.attrType == 'Date'>
	</#if>
	private ${field.attrType} ${field.attrName};

	</#if>
</#list>
}