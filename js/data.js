/**
 * data.js —— 数据层
 *
 * 设计目标：把“数据从哪来”和“页面怎么显示”分开。
 * 现在使用内置的示例数据（SAMPLE_DATA）+ 候选配件库（CATALOG）；将来若你有后端接口或授权数据服务，
 * 只需实现一个新的数据源对象（见下方 DataSource 说明）并调用 setDataSource() 即可，
 * 不需要改动页面和交互代码。
 */

(function (global) {
  'use strict';

  // 配件分类（顺序即展示顺序）
  const CATEGORIES = ['CPU', '主板', '内存', '显卡', '固态硬盘', '机箱', '电源', '显示器', '外设', '其他'];

  // 装机必备分类（推荐算法会为这些分类各选一件）
  const REQUIRED = ['CPU', '主板', '内存', '显卡', '固态硬盘', '机箱', '电源'];

  // 推荐算法中各分类的性能权重：核心部件优先，避免“钱花在机箱上、显卡用亮机卡”
  const WEIGHTS = {
    CPU: 1.6, '主板': 0.6, '内存': 0.9, '显卡': 1.8,
    '固态硬盘': 0.7, '机箱': 0.3, '电源': 0.4, '显示器': 0.5
  };

  // 内置示例数据：一套常见的入门装机配置
  // 字段：id, name(配件名), model(型号), newPrice(新品价), usedPrice(二手价), category(分类)
  const SAMPLE_DATA = [
    { id: 'p1', name: 'CPU',       category: 'CPU',       model: 'Intel i5-12400F 散片',  newPrice: 700,  usedPrice: 520 },
    { id: 'p2', name: '显卡',      category: '显卡',      model: 'RTX 4060 8G',           newPrice: 2200, usedPrice: 1650 },
    { id: 'p3', name: '主板',      category: '主板',      model: '华硕 PRIME B760M-K D4', newPrice: 650,  usedPrice: 460 },
    { id: 'p4', name: '内存',      category: '内存',      model: '金百达 16GB DDR4 3200', newPrice: 220,  usedPrice: 150 },
    { id: 'p5', name: '固态硬盘',  category: '固态硬盘',  model: '铠侠 SD10 1TB NVMe',    newPrice: 430,  usedPrice: 300 },
    { id: 'p6', name: '机箱',      category: '机箱',      model: '航嘉暗夜猎手5',          newPrice: 150,  usedPrice: 90  },
    { id: 'p7', name: '电源',      category: '电源',      model: '航嘉 WD500K 500W',      newPrice: 270,  usedPrice: 180 },
    { id: 'p8', name: '显示器',    category: '显示器',    model: 'AOC 24寸 1080P 75Hz',   newPrice: 600,  usedPrice: 420 }
  ];

  /**
   * 候选配件库：用于“按预算生成装机方案”。
   * 每件商品字段：
   *   category 分类 / model 型号 / newPrice 新品价 / usedPrice 二手价
   *   score 性能分(0-100，仅用于本应用的方案比较，不代表权威跑分)
   *   socket(CPU/主板接口) / memType(内存类型) / tdp(功耗W, CPU/显卡) / watt(电源额定功率W)
   *
   * 价格为演示用的参考值，均取整到 10 元，实际以下单页面为准。
   */
  const CATALOG = {
    CPU: [
      { model: 'Intel i3-12100F',        newPrice: 550,  usedPrice: 380,  score: 34, socket: 'LGA1700', tdp: 60 },
      { model: 'AMD R5 5600',            newPrice: 560,  usedPrice: 400,  score: 42, socket: 'AM4',     tdp: 65 },
      { model: 'Intel i5-12400F',        newPrice: 700,  usedPrice: 520,  score: 52, socket: 'LGA1700', tdp: 65 },
      { model: 'AMD R5 7600',            newPrice: 1090, usedPrice: 820,  score: 68, socket: 'AM5',     tdp: 65 },
      { model: 'Intel i5-13600KF',       newPrice: 1390, usedPrice: 1050, score: 76, socket: 'LGA1700', tdp: 125 },
      { model: 'Intel i7-14700KF',       newPrice: 2290, usedPrice: 1750, score: 93, socket: 'LGA1700', tdp: 125 },
      { model: 'AMD R7 7800X3D',         newPrice: 2390, usedPrice: 1850, score: 97, socket: 'AM5',     tdp: 120 }
    ],
    主板: [
      { model: '华硕 PRIME B450M-K',     newPrice: 420,  usedPrice: 290,  score: 26, socket: 'AM4',     memType: 'DDR4' },
      { model: '华硕 PRIME H610M-K',     newPrice: 480,  usedPrice: 330,  score: 30, socket: 'LGA1700', memType: 'DDR4' },
      { model: '华硕 PRIME B760M-K D4',  newPrice: 650,  usedPrice: 460,  score: 46, socket: 'LGA1700', memType: 'DDR4' },
      { model: '技嘉 B760M D5',          newPrice: 790,  usedPrice: 560,  score: 54, socket: 'LGA1700', memType: 'DDR5' },
      { model: '微星 B760M 迫击炮 D4',   newPrice: 890,  usedPrice: 640,  score: 62, socket: 'LGA1700', memType: 'DDR4' },
      { model: '微星 PRO B650M-A',       newPrice: 890,  usedPrice: 650,  score: 63, socket: 'AM5',     memType: 'DDR5' },
      { model: '华硕 TUF B650M-PLUS',    newPrice: 1290, usedPrice: 950,  score: 79, socket: 'AM5',     memType: 'DDR5' }
    ],
    内存: [
      { model: '金百达 8GB DDR4 3200',   newPrice: 110,  usedPrice: 80,   score: 20, memType: 'DDR4' },
      { model: '金百达 16GB DDR4 3200',  newPrice: 220,  usedPrice: 150,  score: 38, memType: 'DDR4' },
      { model: '金百达 16GB DDR5 6000',  newPrice: 350,  usedPrice: 240,  score: 46, memType: 'DDR5' },
      { model: '光威 32GB DDR4 3200',    newPrice: 420,  usedPrice: 290,  score: 56, memType: 'DDR4' },
      { model: '光威 32GB DDR5 6000',    newPrice: 620,  usedPrice: 430,  score: 69, memType: 'DDR5' },
      { model: '芝奇 32GB DDR5 6400',    newPrice: 850,  usedPrice: 600,  score: 83, memType: 'DDR5' }
    ],
    '固态硬盘': [
      { model: '铠侠 512GB NVMe',        newPrice: 250,  usedPrice: 170,  score: 24 },
      { model: '铠侠 SD10 1TB NVMe',     newPrice: 430,  usedPrice: 300,  score: 44 },
      { model: '西数 SN770 1TB',         newPrice: 490,  usedPrice: 350,  score: 52 },
      { model: '三星 980 1TB',           newPrice: 590,  usedPrice: 420,  score: 60 },
      { model: '西数 SN850X 2TB',        newPrice: 990,  usedPrice: 700,  score: 83 }
    ],
    显卡: [
      { model: 'GT 1030 2G 亮机卡',      newPrice: 300,  usedPrice: 200,  score: 10, tdp: 30 },
      { model: 'RX 6600 8G',             newPrice: 1250, usedPrice: 900,  score: 49, tdp: 130 },
      { model: 'RTX 4060 8G',            newPrice: 2200, usedPrice: 1650, score: 63, tdp: 115 },
      { model: 'RTX 4060Ti 8G',          newPrice: 2700, usedPrice: 2000, score: 73, tdp: 160 },
      { model: 'RX 7700XT 12G',          newPrice: 3200, usedPrice: 2400, score: 81, tdp: 245 },
      { model: 'RTX 4070 12G',           newPrice: 4200, usedPrice: 3150, score: 91, tdp: 200 },
      { model: 'RTX 4070Ti Super 16G',   newPrice: 6400, usedPrice: 4800, score: 100, tdp: 285 }
    ],
    机箱: [
      { model: '航嘉暗夜猎手5',          newPrice: 150,  usedPrice: 90,   score: 25 },
      { model: '先马平头哥M2',           newPrice: 200,  usedPrice: 130,  score: 38 },
      { model: '爱国者星璨岚',           newPrice: 350,  usedPrice: 240,  score: 55 },
      { model: '联力包豪斯 O11',         newPrice: 700,  usedPrice: 490,  score: 80 }
    ],
    电源: [
      { model: '航嘉 WD400K 400W',       newPrice: 200,  usedPrice: 130,  score: 20, watt: 400 },
      { model: '航嘉 WD500K 500W',       newPrice: 270,  usedPrice: 180,  score: 35, watt: 500 },
      { model: '长城 HOPE-6000DS 500W',  newPrice: 300,  usedPrice: 200,  score: 38, watt: 500 },
      { model: '振华铜皇 550W',          newPrice: 390,  usedPrice: 270,  score: 53, watt: 550 },
      { model: '海韵 FOCUS GX-650',      newPrice: 650,  usedPrice: 460,  score: 76, watt: 650 },
      { model: '海韵 VERTEX GX-850',     newPrice: 950,  usedPrice: 680,  score: 93, watt: 850 }
    ],
    显示器: [
      { model: 'AOC 24寸 1080P 75Hz',    newPrice: 600,  usedPrice: 420,  score: 30 },
      { model: '小米 24寸 165Hz',        newPrice: 850,  usedPrice: 600,  score: 49 },
      { model: 'AOC 27寸 2K 165Hz',      newPrice: 1400, usedPrice: 1000, score: 71 },
      { model: 'LG 27寸 4K',             newPrice: 2400, usedPrice: 1750, score: 91 }
    ]
  };

  // 给候选商品补上 category 字段，方便展示与一键导入配件清单
  Object.keys(CATALOG).forEach(function (cat) {
    CATALOG[cat].forEach(function (item) { item.category = cat; });
  });

  // 加权性能分：核心部件权重更高
  function scoreOf(items) {
    return items.reduce(function (s, item) {
      return s + item.score * (WEIGHTS[item.category] || 1);
    }, 0);
  }

  /**
   * 按预算生成最优装机方案。
   *
   * 思路：分组背包动态规划。每个“配件类别”必须选一件，目标是在预算内让总性能分最高。
   * 兼容性处理：
   *   - 遍历每个 CPU 候选，主板只取同 socket 的；内存只取主板支持的类型；
   *   - 显卡+电源打包成组合，电源额定功率需 ≥ CPU功耗 + 显卡功耗 + 150W 余量。
   *
   * @param {number} budget 预算（元）
   * @param {string} priceMode 'newPrice' 新品价 / 'usedPrice' 二手价
   * @param {boolean} includeMonitor 是否包含显示器
   * @returns {object|null} { parts, cost, score, budget, priceMode, saved, notes }
   */
  function recommendBuild(budget, priceMode, includeMonitor) {
    budget = Math.floor(Number(budget) || 0);
    if (budget < 500) return null;
    if (priceMode !== 'usedPrice') priceMode = 'newPrice';

    const UNIT = 10;                       // DP 粒度：10 元（候选价均为 10 的倍数）
    const MAX = Math.floor(budget / UNIT);
    const NEG = -1e9;
    let best = null;

    function priceOf(item) { return item[priceMode]; }
    function pack(items) {
      return items.map(function (item) {
        return { items: [item], score: scoreOf([item]), cost: priceOf(item) };
      });
    }

    CATALOG.CPU.forEach(function (cpu) {
      // CPU 自身作为一个固定组
      const cpuGroup = pack([cpu]);

      // 主板 + 内存：接口/内存类型必须匹配，合并为组合组
      const mbMemGroup = [];
      CATALOG['主板'].filter(function (mb) { return mb.socket === cpu.socket; }).forEach(function (mb) {
        CATALOG['内存'].filter(function (mem) { return mem.memType === mb.memType; }).forEach(function (mem) {
          mbMemGroup.push({
            items: [mb, mem],
            score: scoreOf([mb, mem]),
            cost: priceOf(mb) + priceOf(mem)
          });
        });
      });
      if (!mbMemGroup.length) return;

      // 显卡 + 电源：电源功率须满足 CPU + 显卡 + 150W 余量，合并为组合组
      const gpuPsuGroup = [];
      CATALOG['显卡'].forEach(function (gpu) {
        const need = cpu.tdp + gpu.tdp + 150;
        CATALOG['电源'].filter(function (psu) { return psu.watt >= need; }).forEach(function (psu) {
          gpuPsuGroup.push({
            items: [gpu, psu],
            score: scoreOf([gpu, psu]),
            cost: priceOf(gpu) + priceOf(psu)
          });
        });
      });
      if (!gpuPsuGroup.length) return;

      const groups = [
        cpuGroup,
        mbMemGroup,
        pack(CATALOG['固态硬盘']),
        gpuPsuGroup,
        pack(CATALOG['机箱'])
      ];
      if (includeMonitor) groups.push(pack(CATALOG['显示器']));

      // 分组背包：dp[b] = 花费 b 个单位(10元)时的最大总分
      const dp = new Array(MAX + 1).fill(NEG);
      const paths = [];
      dp[0] = 0;

      for (let gi = 0; gi < groups.length; gi++) {
        const group = groups[gi];
        // 必备分类必须各选一件；只有显示器是可选的（预算不足时自动舍弃）
        const optional = includeMonitor && gi === groups.length - 1;
        const next = optional ? dp.slice() : new Array(MAX + 1).fill(NEG);
        const pick = new Array(MAX + 1).fill(null);
        for (let b = 0; b <= MAX; b++) {
          if (dp[b] === NEG) continue;
          for (let k = 0; k < group.length; k++) {
            const opt = group[k];
            const nb = b + Math.ceil(opt.cost / UNIT);
            if (nb <= MAX && dp[b] + opt.score > next[nb]) {
              next[nb] = dp[b] + opt.score;
              pick[nb] = opt;
            }
          }
        }
        for (let b = 0; b <= MAX; b++) dp[b] = next[b];
        paths.push(pick);
      }

      // 找总分最高的状态（同分选花钱少的）
      let bestB = -1;
      for (let b = 0; b <= MAX; b++) {
        if (dp[b] === NEG) continue;
        if (bestB === -1 || dp[b] > dp[bestB] || (dp[b] === dp[bestB] && b < bestB)) bestB = b;
      }
      if (bestB === -1) return; // 此 CPU 下预算不足，试下一个

      // 回溯每组选中的商品
      const chosen = [];
      let b = bestB;
      for (let gi = groups.length - 1; gi >= 0; gi--) {
        const opt = paths[gi][b];
        if (!opt) continue;
        for (let k = 0; k < opt.items.length; k++) chosen.push(opt.items[k]);
        b -= Math.ceil(opt.cost / UNIT);
      }
      const cost = chosen.reduce(function (s, item) { return s + priceOf(item); }, 0);
      const score = Math.round(scoreOf(chosen) * 10) / 10;
      const newCost = chosen.reduce(function (s, item) { return s + item.newPrice; }, 0);
      const usedCost = chosen.reduce(function (s, item) { return s + item.usedPrice; }, 0);
      const mb = chosen.filter(function (x) { return CATALOG['主板'].indexOf(x) !== -1; })[0];

      const result = {
        parts: chosen,
        cost: cost,
        score: score,
        budget: budget,
        priceMode: priceMode,
        newCost: newCost,
        usedCost: usedCost,
        saved: newCost - usedCost,
        notes: [
          'CPU 与主板接口一致（' + cpu.socket + '）' + (mb ? '，内存类型匹配（' + mb.memType + '）' : ''),
          '电源功率已按 CPU + 显卡功耗 + 150W 余量校验'
        ]
      };

      if (!best ||
          result.score > best.score ||
          (result.score === best.score && result.cost < best.cost)) {
        best = result;
      }
    });

    return best;
  }

  /**
   * 数据源接口约定（实现至少一个方法即可）：
   *   load()  -> Promise<Array<Part>>   读取配件列表
   *   save(list) -> Promise<void>       保存配件列表（可选，用于云端持久化）
   * Part = { id, name, model, newPrice, usedPrice, category }
   */
  const localDataSource = {
    name: '示例数据',
    storageKey: 'pc-builder-assistant.parts.v1',

    load() {
      // 优先读取本地保存的数据，没有就用示例数据
      try {
        const raw = global.localStorage && global.localStorage.getItem(this.storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return Promise.resolve(parsed.map(normalize));
        }
      } catch (e) {
        console.warn('读取本地数据失败，改用示例数据：', e);
      }
      return Promise.resolve(SAMPLE_DATA.map(function (p) { return Object.assign({}, p); }));
    },

    save(list) {
      try {
        if (global.localStorage) {
          global.localStorage.setItem(this.storageKey, JSON.stringify(list));
        }
      } catch (e) {
        console.warn('保存本地数据失败：', e);
      }
      return Promise.resolve();
    },

    // 恢复示例数据
    reset() {
      try {
        if (global.localStorage) global.localStorage.removeItem(this.storageKey);
      } catch (e) { /* ignore */ }
      return Promise.resolve(SAMPLE_DATA.map(function (p) { return Object.assign({}, p); }));
    }
  };

  // 老数据兼容：没有 category 时按名称推断
  function normalize(p) {
    const out = Object.assign({}, p);
    if (!out.category) {
      const found = CATEGORIES.find(function (c) { return c === out.name || out.name && out.name.indexOf(c) !== -1; });
      out.category = found || '其他';
    }
    return out;
  }

  // 当前使用的数据源
  let currentSource = localDataSource;

  const api = {
    SAMPLE_DATA: SAMPLE_DATA,
    CATEGORIES: CATEGORIES,
    REQUIRED: REQUIRED,
    CATALOG: CATALOG,
    recommendBuild: recommendBuild,
    normalize: normalize,

    // 读取配件
    loadParts: function () {
      return Promise.resolve(currentSource.load());
    },

    // 保存配件
    saveParts: function (list) {
      return Promise.resolve(currentSource.save(list));
    },

    // 恢复示例数据
    resetParts: function () {
      if (typeof currentSource.reset === 'function') {
        return Promise.resolve(currentSource.reset());
      }
      const fresh = SAMPLE_DATA.map(function (p) { return Object.assign({}, p); });
      return this.saveParts(fresh).then(function () { return fresh; });
    },

    // 数据源名称（显示到界面上）
    sourceName: function () {
      return currentSource.name || '自定义数据源';
    },

    /**
     * 接入真实数据源时调用。示例实现一个后端接口数据源：
     *
     * api.setDataSource({
     *   name: '我的价格服务',
     *   load: function () {
     *     return fetch('https://你的域名/api/parts').then(function (r) { return r.json(); });
     *   },
     *   save: function (list) {
     *     return fetch('https://你的域名/api/parts', {
     *       method: 'POST',
     *       headers: { 'Content-Type': 'application/json' },
     *       body: JSON.stringify(list)
     *     });
     *   }
     * });
     *
     * 注意：浏览器直接请求拼多多/闲鱼会被跨域(CORS)与反爬拦截，
     * 必须由你自己的后端去抓取或调用授权数据服务，前端再访问你的后端。
     */
    setDataSource: function (source) {
      if (!source || typeof source.load !== 'function') {
        throw new Error('数据源必须实现 load() 方法');
      }
      currentSource = source;
      return currentSource;
    },

    // 生成唯一 id
    uid: function () {
      return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }
  };

  global.DataStore = api;
})(window);
