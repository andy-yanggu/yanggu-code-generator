package ${projectPackage}.${projectNameDot}.domain.dto;

<#function importEnumcode formList>
	<#list formList as formField>
		<#if formField.entityBaseField == 0 && formField.enumId??>
			<#return true>
		</#if>
	</#list>
	<#return false>
</#function>
<#assign importEnumcode = importEnumcode(formList)>
import ${projectPackage}.${projectNameDot}.common.validation.group.UpdateGroup;
<#if importEnumcode>
import ${projectPackage}.${projectNameDot}.common.validation.code.EnumCode;
</#if>
<#list formList as formField >
<#if formField.entityBaseField == 0 && formField.enumId??>
import ${projectPackage}.${projectNameDot}.enums.${formField.enumNamePascal}Enum;
</#if>
</#list>
<#if projectTemplatePropertyData['enableKnife4j']>
import io.swagger.v3.oas.annotations.media.Schema;
</#if>
import jakarta.validation.constraints.*;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
<#list importList as i>
import ${i!};
</#list>

/**
 * ${tableComment}DTO实体类
 */
@Data
<#if projectTemplatePropertyData['enableKnife4j']>
@Schema(description = "${tableComment}DTO实体类")
</#if>  
public class ${classNameUpper}DTO implements Serializable {

	@Serial
	private static final long serialVersionUID = 1L;

<#list primaryList as field>
	/**
	 * ${field.fieldComment}
	 */
	<#if projectTemplatePropertyData['enableKnife4j']>
	@Schema(description = "${field.fieldComment}")
	</#if>
	@NotNull(message = "${field.fieldComment}不能为空", groups = {UpdateGroup.class})
	private ${field.attrType} ${field.attrName};

</#list>
<#list formList as formField>
<#if formField.entityBaseField == 0 && formField.primaryPk != 1>
	/**
	 * ${formField.fieldComment}
	 */
  <#if projectTemplatePropertyData['enableKnife4j']>
	@Schema(description = "${formField.fieldComment}")
  </#if>
	<#if formField.primaryPk == 1>
	@NotNull(message = "${formField.fieldComment}不能为空", groups = {UpdateGroup.class})
	</#if>
	<#if formField.formValidator?? && formField_has_next>
	@${formField.formValidator}(message = "${formField.fieldComment}不能为空")
	</#if>
	<#if formField.enumId??>
	@EnumCode(${formField.enumNamePascal}Enum.class)
	</#if>
	private ${formField.attrType} ${formField.attrName};

</#if>
</#list>
}
