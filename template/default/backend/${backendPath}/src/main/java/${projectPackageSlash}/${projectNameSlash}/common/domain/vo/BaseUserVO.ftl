package ${projectPackage}.${projectNameDot}.common.domain.vo;

<#if projectTemplatePropertyData['enableKnife4j']>
import io.swagger.v3.oas.annotations.media.Schema;
</#if>
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.io.Serial;
import java.io.Serializable;

/**
 * Controller返回值数据基类（包含用户相关信息）
 * <p>自定义VO类继承该类即可</p>
 */
@Data
@EqualsAndHashCode(callSuper = true)
<#if projectTemplatePropertyData['enableKnife4j']>  
@Schema(description = "数据VO基类（包含用户相关信息）")
</#if>  
public abstract class BaseUserVO extends BaseVO implements Serializable {

    @Serial
    private static final long serialVersionUID = -5814569213714989166L;

    /**
     * 创建人ID
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "创建人ID")
    </#if>  
    private Long createUserId;

    /**
     * 创建人
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "创建人")
    </#if>  
    private String createUser;

    /**
     * 修改人ID
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "修改人ID")
    </#if>  
    private Long updateUserId;

    /**
     * 修改人
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "修改人")
    </#if>  
    private String updateUser;

}