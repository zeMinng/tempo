package com.ruoyi.web.controller.system;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.common.annotation.Log;
import com.ruoyi.common.core.controller.BaseController;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.enums.BusinessType;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.system.domain.TreeDictType;
import com.ruoyi.system.service.ITreeDictService;

@RestController
@RequestMapping("/system/treeDict")
public class TreeDictController extends BaseController
{
    @Autowired private ITreeDictService service;

    @PreAuthorize("@ss.hasPermi('system:treeDict:list')")
    @GetMapping("/types")
    public AjaxResult types(TreeDictType query) { return success(service.selectTypes(query)); }

    @PreAuthorize("@ss.hasPermi('system:treeDict:query')")
    @GetMapping("/tree/{dictType}")
    public AjaxResult tree(@PathVariable String dictType) { return success(service.selectNodes(dictType)); }

    @PreAuthorize("@ss.hasPermi('system:treeDict:query')")
    @GetMapping("/node/{id}")
    public AjaxResult node(@PathVariable Long id) { return success(service.selectNodeById(id)); }

    @PreAuthorize("@ss.hasPermi('system:treeDict:add')")
    @Log(title = "树形字典类型", businessType = BusinessType.INSERT)
    @PostMapping("/type")
    public AjaxResult addType(@Validated @RequestBody TreeDictType type) { type.setCreateBy(getUsername()); return toAjax(service.insertType(type)); }

    @PreAuthorize("@ss.hasPermi('system:treeDict:edit')")
    @Log(title = "树形字典类型", businessType = BusinessType.UPDATE)
    @PutMapping("/type")
    public AjaxResult editType(@Validated @RequestBody TreeDictType type) { type.setUpdateBy(getUsername()); return toAjax(service.updateType(type)); }

    @PreAuthorize("@ss.hasPermi('system:treeDict:remove')")
    @Log(title = "树形字典类型", businessType = BusinessType.DELETE)
    @DeleteMapping("/type/{ids}")
    public AjaxResult removeTypes(@PathVariable Long[] ids) { service.deleteTypes(ids); return success(); }

    @PreAuthorize("@ss.hasPermi('system:treeDict:add')")
    @Log(title = "树形字典节点", businessType = BusinessType.INSERT)
    @PostMapping("/node")
    public AjaxResult addNode(@Validated @RequestBody TreeDictData data) { data.setCreateBy(getUsername()); return toAjax(service.insertNode(data)); }

    @PreAuthorize("@ss.hasPermi('system:treeDict:edit')")
    @Log(title = "树形字典节点", businessType = BusinessType.UPDATE)
    @PutMapping("/node")
    public AjaxResult editNode(@Validated @RequestBody TreeDictData data) { data.setUpdateBy(getUsername()); return toAjax(service.updateNode(data)); }

    @PreAuthorize("@ss.hasPermi('system:treeDict:remove')")
    @Log(title = "树形字典节点", businessType = BusinessType.DELETE)
    @DeleteMapping("/node/{ids}")
    public AjaxResult removeNodes(@PathVariable Long[] ids) { service.deleteNodes(ids); return success(); }
}
