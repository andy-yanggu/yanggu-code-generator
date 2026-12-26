package ${projectPackage}.${projectNameDot}.common.domain.vo;


import com.baomidou.mybatisplus.core.metadata.IPage;
<#if projectTemplatePropertyData['enableKnife4j']>
import io.swagger.v3.oas.annotations.media.Schema;
</#if>
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 分页数据封装
 *
 * @param <T> 必须是VO
 */
@Data
@NoArgsConstructor
<#if projectTemplatePropertyData['enableKnife4j']>
@Schema(description = "分页数据封装")
</#if>
public class PageVO<T> implements Serializable {

    @Serial
    private static final long serialVersionUID = 3563028771440196184L;

    /**
     * 当前页码
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "当前页码")
    </#if>
    private Long pageNum;

    /**
     * 每页显示条数
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "每页显示条数")
    </#if>
    private Long pageSize;

    /**
     * 分页数据
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "分页数据")
    </#if>
    private List<T> records;

    /**
     * 总记录数
     */
    <#if projectTemplatePropertyData['enableKnife4j']>
    @Schema(description = "总记录数")
    </#if>
    private Long total;

    /**
     * 由mybatis-plus分页载体构造PageVO（records已是最终类型）
     */
    public PageVO(IPage<T> page) {
        this.pageNum = page.getCurrent();
        this.pageSize = page.getSize();
        this.records = page.getRecords();
        this.total = page.getTotal();
    }

    /**
     * 转成成分页数据通过全量参数
     *
     * @param records 已经分页后的list
     */
    public PageVO(Long pageNum, Long pageSize, Long total, List<T> records) {
        this.pageNum = pageNum;
        this.pageSize = pageSize;
        this.total = total;
        this.records = records;
    }

    /**
     * 转换成分页数据，手动分页
     *
     * @param records 分页前的数据
     */
    public PageVO(Long pageNum, Long pageSize, List<T> records) {
        this.pageNum = pageNum;
        this.pageSize = pageSize;
        this.total = (long) records.size();
        this.records = records.stream()
                .skip((pageNum - 1) * pageSize)
                .limit(pageSize)
                .toList();
    }

}
