package com.ruoyi.app.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import com.ruoyi.app.domain.entity.ProfileArchive;
import com.ruoyi.app.dto.profile.ProfileMeasureVo;

/** C端个人档案数据访问。 */
public interface ProfileDataMapper
{
    ProfileMeasureVo selectMeasures(@Param("userId") Long userId);
    int upsertMeasures(@Param("userId") Long userId, @Param("measure") ProfileMeasureVo measure);
    List<ProfileArchive> selectArchives(@Param("userId") Long userId, @Param("keyword") String keyword);
    ProfileArchive selectArchive(@Param("userId") Long userId, @Param("archiveId") Long archiveId);
    int insertArchive(ProfileArchive archive);
    int updateArchive(ProfileArchive archive);
    int softDeleteArchive(@Param("userId") Long userId, @Param("archiveId") Long archiveId);
}
