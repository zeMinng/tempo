package com.ruoyi.app.service.task.impl;

import java.math.BigDecimal;
import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import com.ruoyi.app.dto.task.TaskRow;
import com.ruoyi.app.dto.task.TaskLogRow;
import com.ruoyi.app.mapper.TaskMapper;
import com.ruoyi.app.mapper.SupplyMapper;
import com.ruoyi.app.service.task.TaskService;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.system.service.ITreeDictService;

@Service
public class TaskServiceImpl implements TaskService {
    private final TaskMapper mapper;
    private final SupplyMapper supplies;
    private final ObjectMapper json;
    private final ITreeDictService treeDict;
    private static final Set<String> TYPES = Set.of("cycle", "frequency", "total", "remind", "once");
    private static final TypeReference<Map<String, Object>> MAP = new TypeReference<>() {
    };
    private static final TypeReference<List<Map<String, Object>>> FIELDS = new TypeReference<>() {
    };

    public TaskServiceImpl(TaskMapper mapper, SupplyMapper supplies, ObjectMapper json, ITreeDictService treeDict) {
        this.mapper = mapper;
        this.supplies = supplies;
        this.json = json;
        this.treeDict = treeDict;
    }

    private String encode(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (Exception e) {
            throw new ServiceException("事项数据格式错误");
        }
    }

    private Map<String, Object> decode(String value) {
        try {
            return json.readValue(value, MAP);
        } catch (Exception e) {
            throw new ServiceException("事项数据格式错误");
        }
    }

    private List<Map<String, Object>> fields(String value) {
        try {
            return json.readValue(value, FIELDS);
        } catch (Exception e) {
            throw new ServiceException("字段数据格式错误");
        }
    }

    private String str(Object value) {
        return value == null ? "" : value.toString().trim();
    }

    private String limit(Object value, int max) {
        String s = str(value);
        if (s.length() > max) throw new ServiceException("输入内容过长");
        return s;
    }

    private LocalDate date(Object value, boolean required) {
        String s = str(value);
        if (s.isEmpty() && !required) return null;
        try {
            return LocalDate.parse(s);
        } catch (Exception e) {
            throw new ServiceException("请选择有效日期");
        }
    }

    private BigDecimal positive(Object value) {
        try {
            BigDecimal n = new BigDecimal(str(value));
            if (n.signum() <= 0 || n.precision() > 14 || n.scale() > 4) throw new NumberFormatException();
            return n;
        } catch (Exception e) {
            throw new ServiceException("请输入有效的正数");
        }
    }

    private int days(Object value) {
        try {
            int n = Integer.parseInt(str(value));
            if (n < 1 || n > 36500) throw new NumberFormatException();
            return n;
        } catch (Exception e) {
            throw new ServiceException("请输入有效的整数");
        }
    }

    private List<Map<String, Object>> cleanFields(Object raw) {
        if (raw == null) return List.of();
        if (!(raw instanceof List<?> list) || list.size() > 50) throw new ServiceException("字段数量超出范围");
        List<Map<String, Object>> out = new ArrayList<>();
        for (Object entry : list) {
            if (!(entry instanceof Map<?, ?> f)) throw new ServiceException("字段格式错误");
            String label = limit(f.get("label"), 80), value = limit(f.get("value"), 500), unit = limit(f.get("unit"), 30);
            if (label.isEmpty() && value.isEmpty()) continue;
            if (label.isEmpty()) throw new ServiceException("请填写字段名称");
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("label", label);
            row.put("value", value);
            if (!unit.isEmpty()) row.put("unit", unit);
            out.add(row);
        }
        return out;
    }

    private String categoryLabel(String code) {
        if (code.isEmpty()) return "";
        List<TreeDictData> roots = treeDict.selectNodeTree("tempo_profile_category");
        if (roots != null) for (TreeDictData root : roots) {
            if (!"0".equals(root.getStatus())) continue;
            if (code.equals(root.getDictValue())) return root.getDictLabel();
            if (root.getChildren() != null) for (TreeDictData child : root.getChildren()) {
                if ("0".equals(child.getStatus()) && code.equals(child.getDictValue()))
                    return root.getDictLabel() + " › " + child.getDictLabel();
            }
        }
        throw new ServiceException("请选择有效的事项类别");
    }

    private TaskRow require(Long user, Long id, boolean lock) {
        TaskRow row = lock ? mapper.lock(user, id) : mapper.find(user, id);
        if (row == null) throw new ServiceException("事项不存在或已删除");
        return row;
    }

    @Override
    @Transactional
    public Map<String, Object> save(Long user, Long id, Map<String, Object> body) {
        TaskRow row = id == null ? new TaskRow() : require(user, id, true);
        String type = str(body.get("type")), title = limit(body.get("title"), 80);
        if (!TYPES.contains(type) || title.isEmpty()) throw new ServiceException("请填写事项名称和类型");
        if (id != null && !row.type.equals(type)) throw new ServiceException("已创建事项不能修改类型");
        Map<String, Object> rule = new LinkedHashMap<>();
        switch (type) {
            case "cycle" -> {
                rule.put("cycleDays", days(body.get("cycleDays")));
                String first = str(body.get("firstDate"));
                rule.put("firstDate", first.isEmpty() ? (id == null ? LocalDate.now().toString() : decode(row.ruleJson).get("firstDate")) : date(first, true).toString());
            }
            case "frequency" -> {
                String period = str(body.get("quotaPeriod"));
                if (!Set.of("今天", "本周", "本月").contains(period)) throw new ServiceException("请选择周期");
                int target = days(body.get("quotaTarget"));
                if (target > 100) throw new ServiceException("每轮次数不能超过100");
                rule.put("quotaPeriod", period);
                rule.put("quotaTarget", target);
            }
            case "total" -> {
                rule.put("totalTarget", positive(body.get("totalTarget")));
                rule.put("totalUnit", limit(body.get("totalUnit"), 30));
            }
            case "once" -> rule.put("deadline", date(body.get("deadline"), true).toString());
            case "remind" -> {
                LocalDate d = date(body.get("remindDate"), false);
                rule.put("remindDate", d == null ? LocalDate.now().toString() : d.toString());
                String time = str(body.get("remindTime"));
                try {
                    rule.put("remindTime", time.isEmpty() ? "09:00" : LocalTime.parse(time).toString());
                } catch (Exception e) {
                    throw new ServiceException("请选择有效时间");
                }
            }
        }
        row.userId = user;
        row.title = title;
        row.type = type;
        row.categoryCode = limit(body.get("categoryCode"), 100);
        row.categoryLabel = categoryLabel(row.categoryCode);
        row.note = limit(body.get("note"), 1000);
        row.cover = limit(body.get("cover"), 255);
        row.ruleJson = encode(rule);
        row.fieldsJson = encode(cleanFields(body.get("fields")));
        if (id == null) mapper.insert(row);
        else mapper.update(row);
        return view(require(user, row.id, false), mapper.logs(user, row.id));
    }

    @Override
    public List<Map<String, Object>> list(Long user) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (TaskRow row : mapper.list(user)) out.add(view(row, mapper.logs(user, row.id)));
        return out;
    }

    @Override
    public Map<String, Object> detail(Long user, Long id) {
        return view(require(user, id, false), mapper.logs(user, id));
    }

    private Map<String, Object> view(TaskRow row, List<TaskLogRow> logs) {
        Map<String, Object> rule = decode(row.ruleJson), v = new LinkedHashMap<>();
        v.putAll(rule);
        Long supplyId = supplies.linked(row.userId, row.id);
        if (supplyId != null) v.put("supplyId", supplyId.toString());
        LocalDate today = LocalDate.now();
        TaskLogRow last = logs.isEmpty() ? null : logs.get(0);
        v.put("id", row.id.toString());
        v.put("title", row.title);
        v.put("type", row.type);
        v.put("categoryCode", row.categoryCode);
        v.put("category", row.categoryLabel);
        v.put("note", row.note);
        v.put("cover", row.cover);
        v.put("fields", fields(row.fieldsJson));
        v.put("paused", row.pausedAt != null);
        v.put("createdAt", row.createTime.toLocalDate().toString());
        TaskLogRow lastDone = logs.stream().filter(l -> l.kind.equals("done")).findFirst().orElse(null);
        if (lastDone != null) v.put("lastDone", lastDone.localDate.toString());
        if (last != null) {
            v.put("lastLog", Map.of("at", last.happenAt.toString(), "fields", fields(last.fieldsJson)));
        }
        TaskLogRow todayLog = logs.stream().filter(l -> l.localDate.equals(today) && l.kind.equals("done")).findFirst().orElse(null);
        if (todayLog != null) v.put("doneAt", todayLog.happenAt.toLocalTime().toString().substring(0, 5));
        boolean finished = (row.type.equals("once") || row.type.equals("remind")) && last != null && last.kind.equals("done");
        v.put("completed", finished);
        switch (row.type) {
            case "cycle" -> {
                int span = days(rule.get("cycleDays"));
                LocalDate first = date(rule.get("firstDate"), true);
                LocalDate due = last == null ? first.plusDays(span) : last.localDate.plusDays(span);
                v.put("firstDate", first.toString());
                v.put("totalDays", span);
                v.put("cycle", "每 " + span + " 天");
                v.put("cycleLabel", "每 " + span + " 天");
                due(v, due, today);
            }
            case "frequency" -> {
                String period = str(rule.get("quotaPeriod"));
                LocalDate start = period.equals("今天") ? today : period.equals("本周")
                        ? today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)) : today.withDayOfMonth(1);
                LocalDate end = period.equals("今天") ? today : period.equals("本周") ? start.plusDays(6) : start.with(TemporalAdjusters.lastDayOfMonth());
                long count = logs.stream().filter(l -> l.kind.equals("done") && !l.localDate.isBefore(start) && !l.localDate.isAfter(end)).count();
                int target = days(rule.get("quotaTarget"));
                v.put("quota", Map.of("done", count, "target", target, "period", period, "resetAt", end.toString()));
                v.put("periodStart", start.toString());
                v.put("periodEnd", end.toString());
                v.put("cycleLabel", count + "/" + target + " 次");
            }
            case "total" -> {
                BigDecimal value = logs.stream().filter(l -> l.kind.equals("done") && l.valueDelta != null)
                        .map(l -> l.valueDelta).reduce(BigDecimal.ZERO, BigDecimal::add);
                v.put("progress", Map.of("value", value, "target", rule.get("totalTarget"), "unit", str(rule.get("totalUnit"))));
                v.put("cycleLabel", value + "/" + rule.get("totalTarget") + " " + str(rule.get("totalUnit")));
            }
            case "once" -> {
                LocalDate deadline = date(rule.get("deadline"), true);
                v.put("periodEnd", deadline.toString());
                due(v, deadline, today);
                v.put("cycleLabel", "一次性");
            }
            case "remind" -> {
                LocalDate d = date(rule.get("remindDate"), true);
                v.put("remind", d + " " + str(rule.get("remindTime")));
                v.put("cycleLabel", v.get("remind"));
                due(v, d, today);
            }
        }
        v.put("stateLabel", finished ? "已完成" : row.pausedAt != null ? "已暂停" : state(v));
        return v;
    }

    private void due(Map<String, Object> v, LocalDate due, LocalDate today) {
        v.put("nextDue", due.toString());
        v.put("daysLeft", java.time.temporal.ChronoUnit.DAYS.between(today, due));
    }

    private String state(Map<String, Object> v) {
        if (v.get("daysLeft") instanceof Number n) {
            long d = n.longValue();
            return d < 0 ? "逾期 " + -d + " 天" : d == 0 ? "今天到期" : "还剩 " + d + " 天";
        }
        return str(v.get("cycleLabel"));
    }

    @Override
    @Transactional
    public Map<String, Object> log(Long user, Long id, Map<String, Object> body) {
        TaskRow row = require(user, id, true);
        String key = limit(body.get("requestId"), 80), kind = str(body.get("kind"));
        if (key.isEmpty() || !Set.of("done", "skipped").contains(kind)) throw new ServiceException("记录参数错误");
        TaskLogRow existing = mapper.byRequest(user, key);
        if (existing != null) {
            if (!existing.taskId.equals(id)) throw new ServiceException("记录请求已使用");
            return detail(user, id);
        }
        if (row.pausedAt != null) throw new ServiceException("请先恢复事项");
        List<TaskLogRow> logs = mapper.logs(user, id);
        if ((row.type.equals("once") || row.type.equals("remind")) && !logs.isEmpty())
            throw new ServiceException("事项已完成");
        if (kind.equals("skipped") && !row.type.equals("cycle")) throw new ServiceException("仅周期事项支持跳过");
        TaskLogRow log = new TaskLogRow();
        log.userId = user;
        log.taskId = id;
        log.kind = kind;
        log.happenAt = LocalDateTime.now();
        log.localDate = log.happenAt.toLocalDate();
        log.requestId = key;
        if (kind.equals("done") && row.type.equals("total"))
            log.valueDelta = positive(body.getOrDefault("valueDelta", 1));
        List<Map<String, Object>> f = kind.equals("done") ? cleanFields(body.get("fields")) : List.of();
        log.fieldsJson = encode(f);
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("title", row.title);
        snapshot.put("type", row.type);
        snapshot.put("category", row.categoryLabel);
        snapshot.put("fieldDefinitions", fields(row.fieldsJson));
        log.snapshotJson = encode(snapshot);
        mapper.insertLog(log);
        return detail(user, id);
    }

    @Override
    @Transactional
    public Map<String, Object> pause(Long user, Long id, boolean paused) {
        TaskRow row = require(user, id, true);
        if (paused && row.pausedAt == null) mapper.pause(user, id, LocalDateTime.now());
        if (!paused && row.pausedAt != null) mapper.pause(user, id, null);
        return detail(user, id);
    }

    @Override
    @Transactional
    public void delete(Long user, Long id) {
        require(user, id, true);
        mapper.delete(user, id);
    }

    @Override
    public List<Map<String, Object>> records(Long user, String start, String end) {
        LocalDate a = date(start, true), b = date(end, true);
        if (b.isBefore(a) || java.time.temporal.ChronoUnit.DAYS.between(a, b) > 366)
            throw new ServiceException("日期范围无效");
        List<Map<String, Object>> out = new ArrayList<>();
        for (TaskLogRow log : mapper.range(user, a.toString(), b.toString())) {
            if (supplies.linked(user, log.taskId) != null) continue;
            Map<String, Object> s = decode(log.snapshotJson), r = new LinkedHashMap<>();
            r.put("id", log.id.toString());
            r.put("date", log.localDate.toString());
            r.put("time", log.happenAt.toLocalTime().toString().substring(0, 5));
            r.put("title", s.get("title"));
            r.put("type", s.get("type"));
            r.put("category", s.get("category"));
            r.put("status", log.kind);
            r.put("fields", fields(log.fieldsJson));
            out.add(r);
        }
        return out;
    }
}
