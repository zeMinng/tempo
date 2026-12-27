package com.ruoyi.app.service.supply;

import java.util.*;
import java.time.*;
import java.math.BigDecimal;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import com.ruoyi.app.dto.task.TaskRow;
import com.ruoyi.app.dto.supply.SupplyRow;
import com.ruoyi.app.dto.supply.SupplyLogRow;
import com.ruoyi.app.mapper.SupplyMapper;
import com.ruoyi.app.service.task.TaskService;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.common.core.domain.entity.SysDictData;
import com.ruoyi.system.service.ITreeDictService;
import com.ruoyi.system.service.ISysDictTypeService;

@Service
public class SupplyService {
    private final SupplyMapper mapper;
    private final TaskService tasks;
    private final ObjectMapper json;
    private final ITreeDictService trees;
    private final ISysDictTypeService dict;
    private static final TypeReference<Map<String, Object>> MAP = new TypeReference<>() {
    };

    public SupplyService(SupplyMapper mapper, TaskService tasks, ObjectMapper json, ITreeDictService trees, ISysDictTypeService dict) {
        this.mapper = mapper;
        this.tasks = tasks;
        this.json = json;
        this.trees = trees;
        this.dict = dict;
    }

    private String str(Object value) {
        return value == null ? "" : value.toString().trim();
    }

    private String text(Object value, int max) {
        String s = str(value);
        if (s.length() > max) throw new ServiceException("输入内容过长");
        return s;
    }

    private String encode(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (Exception e) {
            throw new ServiceException("物件数据格式错误");
        }
    }

    private Map<String, Object> decode(String value) {
        try {
            return json.readValue(value, MAP);
        } catch (Exception e) {
            throw new ServiceException("物件数据格式错误");
        }
    }

    private int number(Object value, int min, int max) {
        try {
            int n = Integer.parseInt(str(value));
            if (n < min || n > max) throw new NumberFormatException();
            return n;
        } catch (Exception e) {
            throw new ServiceException("数量超出范围");
        }
    }

    private LocalDate date(Object value) {
        if (str(value).isEmpty()) return LocalDate.now();
        try {
            LocalDate d = LocalDate.parse(str(value));
            if (d.isAfter(LocalDate.now())) throw new IllegalArgumentException();
            return d;
        } catch (Exception e) {
            throw new ServiceException("请选择有效的发生日期");
        }
    }

    private BigDecimal amount(Object value) {
        if (str(value).isEmpty()) return null;
        try {
            BigDecimal n = new BigDecimal(str(value));
            if (n.signum() < 0 || n.precision() > 14 || n.scale() > 4) throw new NumberFormatException();
            return n;
        } catch (Exception e) {
            throw new ServiceException("金额无效");
        }
    }

    private String category(String code) {
        if (code.isEmpty()) return "";
        List<TreeDictData> roots = trees.selectNodeTree("tempo_profile_category");
        if (roots != null) for (TreeDictData root : roots) {
            if (!"0".equals(root.getStatus())) continue;
            if (code.equals(root.getDictValue())) return root.getDictLabel();
            if (root.getChildren() != null) for (TreeDictData child : root.getChildren())
                if ("0".equals(child.getStatus()) && code.equals(child.getDictValue()))
                    return root.getDictLabel() + " › " + child.getDictLabel();
        }
        throw new ServiceException("请选择有效类别");
    }

    private String place(String code) {
        if (code.isEmpty()) return "";
        List<SysDictData> rows = dict.selectDictDataByType("tempo_profile_place");
        if (rows != null) for (SysDictData row : rows)
            if ("0".equals(row.getStatus()) && code.equals(row.getDictValue())) return row.getDictLabel();
        throw new ServiceException("请选择有效位置");
    }

    private SupplyRow require(Long user, Long id, boolean lock) {
        SupplyRow row = lock ? mapper.lock(user, id) : mapper.find(user, id);
        if (row == null) throw new ServiceException("物件不存在或已删除");
        return row;
    }

    private void event(SupplyRow row, String kind, LocalDate date, BigDecimal amount, String channel) {
        SupplyLogRow log = new SupplyLogRow();
        log.userId = row.userId;
        log.supplyId = row.id;
        log.kind = kind;
        log.localDate = date;
        log.happenAt = date.atTime(LocalTime.now());
        log.qty = 1;
        log.amount = amount;
        log.channel = channel;
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("title", row.title);
        snapshot.put("category", row.categoryLabel);
        snapshot.put("form", row.form);
        log.snapshotJson = encode(snapshot);
        mapper.insertLog(log);
    }

    @Transactional
    public Map<String, Object> create(Long user, Map<String, Object> body) {
        SupplyRow row = new SupplyRow();
        row.userId = user;
        row.title = text(body.get("title"), 80);
        row.form = str(body.get("form"));
        if (row.title.isEmpty() || !Set.of("replace", "consume").contains(row.form))
            throw new ServiceException("物件信息无效");
        row.categoryCode = text(body.get("categoryCode"), 100);
        row.categoryLabel = category(row.categoryCode);
        row.placeCode = text(body.get("placeCode"), 100);
        row.placeLabel = place(row.placeCode);
        row.note = text(body.get("note"), 1000);
        row.cover = text(body.get("cover"), 255);
        Object attrs = body.getOrDefault("attrs", List.of());
        if (!(attrs instanceof List<?> list) || list.size() > 50) throw new ServiceException("参数格式错误");
        row.attrsJson = encode(attrs);
        LocalDate last = date(body.get("lastAt"));
        Map<String, Object> config = new LinkedHashMap<>();
        if (row.form.equals("replace")) {
            int span = number(body.get("replaceDays"), 1, 36500);
            config.put("spanDays", span);
            row.configJson = encode(config);
            mapper.insert(row);
            Map<String, Object> draft = new LinkedHashMap<>();
            draft.put("title", row.title);
            draft.put("type", "cycle");
            draft.put("cycleDays", span);
            draft.put("firstDate", last.toString());
            draft.put("categoryCode", row.categoryCode);
            Map<String, Object> item = tasks.save(user, null, draft);
            row.taskId = Long.valueOf(str(item.get("id")));
            mapper.updateState(row);
            event(row, "replace", last, null, "");
        } else {
            config.put("spanDays", number(body.get("daysPerUnit"), 1, 36500));
            config.put("initialStock", number(body.getOrDefault("stock", 0), 0, 100000));
            config.put("spec", text(body.get("spec"), 100));
            row.configJson = encode(config);
            mapper.insert(row);
            BigDecimal price = amount(body.get("price"));
            event(row, "purchase", last, price, text(body.get("channel"), 100));
            event(row, "open", last, null, "");
        }
        return view(row, mapper.logs(user, row.id));
    }

    public List<Map<String, Object>> list(Long user) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (SupplyRow row : mapper.list(user)) out.add(view(row, mapper.logs(user, row.id)));
        return out;
    }

    public Map<String, Object> detail(Long user, Long id) {
        return view(require(user, id, false), mapper.logs(user, id));
    }

    private Map<String, Object> view(SupplyRow row, List<SupplyLogRow> logs) {
        Map<String, Object> config = decode(row.configJson), v = new LinkedHashMap<>();
        int span = number(config.get("spanDays"), 1, 36500), stock = number(config.getOrDefault("initialStock", 0), 0, 100000);
        LocalDate anchor = null;
        SupplyLogRow purchase = null;
        List<SupplyLogRow> chronological = new ArrayList<>(logs);
        Collections.reverse(chronological);
        for (SupplyLogRow log : chronological) {
            switch (log.kind) {
                case "purchase" -> {
                    stock += log.qty;
                    purchase = log;
                }
                case "open" -> {
                    stock = Math.max(0, stock - log.qty);
                    anchor = log.localDate;
                }
                case "replace" -> anchor = log.localDate;
                case "finish", "discard" -> anchor = null;
            }
        }
        int used = anchor == null ? 0 : (int) Math.max(0, java.time.temporal.ChronoUnit.DAYS.between(anchor, LocalDate.now()));
        v.put("id", row.id.toString());
        v.put("title", row.title);
        v.put("form", row.form);
        v.put("categoryCode", row.categoryCode);
        v.put("category", row.categoryLabel);
        v.put("placeCode", row.placeCode);
        v.put("place", row.placeLabel);
        v.put("note", row.note);
        v.put("cover", row.cover);
        v.put("paused", row.paused);
        v.put("spanDays", span);
        v.put("usedDays", used);
        v.put("attrs", readAttrs(row.attrsJson));
        v.put("stock", stock);
        v.put("active", anchor != null);
        v.put("daysLeft", anchor == null ? 0 : span - used);
        v.put("lastAt", anchor == null ? "" : anchor.toString());
        v.put("spec", config.get("spec"));
        if (row.taskId != null) v.put("taskId", row.taskId.toString());
        if (purchase != null) {
            v.put("price", purchase.amount);
            v.put("channel", purchase.channel);
        }
        return v;
    }

    private Object readAttrs(String value) {
        try {
            return json.readValue(value, new TypeReference<List<Map<String, Object>>>() {
            });
        } catch (Exception e) {
            throw new ServiceException("参数格式错误");
        }
    }

    @Transactional
    public Map<String, Object> action(Long user, Long id, Map<String, Object> body) {
        SupplyRow row = require(user, id, true);
        String kind = str(body.get("kind"));
        if (row.paused) throw new ServiceException("请先恢复物件");
        Map<String, Object> current = view(row, mapper.logs(user, id));
        boolean active = Boolean.TRUE.equals(current.get("active"));
        if (row.form.equals("replace")) {
            if (!kind.equals("replace")) throw new ServiceException("动作无效");
            tasks.log(user, row.taskId, Map.of("kind", "done", "requestId", UUID.randomUUID().toString()));
        } else {
            if (!Set.of("purchase", "open", "finish", "discard", "note").contains(kind))
                throw new ServiceException("动作无效");
            if (kind.equals("open") && (active || ((Number) current.get("stock")).intValue() < 1))
                throw new ServiceException("暂无可开封库存");
            if ((kind.equals("finish") || kind.equals("discard")) && !active)
                throw new ServiceException("没有正在使用的物件");
        }
        event(row, kind, LocalDate.now(), amount(body.get("amount")), text(body.get("channel"), 100));
        return view(row, mapper.logs(user, id));
    }

    @Transactional
    public Map<String, Object> pause(Long user, Long id, boolean paused) {
        SupplyRow row = require(user, id, true);
        row.paused = paused;
        mapper.updateState(row);
        if (row.taskId != null) tasks.pause(user, row.taskId, paused);
        return view(row, mapper.logs(user, id));
    }

    public List<Map<String, Object>> records(Long user, String start, String end) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (SupplyLogRow log : mapper.range(user, start, end)) {
            Map<String, Object> snap = decode(log.snapshotJson), r = new LinkedHashMap<>();
            r.put("id", "supply-" + log.id);
            r.put("date", log.localDate.toString());
            r.put("time", log.happenAt.toLocalTime().toString().substring(0, 5));
            r.put("title", snap.get("title"));
            r.put("category", snap.get("category"));
            r.put("type", "replace".equals(snap.get("form")) ? "cycle" : "once");
            r.put("status", "done");
            r.put("fields", List.of());
            r.put("kind", log.kind);
            out.add(r);
        }
        return out;
    }
}
