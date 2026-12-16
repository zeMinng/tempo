package com.ruoyi.app.service.profile;

import com.ruoyi.app.dto.profile.ProfileArchivePageVo;
import com.ruoyi.app.dto.profile.ProfileArchiveQuery;
import com.ruoyi.app.dto.profile.ProfileArchiveRequest;
import com.ruoyi.app.dto.profile.ProfileArchiveVo;
import com.ruoyi.app.dto.profile.ProfileMeasureVo;

public interface IProfileDataService {
    ProfileMeasureVo getMeasures(Long userId);

    void updateMeasures(Long userId, ProfileMeasureVo measures);

    ProfileArchivePageVo searchArchives(Long userId, ProfileArchiveQuery query);

    ProfileArchiveVo getArchive(Long userId, Long archiveId);

    ProfileArchiveVo createArchive(Long userId, ProfileArchiveRequest request);

    ProfileArchiveVo updateArchive(Long userId, Long archiveId, ProfileArchiveRequest request);

    void deleteArchive(Long userId, Long archiveId);
}
