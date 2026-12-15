package com.ruoyi.app.service.profile.impl;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import com.ruoyi.app.domain.entity.ProfileArchive;
import com.ruoyi.app.dto.profile.ProfileArchiveAttrVo;
import com.ruoyi.app.dto.profile.ProfileArchiveRequest;
import com.ruoyi.app.dto.profile.ProfileArchiveVo;
import com.ruoyi.app.dto.profile.ProfileMeasureVo;
import com.ruoyi.app.mapper.ProfileDataMapper;
import com.ruoyi.app.service.profile.IProfileDataService;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.common.core.domain.entity.SysDictData;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.system.service.ISysDictTypeService;
import com.ruoyi.system.service.ITreeDictService;

/** 用户级身材数据与档案记录。 */
@Service
public class ProfileDataServiceImpl implements IProfileDataService
{
    private static final String CATEGORY_TYPE = "tempo_profile_category";
    private static final String PLACE_TYPE = "tempo_profile_place";
    private static final TypeReference<List<ProfileArchiveAttrVo>> ATTR_LIST = new TypeReference<>() {};

    @Autowired private ProfileDataMapper mapper;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private ISysDictTypeService dictTypeService;
    @Autowired private ITreeDictService treeDictService;

    @Override
    public ProfileMeasureVo getMeasures(Long userId)
    {
        ProfileMeasureVo result = mapper.selectMeasures(userId);
        return result == null ? new ProfileMeasureVo() : result;
    }

    @Override
    public void updateMeasures(Long userId, ProfileMeasureVo measures)
    {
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
    public List<ProfileArchiveVo> listArchives(Long userId, String keyword)
    {
        String normalized = keyword == null ? "" : keyword.trim();
        if (normalized.length() > 80) throw new ServiceException("搜索词不能超过80个字符");
        List<ProfileArchiveVo> result = new ArrayList<>();
        for (ProfileArchive archive : mapper.selectArchives(userId, normalized)) result.add(toVo(archive));
        return result;
    }

    @Override
    public ProfileArchiveVo getArchive(Long userId, Long archiveId)
    {
        return toVo(requireArchive(userId, archiveId));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ProfileArchiveVo createArchive(Long userId, ProfileArchiveRequest request)
    {
        ProfileArchive archive = fromRequest(userId, request, null);
        mapper.insertArchive(archive);
        return toVo(requireArchive(userId, archive.getArchiveId()));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ProfileArchiveVo updateArchive(Long userId, Long archiveId, ProfileArchiveRequest request)
    {
        ProfileArchive existing = requireArchive(userId, archiveId);
        ProfileArchive archive = fromRequest(userId, request, existing);
        archive.setArchiveId(archiveId);
        if (mapper.updateArchive(archive) == 0) throw new ServiceException("档案不存在或已删除");
        return toVo(requireArchive(userId, archiveId));
    }

    @Override
    public void deleteArchive(Long userId, Long archiveId)
    {
        if (mapper.softDeleteArchive(userId, archiveId) == 0) throw new ServiceException("档案不存在或已删除");
    }

    private ProfileArchive fromRequest(Long userId, ProfileArchiveRequest request, ProfileArchive existing)
    {
        if (request == null) throw new ServiceException("档案内容不能为空");
        String title = trim(request.getTitle());
        if (title.isEmpty() || title.length() > 80) throw new ServiceException("名称不能为空且不能超过80个字符");
        List<ProfileArchiveAttrVo> attrs = new ArrayList<>();
        if (request.getAttrs() != null)
        {
            if (request.getAttrs().size() > 50) throw new ServiceException("参数不能超过50项");
            for (ProfileArchiveAttrVo attr : request.getAttrs())
            {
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

    private ProfileArchive requireArchive(Long userId, Long archiveId)
    {
        if (archiveId == null || archiveId < 1) throw new ServiceException("档案不存在或已删除");
        ProfileArchive archive = mapper.selectArchive(userId, archiveId);
        if (archive == null) throw new ServiceException("档案不存在或已删除");
        return archive;
    }

    private ProfileArchiveVo toVo(ProfileArchive archive)
    {
        ProfileArchiveVo vo = new ProfileArchiveVo();
        vo.setId(archive.getArchiveId());
        vo.setTitle(archive.getTitle());
        vo.setCategoryCode(archive.getCategoryCode());
        vo.setCategory(archive.getCategoryLabel());
        vo.setPlaceCode(archive.getPlaceCode());
        vo.setPlace(archive.getPlaceLabel());
        vo.setAttrs(readAttrs(archive.getAttrsJson()));
        vo.setNote(archive.getNote());
        vo.setCreateTime(archive.getCreateTime());
        vo.setUpdateTime(archive.getUpdateTime());
        return vo;
    }

    private String resolveCategoryLabel(String code)
    {
        if (code == null) return null;
        List<TreeDictData> roots = treeDictService.selectNodeTree(CATEGORY_TYPE);
        if (roots == null) roots = List.of();
        for (TreeDictData root : roots)
        {
            if (!"0".equals(root.getStatus())) continue;
            if (code.equals(root.getDictValue())) return root.getDictLabel();
            List<TreeDictData> children = root.getChildren() == null ? List.of() : root.getChildren();
            for (TreeDictData child : children)
            {
                if (code.equals(child.getDictValue()) && "0".equals(child.getStatus()))
                    return root.getDictLabel() + " › " + child.getDictLabel();
            }
        }
        throw new ServiceException("请选择有效的档案类别");
    }

    private String resolvePlaceLabel(String code)
    {
        if (code == null) return null;
        List<SysDictData> places = dictTypeService.selectDictDataByType(PLACE_TYPE);
        if (places == null) places = List.of();
        for (SysDictData place : places)
        {
            if (code.equals(place.getDictValue()) && "0".equals(place.getStatus())) return place.getDictLabel();
        }
        throw new ServiceException("请选择有效的档案位置");
    }

    private void validateMeasure(String label, BigDecimal value, int max)
    {
        if (value != null && (value.compareTo(BigDecimal.ONE) < 0 || value.compareTo(BigDecimal.valueOf(max)) > 0))
            throw new ServiceException(label + "数值超出有效范围");
    }

    private String writeJson(List<ProfileArchiveAttrVo> attrs)
    {
        try { return objectMapper.writeValueAsString(attrs); }
        catch (Exception e) { throw new ServiceException("档案参数序列化失败"); }
    }

    private List<ProfileArchiveAttrVo> readAttrs(String json)
    {
        try { return objectMapper.readValue(json, ATTR_LIST); }
        catch (Exception e) { throw new ServiceException("档案参数数据格式错误"); }
    }

    private String trim(String value) { return value == null ? "" : value.trim(); }
    private String emptyToNull(String value) { String normalized = trim(value); return normalized.isEmpty() ? null : normalized; }
    private String limit(String value, int max, String message) { if (value.length() > max) throw new ServiceException(message); return value.isEmpty() ? null : value; }
}
