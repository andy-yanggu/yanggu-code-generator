package com.yanggu.code.generator.service;

import com.baomidou.mybatisplus.spring.service.IService;
import com.yanggu.code.generator.common.domain.vo.PageVO;
import com.yanggu.code.generator.domain.dto.EnumDTO;
import com.yanggu.code.generator.domain.entity.EnumEntity;
import com.yanggu.code.generator.domain.query.EnumQuery;
import com.yanggu.code.generator.domain.vo.EnumGenerateCheckVO;
import com.yanggu.code.generator.domain.vo.EnumVO;

import java.util.List;

/**
 * 枚举服务层
 */
public interface EnumService extends IService<EnumEntity> {

    /**
     * 新增
     */
    void add(EnumDTO dto);

    /**
     * 修改
     */
    void update(EnumDTO dto);

    /**
     * 删除
     */
    void delete(Long id);

    /**
     * 批量删除
     */
    void deleteList(List<Long> idList);

    /**
     * 详情
     */
    EnumVO detail(Long id);

    /**
     * 批量查询
     */
    List<EnumVO> detailList(List<Long> idList);

    /**
     * 分页（完整VO，含关联字段）
     */
    PageVO<EnumVO> page(EnumQuery query);

    /**
     * 列表（完整VO，含关联字段）
     */
    List<EnumVO> list(EnumQuery query);

    /**
     * 项目下全量枚举列表（含枚举项装配）；语义等价于 enumList(projectId, List.of())
     */
    default List<EnumEntity> enumList(Long projectId) {
        return enumList(projectId, List.of());
    }

    /**
     * 枚举列表（含枚举项装配，可按枚举 ID 过滤，null 或空列表表示不过滤）
     */
    List<EnumEntity> enumList(Long projectId, List<Long> enumIdList);

    EnumEntity getById(Long id);

    EnumGenerateCheckVO generateCheck(List<Long> idList);

    void deleteByProjectId(List<Long> idList);

}