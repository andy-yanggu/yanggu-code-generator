package ${projectPackage}.${projectNameDot}.common.domain.vo;

<#if projectTemplatePropertyData['enableKnife4j']>
import io.swagger.v3.oas.annotations.media.Schema;
</#if>
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * Controller返回值数据基类
 * <p>自定义VO类继承该类即可</p>
 */
@Data
<#if projectTemplatePropertyData['enableKnife4j']>  
@Schema(description = "数据VO基类")
</#if>  
public abstract class BaseVO implements Serializable {

    @Serial
    private static final long serialVersionUID = -5814569213714989166L;

    /**
     * 创建时间
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "创建时间")
    </#if>    
    private LocalDateTime createTime;

    /**
     * 修改时间
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "修改时间")
    </#if>
    private LocalDateTime updateTime;

}