package com.ruoyi.app.mapper;

import java.util.List;

import org.apache.ibatis.annotations.*;
import com.ruoyi.app.dto.supply.SupplyRow;
import com.ruoyi.app.dto.supply.SupplyLogRow;

public interface SupplyMapper {
    String COLS = "id,user_id AS userId,task_id AS taskId,title,form,category_code AS categoryCode,category_label AS categoryLabel,place_code AS placeCode,place_label AS placeLabel,config_json AS configJson,attrs_json AS attrsJson,note,cover,paused";
    String LOGS = "id,user_id AS userId,supply_id AS supplyId,kind,local_date AS localDate,happen_at AS happenAt,qty,amount,channel,snapshot_json AS snapshotJson";

    @Select("SELECT " + COLS + " FROM tempo_supply WHERE user_id=#{user} AND deleted=0 ORDER BY id DESC")
    List<SupplyRow> list(@Param("user") Long user);

    @Select("SELECT id FROM tempo_supply WHERE user_id = #{user} AND task_id = #{task} AND deleted = 0 LIMIT 1")
    Long linked(@Param("user") Long user, @Param("task") Long task);

    @Select("SELECT " + COLS + " FROM tempo_supply WHERE user_id=#{user} AND id=#{id} AND deleted=0")
    SupplyRow find(@Param("user") Long user, @Param("id") Long id);

    @Select("SELECT " + COLS + " FROM tempo_supply WHERE user_id=#{user} AND id=#{id} AND deleted=0 FOR UPDATE")
    SupplyRow lock(@Param("user") Long user, @Param("id") Long id);

    @Insert("INSERT INTO tempo_supply(user_id, task_id, title, form, category_code, category_label, place_code, place_label, config_json, attrs_json, note, cover) VALUES (#{userId}, #{taskId}, #{title}, #{form}, #{categoryCode}, #{categoryLabel}, #{placeCode}, #{placeLabel}, #{configJson}, #{attrsJson}, #{note}, #{cover})")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insert(SupplyRow row);

    @Update("UPDATE tempo_supply SET task_id = #{taskId}, paused = #{paused} WHERE id = #{id} AND user_id = #{userId} AND deleted = 0")
    int updateState(SupplyRow row);

    @Select("SELECT " + LOGS + " FROM tempo_supply_log WHERE user_id=#{user} AND supply_id=#{id} ORDER BY local_date DESC,id DESC")
    List<SupplyLogRow> logs(@Param("user") Long user, @Param("id") Long id);

    @Select("SELECT " + LOGS + " FROM tempo_supply_log WHERE user_id=#{user} AND local_date BETWEEN #{start} AND #{end} ORDER BY happen_at DESC,id DESC")
    List<SupplyLogRow> range(@Param("user") Long user, @Param("start") String start, @Param("end") String end);

    @Insert("INSERT INTO tempo_supply_log(user_id, supply_id, kind, local_date, happen_at, qty, amount, channel, snapshot_json) VALUES (#{userId}, #{supplyId}, #{kind}, #{localDate}, #{happenAt}, #{qty}, #{amount}, #{channel}, #{snapshotJson})")
    int insertLog(SupplyLogRow row);
}
