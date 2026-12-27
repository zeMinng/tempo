package com.ruoyi.app.mapper;

import java.time.LocalDateTime;
import java.util.List;

import org.apache.ibatis.annotations.*;
import com.ruoyi.app.dto.task.TaskRow;
import com.ruoyi.app.dto.task.TaskLogRow;

public interface TaskMapper {
    String COLS = "id,user_id AS userId,title,type,category_code AS categoryCode,category_label AS categoryLabel,rule_json AS ruleJson,fields_json AS fieldsJson,note,cover,paused_at AS pausedAt,create_time AS createTime";

    @Select("SELECT " + COLS + " FROM tempo_task WHERE user_id=#{userId} AND deleted=0 ORDER BY id DESC")
    List<TaskRow> list(@Param("userId") Long userId);

    @Select("SELECT " + COLS + " FROM tempo_task WHERE user_id=#{userId} AND id=#{id} AND deleted=0")
    TaskRow find(@Param("userId") Long userId, @Param("id") Long id);

    @Select("SELECT " + COLS + " FROM tempo_task WHERE user_id=#{userId} AND id=#{id} AND deleted=0 FOR UPDATE")
    TaskRow lock(@Param("userId") Long userId, @Param("id") Long id);

    @Insert("INSERT INTO tempo_task(user_id, title, type, category_code, category_label, rule_json, fields_json, note, cover) VALUES (#{userId}, #{title}, #{type}, #{categoryCode}, #{categoryLabel}, #{ruleJson}, #{fieldsJson}, #{note}, #{cover})")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insert(TaskRow row);

    @Update("UPDATE tempo_task SET title = #{title}, type = #{type}, category_code = #{categoryCode}, category_label = #{categoryLabel}, rule_json = #{ruleJson}, fields_json = #{fieldsJson}, note = #{note}, cover = #{cover} WHERE id = #{id} AND user_id = #{userId} AND deleted = 0")
    int update(TaskRow row);

    @Update("UPDATE tempo_task SET paused_at = #{at} WHERE id = #{id} AND user_id = #{userId} AND deleted = 0")
    int pause(@Param("userId") Long userId, @Param("id") Long id, @Param("at") LocalDateTime at);

    @Update("UPDATE tempo_task SET deleted = 1 WHERE id = #{id} AND user_id = #{userId} AND deleted = 0")
    int delete(@Param("userId") Long userId, @Param("id") Long id);

    @Select("SELECT id, user_id AS userId, task_id AS taskId, kind, happen_at AS happenAt, local_date AS localDate, value_delta AS valueDelta, fields_json AS fieldsJson, snapshot_json AS snapshotJson, request_id AS requestId FROM tempo_task_log WHERE user_id = #{userId} AND task_id = #{id} ORDER BY happen_at DESC, id DESC")
    List<TaskLogRow> logs(@Param("userId") Long userId, @Param("id") Long id);

    @Select("SELECT id, user_id AS userId, task_id AS taskId, kind, happen_at AS happenAt, local_date AS localDate, value_delta AS valueDelta, fields_json AS fieldsJson, snapshot_json AS snapshotJson, request_id AS requestId FROM tempo_task_log WHERE user_id = #{userId} AND local_date BETWEEN #{start} AND #{end} ORDER BY happen_at DESC, id DESC")
    List<TaskLogRow> range(@Param("userId") Long userId, @Param("start") String start, @Param("end") String end);

    @Select("SELECT id, user_id AS userId, task_id AS taskId, kind, happen_at AS happenAt, local_date AS localDate, value_delta AS valueDelta, fields_json AS fieldsJson, snapshot_json AS snapshotJson, request_id AS requestId FROM tempo_task_log WHERE user_id = #{userId} AND request_id = #{requestId}")
    TaskLogRow byRequest(@Param("userId") Long userId, @Param("requestId") String requestId);

    @Insert("INSERT INTO tempo_task_log(user_id, task_id, kind, happen_at, local_date, value_delta, fields_json, snapshot_json, request_id) VALUES (#{userId}, #{taskId}, #{kind}, #{happenAt}, #{localDate}, #{valueDelta}, #{fieldsJson}, #{snapshotJson}, #{requestId})")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insertLog(TaskLogRow row);
}
