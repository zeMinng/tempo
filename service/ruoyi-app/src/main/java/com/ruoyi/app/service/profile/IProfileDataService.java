package com.ruoyi.app.service.profile;

import java.util.List;
import com.ruoyi.app.dto.profile.ProfileArchiveRequest;
import com.ruoyi.app.dto.profile.ProfileArchiveVo;
import com.ruoyi.app.dto.profile.ProfileMeasureVo;

public interface IProfileDataService
{
    ProfileMeasureVo getMeasures(Long userId);
    void updateMeasures(Long userId, ProfileMeasureVo measures);
    List<ProfileArchiveVo> listArchives(Long userId, String keyword);
    ProfileArchiveVo getArchive(Long userId, Long archiveId);
    ProfileArchiveVo createArchive(Long userId, ProfileArchiveRequest request);
    ProfileArchiveVo updateArchive(Long userId, Long archiveId, ProfileArchiveRequest request);
    void deleteArchive(Long userId, Long archiveId);
}
