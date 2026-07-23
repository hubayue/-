(function initDemoGm(global) {
  "use strict";

  function createDemoGm(config) {
    let allStagesUnlocked = false;

    function summary() {
      const meta = config.getMeta();
      const generals = config.getGenerals();
      const lords = config.getLords();
      const heroMax = config.heroBaseLevelMax + config.heroRebirthMax * 10;
      const heroesMaxed = generals.filter((general) => {
        const hero = meta.heroes && meta.heroes[general.id];
        return hero && hero.lv === heroMax && hero.rb === config.heroRebirthMax && (hero.xp || 0) === 0;
      }).length;
      const lordsMaxed = lords.filter((lord) => {
        const data = meta.lords && meta.lords[lord.id];
        return data && data.lv === config.lordLevelMax && (data.xp || 0) === 0;
      }).length;
      const lockedStages = allStagesUnlocked
        ? 0
        : config.countLockedStages
          ? config.countLockedStages()
          : Math.max(0, config.stageCount - 1);

      return {
        allStagesUnlocked,
        lockedStages,
        gold: meta.gold || 0,
        gems: meta.gem || 0,
        heroesMaxed,
        heroTotal: generals.length,
        lordsMaxed,
        lordTotal: lords.length,
      };
    }

    function maxAllHeroes() {
      const meta = config.getMeta();
      const heroMax = config.heroBaseLevelMax + config.heroRebirthMax * 10;
      meta.heroes ||= {};
      for (const general of config.getGenerals()) {
        const hero = (meta.heroes[general.id] ||= {});
        hero.lv = heroMax;
        hero.rb = config.heroRebirthMax;
        hero.xp = 0;
      }

      return summary();
    }

    function maxAllLords() {
      const meta = config.getMeta();
      meta.lords ||= {};
      for (const lord of config.getLords()) {
        const data = (meta.lords[lord.id] ||= {});
        data.lv = config.lordLevelMax;
        data.xp = 0;
      }

      return summary();
    }

    function unlockAllStages() {
      allStagesUnlocked = true;
      return summary();
    }

    function fillCurrencies() {
      const meta = config.getMeta();
      meta.gold = config.currencyMax;
      meta.gem = config.currencyMax;
      return summary();
    }

    return Object.freeze({
      get allStagesUnlocked() {
        return allStagesUnlocked;
      },
      maxAllHeroes,
      maxAllLords,
      unlockAllStages,
      fillCurrencies,
      summary,
    });
  }

  function initDemoGmUi(api) {
    const style = document.createElement("style");
    style.textContent = `
      #demo-gm-root{position:fixed;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:120;font-family:"PingFang SC","Microsoft YaHei",sans-serif;color:#f8ebc7}
      #demo-gm-toggle{border:1px solid #f2c45b;border-radius:999px;background:rgba(54,34,12,.94);color:#ffe49a;padding:9px 14px;font-weight:700;box-shadow:0 5px 20px rgba(0,0,0,.35);cursor:pointer}
      #demo-gm-panel{width:min(290px,calc(100vw - 24px));margin-top:8px;padding:14px;border:1px solid #d9ad52;border-radius:14px;background:rgba(31,22,12,.97);box-shadow:0 12px 36px rgba(0,0,0,.48)}
      #demo-gm-panel[hidden]{display:none}
      #demo-gm-panel h2{margin:0 0 4px;font-size:17px;color:#ffe45a}
      #demo-gm-panel p{margin:0 0 12px;font-size:12px;line-height:1.5;color:#bfae87}
      #demo-gm-panel button{display:block;width:100%;margin:8px 0 0;border:1px solid #7d6537;border-radius:9px;background:#4e361b;color:#fff3cf;padding:10px 8px;font-size:14px;font-weight:700;cursor:pointer}
      #demo-gm-panel button:hover{background:#674922}
      #demo-gm-result{min-height:18px;margin-top:10px;font-size:12px;line-height:1.5;color:#8fe49d}
    `;
    document.head.appendChild(style);

    const root = document.createElement("div");
    root.id = "demo-gm-root";
    const toggle = document.createElement("button");
    toggle.id = "demo-gm-toggle";
    toggle.type = "button";
    toggle.textContent = "GM";
    toggle.setAttribute("aria-expanded", "false");

    const panel = document.createElement("section");
    panel.id = "demo-gm-panel";
    panel.hidden = true;
    panel.innerHTML = `
      <h2>演示 GM</h2>
      <p>只影响当前页面，刷新后重置；不会伪造通关记录。</p>
      <button type="button" data-gm-action="heroes">一键满级全部武将</button>
      <button type="button" data-gm-action="lords">一键满级全部主公</button>
      <button type="button" data-gm-action="stages">一键解锁全部关卡</button>
      <button type="button" data-gm-action="currencies">一键加满金币和钻石</button>
      <div id="demo-gm-result" role="status" aria-live="polite">等待操作</div>
    `;
    root.append(toggle, panel);
    document.body.appendChild(root);

    const result = panel.querySelector("#demo-gm-result");
    const actionMap = {
      heroes: {
        run: () => api.maxAllHeroes(),
        message: (state) => `武将已满级：${state.heroesMaxed}/${state.heroTotal}（三转60级）`,
      },
      lords: {
        run: () => api.maxAllLords(),
        message: (state) => `主公已满级：${state.lordsMaxed}/${state.lordTotal}（40级）`,
      },
      stages: {
        run: () => api.unlockAllStages(),
        message: () => "全部关卡已解锁；通关、星级和分数保持原样",
      },
      currencies: {
        run: () => api.fillCurrencies(),
        message: (state) => `金币和钻石已加满：${state.gold} / ${state.gems}`,
      },
    };

    toggle.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      toggle.setAttribute("aria-expanded", String(!panel.hidden));
    });
    panel.addEventListener("click", (event) => {
      const button = event.target.closest("[data-gm-action]");
      if (!button) return;
      const action = actionMap[button.dataset.gmAction];
      const state = action.run();
      result.textContent = action.message(state);
    });
  }

  global.createDemoGm = createDemoGm;
  global.initDemoGmUi = initDemoGmUi;

  if (typeof document === "undefined") return;

  const api = createDemoGm({
    getMeta: () => meta,
    getGenerals: () => GENERALS,
    getLords: () => LORD_RULERS,
    heroBaseLevelMax: HERO_LV_MAX,
    heroRebirthMax: HERO_RB_MAX,
    lordLevelMax: LORD_LV_MAX,
    stageCount: LEVELS.length,
    currencyMax: 999999,
    countLockedStages: () => LEVELS.reduce((count, _level, index) => count + (weekLocked(index) ? 1 : 0), 0),
  });
  global.DEMO_GM = api;
  initDemoGmUi(api);
})(globalThis);
