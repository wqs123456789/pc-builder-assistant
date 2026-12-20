/**
 * app.js —— 页面交互逻辑
 * 依赖 data.js 暴露的 window.DataStore
 */
(function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };
  const ds = window.DataStore;
  const CATEGORIES = ds.CATEGORIES;
  const PREF_KEY = 'pc-builder-assistant.prefs.v1';

  let parts = [];
  let deleteId = null;
  let currentPlan = null;

  // ---------- 工具函数 ----------

  // 金额格式化：¥1,234.00
  function money(n) {
    const v = Number(n) || 0;
    return '¥' + v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // HTML 转义，防止用户输入破坏页面
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // 分类标签
  function catBadge(cat) {
    return '<span class="cat-badge">' + esc(cat || '其他') + '</span>';
  }

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 2400);
  }

  // ---------- 分类下拉 ----------

  function fillCategorySelects() {
    const options = CATEGORIES.map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join('');
    $('fCategory').innerHTML = options;
    $('categoryFilter').innerHTML = '<option value="">全部分类</option>' + options;
  }

  // ---------- 偏好保存 ----------

  function savePrefs() {
    try {
      if (globalThis.localStorage) {
        globalThis.localStorage.setItem(PREF_KEY, JSON.stringify({
          budget: $('budgetInput').value,
          mode: $('priceModeSelect').value,
          monitor: $('includeMonitor').checked
        }));
      }
    } catch (e) { /* ignore */ }
  }

  function loadPrefs() {
    try {
      const raw = globalThis.localStorage && globalThis.localStorage.getItem(PREF_KEY);
      if (!raw) return;
      const o = JSON.parse(raw);
      if (o.budget) $('budgetInput').value = o.budget;
      if (o.mode) $('priceModeSelect').value = o.mode;
      if (typeof o.monitor === 'boolean') $('includeMonitor').checked = o.monitor;
    } catch (e) { /* ignore */ }
  }

  // ---------- 核心渲染 ----------

  function currentList() {
    const kw = ($('searchInput').value || '').trim().toLowerCase();
    const cat = $('categoryFilter').value;
    let list = parts.slice();

    if (cat) {
      list = list.filter(function (p) { return (p.category || '其他') === cat; });
    }
    if (kw) {
      list = list.filter(function (p) {
        return (p.name + ' ' + p.model + ' ' + (p.category || '')).toLowerCase().indexOf(kw) !== -1;
      });
    }

    const sort = $('sortSelect').value;
    const diff = function (p) { return (Number(p.newPrice) || 0) - (Number(p.usedPrice) || 0); };
    if (sort === 'save-desc') list.sort(function (a, b) { return diff(b) - diff(a); });
    else if (sort === 'new-asc') list.sort(function (a, b) { return a.newPrice - b.newPrice; });
    else if (sort === 'used-asc') list.sort(function (a, b) { return a.usedPrice - b.usedPrice; });
    else if (sort === 'name-asc') list.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });

    return list;
  }

  function renderTable() {
    const list = currentList();
    const body = $('partsBody');
    $('emptyState').hidden = list.length !== 0;

    body.innerHTML = list.map(function (p) {
      const np = Number(p.newPrice) || 0;
      const up = Number(p.usedPrice) || 0;
      const d = np - up;
      const pct = np > 0 ? Math.round((d / np) * 100) : 0;
      const dClass = d >= 0 ? 'pos' : 'neg';
      const pctText = d >= 0 ? '省 ' + pct + '%' : '贵 ' + Math.abs(pct) + '%';
      return '<tr data-id="' + esc(p.id) + '">' +
        '<td>' + catBadge(p.category) + '</td>' +
        '<td class="name-cell">' + esc(p.name) + '</td>' +
        '<td class="model-cell">' + esc(p.model) + '</td>' +
        '<td class="num">' + money(np) + '</td>' +
        '<td class="num">' + money(up) + '</td>' +
        '<td class="num ' + dClass + '">' + (d >= 0 ? '-' : '+') + money(Math.abs(d)).slice(1) + '</td>' +
        '<td class="num"><span class="tag ' + dClass + '">' + pctText + '</span></td>' +
        '<td class="ops">' +
          '<button class="link-btn edit" type="button">编辑</button>' +
          '<button class="link-btn del" type="button">删除</button>' +
        '</td>' +
      '</tr>';
    }).join('');
  }

  function renderStats() {
    let np = 0, up = 0;
    parts.forEach(function (p) {
      np += Number(p.newPrice) || 0;
      up += Number(p.usedPrice) || 0;
    });
    const save = np - up;
    const pct = np > 0 ? Math.round((save / np) * 100) : 0;
    $('statCount').textContent = parts.length;
    $('statNew').textContent = money(np);
    $('statUsed').textContent = money(up);
    $('statSave').textContent = money(save);
    $('statSavePct').textContent = '比新品省 ' + pct + '%';
  }

  function render() {
    $('sourceBadge').textContent = '数据源：' + ds.sourceName();
    renderTable();
    renderStats();
  }

  function persist() {
    return ds.saveParts(parts);
  }

  // ---------- 弹窗 ----------

  function openModal() {
    $('modal').hidden = false;
    setTimeout(function () { $('fName').focus(); }, 30);
  }

  function closeModal() {
    $('modal').hidden = true;
  }

  function openPartForm(id) {
    $('formError').hidden = true;
    if (id) {
      const p = parts.find(function (x) { return x.id === id; });
      if (!p) return;
      $('modalTitle').textContent = '编辑配件';
      $('editId').value = p.id;
      $('fCategory').value = p.category || '其他';
      $('fName').value = p.name;
      $('fModel').value = p.model;
      $('fNew').value = p.newPrice;
      $('fUsed').value = p.usedPrice;
    } else {
      $('modalTitle').textContent = '添加配件';
      $('editId').value = '';
      $('fCategory').value = '其他';
      $('fName').value = '';
      $('fModel').value = '';
      $('fNew').value = '';
      $('fUsed').value = '';
    }
    openModal();
  }

  function submitForm(e) {
    e.preventDefault();
    const category = $('fCategory').value || '其他';
    const name = $('fName').value.trim();
    const model = $('fModel').value.trim();
    const np = parseFloat($('fNew').value);
    const up = parseFloat($('fUsed').value);
    const err = $('formError');

    if (!name || !model || isNaN(np) || isNaN(up) || np < 0 || up < 0) {
      err.textContent = '请填写完整信息，价格需为非负数字。';
      err.hidden = false;
      return;
    }

    const editId = $('editId').value;
    if (editId) {
      const p = parts.find(function (x) { return x.id === editId; });
      if (p) {
        p.category = category; p.name = name; p.model = model; p.newPrice = np; p.usedPrice = up;
      }
      toast('已保存修改');
    } else {
      parts.push({ id: ds.uid(), category: category, name: name, model: model, newPrice: np, usedPrice: up });
      toast('已添加配件');
    }
    closeModal();
    render();
    persist();
  }

  function openConfirm(id) {
    deleteId = id;
    const p = parts.find(function (x) { return x.id === id; });
    $('confirmText').textContent = '确定要删除「' + (p ? p.name + ' · ' + p.model : '这条配件') + '」吗？';
    $('confirmModal').hidden = false;
  }

  function closeConfirm() {
    $('confirmModal').hidden = true;
    deleteId = null;
  }

  // ---------- 智能装机方案 ----------

  function buildPlan() {
    const budget = parseInt($('budgetInput').value, 10);
    if (!budget || budget < 500) {
      toast('请输入至少 500 元的预算');
      return;
    }
    const plan = ds.recommendBuild(budget, $('priceModeSelect').value, $('includeMonitor').checked);
    if (!plan) {
      toast('预算不足以配齐一套基础主机，请调高预算');
      return;
    }
    currentPlan = plan;
    renderPlan(plan);
    savePrefs();
    toast('已生成装机方案');
  }

  function renderPlan(plan) {
    $('builderResult').hidden = false;
    $('resultCost').textContent = money(plan.cost);
    $('resultRemain').textContent = money(plan.budget - plan.cost);
    $('resultScore').textContent = Number(plan.score).toFixed(1);
    $('resultSave').textContent = money(plan.saved);

    const used = plan.priceMode === 'usedPrice';
    $('resultBody').innerHTML = plan.parts.map(function (p) {
      const adopted = used ? p.usedPrice : p.newPrice;
      return '<tr>' +
        '<td>' + catBadge(p.category) + '</td>' +
        '<td class="model-cell">' + esc(p.model) + '</td>' +
        '<td class="num">' + money(p.newPrice) + '</td>' +
        '<td class="num">' + money(p.usedPrice) + '</td>' +
        '<td class="num"><strong>' + money(adopted) + '</strong></td>' +
        '<td class="num">' + Number(p.score).toFixed(0) + '</td>' +
      '</tr>';
    }).join('');

    // 提示：必备件是否齐全 + 预算剩余
    const warns = [];
    const missing = ds.REQUIRED.filter(function (c) {
      return !plan.parts.some(function (p) { return p.category === c; });
    });
    if (missing.length) warns.push('预算偏低，未纳入：' + missing.join('、'));
    if (plan.budget - plan.cost > 500) {
      warns.push('剩余 ' + money(plan.budget - plan.cost) + ' 未使用（候选库中已无可升级的更高档配件）');
    }
    $('resultWarn').hidden = warns.length === 0;
    $('resultWarn').textContent = warns.join('；');

    $('resultNotes').innerHTML = plan.notes.map(function (n) {
      return '<span class="note-chip">✓ ' + esc(n) + '</span>';
    }).join('');
    $('resultTip').textContent = '共 ' + plan.parts.length + ' 件配件，采用' + (used ? '二手' : '新品') + '价';
  }

  function importPlan() {
    if (!currentPlan) return;
    let added = 0;
    currentPlan.parts.forEach(function (item) {
      const dup = parts.some(function (p) {
        return p.model === item.model && p.category === item.category;
      });
      if (dup) return;
      parts.push({
        id: ds.uid(),
        category: item.category,
        name: item.category,
        model: item.model,
        newPrice: item.newPrice,
        usedPrice: item.usedPrice
      });
      added++;
    });
    render();
    persist();
    toast(added ? ('已加入 ' + added + ' 件配件到清单') : '方案中的配件都已在清单里');
  }

  // ---------- 导入导出 ----------

  function exportJson() {
    const data = JSON.stringify({
      exportedAt: new Date().toISOString(),
      count: parts.length,
      parts: parts
    }, null, 2);
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pc-builder-parts.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('已导出 ' + parts.length + ' 条配件');
  }

  function importJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const obj = JSON.parse(e.target.result);
        const arr = Array.isArray(obj) ? obj : obj.parts;
        if (!Array.isArray(arr)) throw new Error('格式不正确');
        const clean = arr.filter(function (p) {
          return p && p.name && p.model && !isNaN(Number(p.newPrice)) && !isNaN(Number(p.usedPrice));
        }).map(function (p) {
          return {
            id: p.id || ds.uid(),
            category: ds.normalize(p).category,
            name: String(p.name),
            model: String(p.model),
            newPrice: Number(p.newPrice),
            usedPrice: Number(p.usedPrice)
          };
        });
        if (!clean.length) throw new Error('没有有效数据');
        parts = clean;
        render();
        persist();
        toast('已导入 ' + clean.length + ' 条配件');
      } catch (err) {
        toast('导入失败：' + err.message);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ---------- 事件绑定 ----------

  function bindEvents() {
    $('addBtn').addEventListener('click', function () { openPartForm(null); });
    $('emptyAddBtn').addEventListener('click', function () { openPartForm(null); });

    $('partForm').addEventListener('submit', submitForm);

    $('modal').addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) closeModal();
    });

    $('confirmModal').addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-confirm-close')) closeConfirm();
    });

    $('confirmDelBtn').addEventListener('click', function () {
      if (deleteId) {
        parts = parts.filter(function (p) { return p.id !== deleteId; });
        render();
        persist();
        toast('已删除');
      }
      closeConfirm();
    });

    $('partsBody').addEventListener('click', function (e) {
      const tr = e.target.closest('tr');
      if (!tr) return;
      const id = tr.getAttribute('data-id');
      if (e.target.classList.contains('edit')) openPartForm(id);
      else if (e.target.classList.contains('del')) openConfirm(id);
    });

    $('searchInput').addEventListener('input', renderTable);
    $('sortSelect').addEventListener('change', renderTable);
    $('categoryFilter').addEventListener('change', renderTable);

    $('resetBtn').addEventListener('click', function () {
      ds.resetParts().then(function (fresh) {
        parts = (Array.isArray(fresh) ? fresh : []).map(ds.normalize);
        $('searchInput').value = '';
        $('sortSelect').value = 'default';
        $('categoryFilter').value = '';
        render();
        toast('已恢复示例数据');
      });
    });

    $('exportBtn').addEventListener('click', exportJson);
    $('importBtn').addEventListener('click', function () { $('importFile').click(); });
    $('importFile').addEventListener('change', function (e) {
      importJson(e.target.files[0]);
      e.target.value = '';
    });

    $('buildBtn').addEventListener('click', buildPlan);
    $('importPlanBtn').addEventListener('click', importPlan);
    $('budgetInput').addEventListener('change', savePrefs);
    $('priceModeSelect').addEventListener('change', savePrefs);
    $('includeMonitor').addEventListener('change', savePrefs);
    $('budgetInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') buildPlan();
    });

    $('noticeClose').addEventListener('click', function () {
      $('notice').hidden = true;
    });

    $('themeBtn').addEventListener('click', function () {
      const cur = document.documentElement.getAttribute('data-theme');
      document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeModal(); closeConfirm(); }
    });
  }

  // ---------- 初始化 ----------

  function init() {
    fillCategorySelects();
    loadPrefs();
    bindEvents();
    ds.loadParts().then(function (list) {
      parts = (Array.isArray(list) ? list : []).map(ds.normalize);
      render();
    });
  }

  init();
})();
