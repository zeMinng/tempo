package com.ruoyi.app.service.profile.impl;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import com.ruoyi.app.domain.entity.ProfileArchive;
import com.ruoyi.app.dto.profile.ProfileArchiveAttrVo;
import com.ruoyi.app.dto.profile.ProfileArchiveCategoryCountVo;
import com.ruoyi.app.dto.profile.ProfileArchivePageVo;
import com.ruoyi.app.dto.profile.ProfileArchiveQuery;
import com.ruoyi.app.dto.profile.ProfileArchiveRequest;
import com.ruoyi.app.dto.profile.ProfileArchiveSearchFilter;
import com.ruoyi.app.dto.profile.ProfileArchiveVo;
import com.ruoyi.app.dto.profile.ProfileMeasureVo;
import com.ruoyi.app.mapper.ProfileDataMapper;
import com.ruoyi.app.service.profile.IProfileDataService;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.common.core.domain.entity.SysDictData;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.system.service.ISysDictTypeService;
import com.ruoyi.system.service.ITreeDictService;

/**
 * 用户级身材数据与档案记录。
 */
@Service
public class ProfileDataServiceImpl implements IProfileDataService {
    private static final String CATEGORY_TYPE = "tempo_profile_category";
    private static final String PLACE_TYPE = "tempo_profile_place";
    private static final String CLOTHING_ROOT = "clothing";
    private static final String UNCATEGORIZED_CODE = "__uncategorized__";
    private static final TypeReference<List<ProfileArchiveAttrVo>> ATTR_LIST = new TypeReference<>() {
    };

    @Autowired
    private ProfileDataMapper mapper;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private ISysDictTypeService dictTypeService;
    @Autowired
    private ITreeDictService treeDictService;

    @Override
    public ProfileMeasureVo getMeasures(Long userId) {
        ProfileMeasureVo result = mapper.selectMeasures(userId);
        return result == null ? new ProfileMeasureVo() : result;
    }

    @Override
    public void updateMeasures(Long userId, ProfileMeasureVo measures) {
        if (measures == null) throw new ServiceException("身材数据不能为空");
        validateMeasure("肩宽", measures.getShoulder(), 200);
        validateMeasure("胸围", measures.getChest(), 300);
        validateMeasure("腰围", measures.getWaist(), 300);
        validateMeasure("臀围", measures.getHip(), 300);
        validateMeasure("大腿围", measures.getThigh(), 200);
        validateMeasure("脚长", measures.getFoot(), 500);
        validateMeasure("身高", measures.getHeight(), 250);
        validateMeasure("体重", measures.getWeight(), 300);
        mapper.upsertMeasures(userId, measures);
    }

    @Override
    public ProfileArchivePageVo searchArchives(Long userId, ProfileArchiveQuery query) {
        if (query == null) throw new ServiceException("档案查询参数不能为空");
        String scope = trim(query.getScope());
        if (!scope.isEmpty() && !"closet".equals(scope) && !"other".equals(scope))
            throw new ServiceException("档案范围只能是 closet 或 other");

        int pageNum = query.getPageNum() == null ? 1 : query.getPageNum();
        int pageSize = query.getPageSize() == null ? 20 : query.getPageSize();
        if (pageNum < 1 || pageNum > 1_000_000) throw new ServiceException("页码无效");
        if (pageSize < 1 || pageSize > 100) throw new ServiceException("每页最多查询100条档案");

        String keyword = trim(query.getKeyword());
        if (keyword.length() > 80) throw new ServiceException("搜索词不能超过80个字符");

        List<TreeDictData> roots = treeDictService.selectNodeTree(CATEGORY_TYPE);
        if (roots == null) roots = List.of();
        Map<String, CategoryRef> categoryIndex = new LinkedHashMap<>();
        Set<String> clothingCodes = new LinkedHashSet<>();
        for (TreeDictData root : roots) {
            indexCategory(root, root.getDictValue(), root.getDictLabel(), categoryIndex);
            if (CLOTHING_ROOT.equals(root.getDictValue())) collectCodes(root, clothingCodes);
        }
        if (clothingCodes.isEmpty()) clothingCodes.add("__clothing_missing__");

        ProfileArchiveSearchFilter filter = new ProfileArchiveSearchFilter();
        filter.setScope(scope.isEmpty() ? null : scope);
        filter.setKeyword(keyword);
        filter.setClothingCodes(new ArrayList<>(clothingCodes));
        filter.setOffset((pageNum - 1) * pageSize);
        filter.setPageSize(pageSize);

        String requestedCode = trim(query.getCategoryCode());
        if (UNCATEGORIZED_CODE.equals(requestedCode)) {
            filter.setUncategorizedOnly(true);
            if ("closet".equals(scope)) filter.setMatchesNothing(true);
        } else if (!requestedCode.isEmpty()) {
            CategoryRef category = categoryIndex.get(requestedCode);
            Set<String> selectedCodes = new LinkedHashSet<>();
            if (category == null) {
                // 字典节点缺失时仍按稳定编码查询，避免旧档案查不到。
                selectedCodes.add(requestedCode);
            } else {
                collectCodes(category.node, selectedCodes);
            }
            boolean intersectsClothing = selectedCodes.stream().anyMatch(clothingCodes::contains);
            if (("closet".equals(scope) && !intersectsClothing)
                    || ("other".equals(scope) && intersectsClothing))
                filter.setMatchesNothing(true);
            filter.setSelectedCodes(new ArrayList<>(selectedCodes));
        }

        long total = filter.isMatchesNothing() ? 0 : mapper.countArchives(userId, filter);
        List<ProfileArchiveVo> rows = new ArrayList<>();
        if (total > 0) {
            for (ProfileArchive archive : mapper.selectArchivesPage(userId, filter)) rows.add(toVo(archive));
        }

        List<ProfileArchiveCategoryCountVo> categoryCounts = "other".equals(scope)
                ? otherCategoryCounts(userId, filter.getClothingCodes(), roots, categoryIndex)
                : List.of();
        return new ProfileArchivePageVo(rows, total, pageNum, pageSize, categoryCounts);
    }

    @Override
    public ProfileArchiveVo getArchive(Long userId, Long archiveId) {
        return toVo(requireArchive(userId, archiveId));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ProfileArchiveVo createArchive(Long userId, ProfileArchiveRequest request) {
        ProfileArchive archive = fromRequest(userId, request, null);
        mapper.insertArchive(archive);
        return toVo(requireArchive(userId, archive.getArchiveId()));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ProfileArchiveVo updateArchive(Long userId, Long archiveId, ProfileArchiveRequest request) {
        ProfileArchive existing = requireArchive(userId, archiveId);
        ProfileArchive archive = fromRequest(userId, request, existing);
        archive.setArchiveId(archiveId);
        if (mapper.updateArchive(archive) == 0) throw new ServiceException("档案不存在或已删除");
        return toVo(requireArchive(userId, archiveId));
    }

    @Override
    public void deleteArchive(Long userId, Long archiveId) {
        if (mapper.softDeleteArchive(userId, archiveId) == 0) throw new ServiceException("档案不存在或已删除");
    }

    private ProfileArchive fromRequest(Long userId, ProfileArchiveRequest request, ProfileArchive existing) {
        if (request == null) throw new ServiceException("档案内容不能为空");
        String title = trim(request.getTitle());
        if (title.isEmpty() || title.length() > 80) throw new ServiceException("名称不能为空且不能超过80个字符");
        List<ProfileArchiveAttrVo> attrs = new ArrayList<>();
        if (request.getAttrs() != null) {
            if (request.getAttrs().size() > 50) throw new ServiceException("参数不能超过50项");
            for (ProfileArchiveAttrVo attr : request.getAttrs()) {
                if (attr == null) continue;
                String label = trim(attr.getLabel());
                String value = trim(attr.getValue());
                if (label.isEmpty() && value.isEmpty()) continue;
                if (label.length() > 80 || value.length() > 500) throw new ServiceException("参数名称或数值过长");
                attrs.add(new ProfileArchiveAttrVo(label, value));
            }
        }
        if (attrs.isEmpty() || attrs.stream().noneMatch(attr -> !attr.getValue().isEmpty()))
            throw new ServiceException("档案至少填一项参数");

        ProfileArchive archive = new ProfileArchive();
        archive.setUserId(userId);
        archive.setTitle(title);
        archive.setNote(limit(trim(request.getNote()), 1000, "备注不能超过1000个字符"));
        archive.setCover(emptyToNull(limit(trim(request.getCover()), 255, "图片地址过长")));
        archive.setAttrsJson(writeJson(attrs));
        archive.setCategoryCode(emptyToNull(request.getCategoryCode()));
        archive.setCategoryLabel(existing != null && archive.getCategoryCode() != null
                && archive.getCategoryCode().equals(existing.getCategoryCode())
                ? existing.getCategoryLabel() : resolveCategoryLabel(archive.getCategoryCode()));
        archive.setPlaceCode(emptyToNull(request.getPlaceCode()));
        archive.setPlaceLabel(existing != null && archive.getPlaceCode() != null
                && archive.getPlaceCode().equals(existing.getPlaceCode())
                ? existing.getPlaceLabel() : resolvePlaceLabel(archive.getPlaceCode()));
        return archive;
    }

    private ProfileArchive requireArchive(Long userId, Long archiveId) {
        if (archiveId == null || archiveId < 1) throw new ServiceException("档案不存在或已删除");
        ProfileArchive archive = mapper.selectArchive(userId, archiveId);
        if (archive == null) throw new ServiceException("档案不存在或已删除");
        return archive;
    }

    private ProfileArchiveVo toVo(ProfileArchive archive) {
        ProfileArchiveVo vo = new ProfileArchiveVo();
        vo.setId(archive.getArchiveId());
        vo.setTitle(archive.getTitle());
        vo.setCategoryCode(archive.getCategoryCode());
        vo.setCategory(archive.getCategoryLabel());
        vo.setPlaceCode(archive.getPlaceCode());
        vo.setPlace(archive.getPlaceLabel());
        vo.setAttrs(readAttrs(archive.getAttrsJson()));
        vo.setCover(archive.getCover());
        vo.setNote(archive.getNote());
        vo.setCreateTime(archive.getCreateTime());
        vo.setUpdateTime(archive.getUpdateTime());
        return vo;
    }

    /**
     * 其他档案 tab 的分类计数：按字典根顺序输出，未分类沉底。
     */
    private List<ProfileArchiveCategoryCountVo> otherCategoryCounts(Long userId, List<String> clothingCodes,
                                                                    List<TreeDictData> roots, Map<String, CategoryRef> categoryIndex) {
        Map<String, ProfileArchiveCategoryCountVo> aggregated = new LinkedHashMap<>();
        for (ProfileArchiveCategoryCountVo row : mapper.selectArchiveCategoryCounts(userId, clothingCodes)) {
            String rawCode = row.getCategoryCode();
            String rootCode = rawCode == null ? UNCATEGORIZED_CODE
                    : categoryIndex.containsKey(rawCode) ? categoryIndex.get(rawCode).rootCode : rawCode;
            ProfileArchiveCategoryCountVo current = aggregated.get(rootCode);
            if (current == null) {
                String label = UNCATEGORIZED_CODE.equals(rootCode) ? "未分类"
                        : categoryIndex.containsKey(rootCode) ? categoryIndex.get(rootCode).rootLabel
                        : rootLabel(row.getLabel());
                aggregated.put(rootCode, new ProfileArchiveCategoryCountVo(rootCode, label, row.getCount()));
            } else {
                current.setCount(current.getCount() + row.getCount());
            }
        }

        List<ProfileArchiveCategoryCountVo> result = new ArrayList<>();
        for (TreeDictData root : roots) {
            ProfileArchiveCategoryCountVo count = aggregated.get(root.getDictValue());
            if (count != null) result.add(count);
        }
        ProfileArchiveCategoryCountVo uncategorized = aggregated.get(UNCATEGORIZED_CODE);
        if (uncategorized != null) result.add(uncategorized);
        return result;
    }

    private void indexCategory(TreeDictData node, String rootCode, String rootLabel,
                               Map<String, CategoryRef> categoryIndex) {
        if (node == null) return;
        String currentRootCode = node.getParentId() == null || node.getParentId() == 0L
                ? node.getDictValue() : rootCode;
        String currentRootLabel = node.getParentId() == null || node.getParentId() == 0L
                ? node.getDictLabel() : rootLabel;
        categoryIndex.put(node.getDictValue(), new CategoryRef(node, currentRootCode, currentRootLabel));
        if (node.getChildren() != null)
            for (TreeDictData child : node.getChildren())
                indexCategory(child, currentRootCode, currentRootLabel, categoryIndex);
    }

    private void collectCodes(TreeDictData node, Collection<String> result) {
        if (node == null) return;
        result.add(node.getDictValue());
        if (node.getChildren() != null)
            for (TreeDictData child : node.getChildren()) collectCodes(child, result);
    }

    private String rootLabel(String categoryLabel) {
        String label = trim(categoryLabel);
        int separator = label.indexOf('›');
        return separator < 0 ? label : label.substring(0, separator).trim();
    }

    private static class CategoryRef {
        private final TreeDictData node;
        private final String rootCode;
        private final String rootLabel;

        private CategoryRef(TreeDictData node, String rootCode, String rootLabel) {
            this.node = node;
            this.rootCode = rootCode;
            this.rootLabel = rootLabel;
        }
    }

    private String resolveCategoryLabel(String code) {
        if (code == null) return null;
        List<TreeDictData> roots = treeDictService.selectNodeTree(CATEGORY_TYPE);
        if (roots == null) roots = List.of();
        for (TreeDictData root : roots) {
            if (!"0".equals(root.getStatus())) continue;
            if (code.equals(root.getDictValue())) return root.getDictLabel();
            List<TreeDictData> children = root.getChildren() == null ? List.of() : root.getChildren();
            for (TreeDictData child : children) {
                if (code.equals(child.getDictValue()) && "0".equals(child.getStatus()))
                    return root.getDictLabel() + " › " + child.getDictLabel();
            }
        }
        throw new ServiceException("请选择有效的档案类别");
    }

    private String resolvePlaceLabel(String code) {
        if (code == null) return null;
        List<SysDictData> places = dictTypeService.selectDictDataByType(PLACE_TYPE);
        if (places == null) places = List.of();
        for (SysDictData place : places) {
            if (code.equals(place.getDictValue()) && "0".equals(place.getStatus())) return place.getDictLabel();
        }
        throw new ServiceException("请选择有效的档案位置");
    }

    private void validateMeasure(String label, BigDecimal value, int max) {
        if (value != null && (value.compareTo(BigDecimal.ONE) < 0 || value.compareTo(BigDecimal.valueOf(max)) > 0))
            throw new ServiceException(label + "数值超出有效范围");
    }

    private String writeJson(List<ProfileArchiveAttrVo> attrs) {
        try {
            return objectMapper.writeValueAsString(attrs);
        } catch (Exception e) {
            throw new ServiceException("档案参数序列化失败");
        }
    }

    private List<ProfileArchiveAttrVo> readAttrs(String json) {
        try {
            return objectMapper.readValue(json, ATTR_LIST);
        } catch (Exception e) {
            throw new ServiceException("档案参数数据格式错误");
        }
    }

    private String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private String emptyToNull(String value) {
        String normalized = trim(value);
        return normalized.isEmpty() ? null : normalized;
    }

    private String limit(String value, int max, String message) {
        if (value.length() > max) throw new ServiceException(message);
        return value.isEmpty() ? null : value;
    }
}
