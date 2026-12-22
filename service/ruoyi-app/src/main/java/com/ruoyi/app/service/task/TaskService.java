package com.ruoyi.app.service.task;

import java.util.List;
import java.util.Map;

public interface TaskService {
    List<Map<String, Object>> list(Long userId);

    Map<String, Object> detail(Long userId, Long id);

    Map<String, Object> save(Long userId, Long id, Map<String, Object> body);

    Map<String, Object> log(Long userId, Long id, Map<String, Object> body);

    Map<String, Object> pause(Long userId, Long id, boolean paused);

    void delete(Long userId, Long id);

    List<Map<String, Object>> records(Long userId, String start, String end);
}
