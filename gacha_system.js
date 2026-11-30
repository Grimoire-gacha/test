(function () {
  const STORAGE_KEY = "grimoire_gacha_save_v1";
  const MONTHLY_ALLOWANCE = 50000;
  const REAL_PULL_COST = 3000;

  const GOLD_PACKS = [
    { id: "D",  name: "ゴールドパックD",  price: 120,   gold: 120,   bonus: 0 },
    { id: "C",  name: "ゴールドパックC",  price: 300,   gold: 300,   bonus: 0 },
    { id: "B",  name: "ゴールドパックB",  price: 600,   gold: 600,   bonus: 0 },
    { id: "A",  name: "ゴールドパックA",  price: 1200,  gold: 1300,  bonus: 100 },
    { id: "S",  name: "ゴールドパックS",  price: 3000,  gold: 3300,  bonus: 300 },
    { id: "S1", name: "ゴールドパックS1", price: 6000,  gold: 6800,  bonus: 800 },
    { id: "SS", name: "ゴールドパックSS", price: 10000, gold: 11700, bonus: 1700 }
  ];

  // セーブデータの初期化・読み込み
  function loadSaveData() {
    const defaultData = {
      mode: "sim", // "sim" | "real"
      allowance: 0,
      gold: 0,
      lastAllowanceMonth: "", // "YYYY-MM"
      real: {
        totalSpent: 0,
        totalPulls: 0,
        rarityCount: { SSR: 0, SR: 0, R: 0 },
        cards: {} // { "【聖夜】雪白 ましろ": 2 }
      },
      sim: {
        totalPulls: 0,
        rarityCount: { SSR: 0, SR: 0, R: 0 },
        cards: {}
      }
    };

    let data = defaultData;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        data = Object.assign({}, defaultData, parsed);
        data.real = Object.assign({}, defaultData.real, parsed.real || {});
        data.sim = Object.assign({}, defaultData.sim, parsed.sim || {});
      }
    } catch {}

    // 毎月1日（または初回）のお小遣い5万円支給チェック
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    if (data.lastAllowanceMonth !== ym) {
      data.allowance += MONTHLY_ALLOWANCE;
      data.lastAllowanceMonth = ym;
      saveData(data);
    }

    return data;
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }

  let state = loadSaveData();

  // スタイルとUIの注入
  function injectShopUI() {
    const style = document.createElement("style");
    style.textContent = `
      .wallet-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .wallet-pill {
        background: #121620;
        border: 1px solid #35405c;
        border-radius: 999px;
        padding: 4px 10px;
        font-size: 12px;
        font-weight: 800;
        display: flex;
        align-items: center;
        gap: 6px;
        color: #f6f8fc;
      }
      .wallet-plus-btn {
        background: linear-gradient(180deg, #38d9a9, #0ca678);
        color: #fff;
        border: none;
        border-radius: 50%;
        width: 20px;
        height: 20px;
        font-size: 15px;
        font-weight: 900;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 6px rgba(12, 166, 120, 0.4);
      }
      .wallet-plus-btn:active { transform: scale(0.92); }

      .mode-switch-bar {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-bottom: 14px;
        background: #121620;
        padding: 5px;
        border-radius: 12px;
        border: 1px solid #2c354b;
      }
      .mode-tab {
        border: none;
        border-radius: 9px;
        padding: 9px 8px;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        background: transparent;
        color: #9aa6bd;
        transition: 0.15s;
      }
      .mode-tab.active.sim {
        background: #3b5bdb;
        color: #fff;
      }
      .mode-tab.active.real {
        background: linear-gradient(135deg, #f08c00, #d9480f);
        color: #fff;
      }

      /* 課金ショップモーダル（ソシャゲ風青枠デザイン） */
      .gs-modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.78);
        z-index: 100;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 14px;
      }
      .gs-modal-overlay.active { display: flex; }

      .gs-shop-window {
        width: 100%;
        max-width: 440px;
        max-height: 88dvh;
        background: #f1f5f9;
        border: 4px solid #228be6;
        border-radius: 18px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6);
        color: #1e293b;
      }
      .gs-shop-header {
        background: linear-gradient(180deg, #339af0, #1c7ed6);
        color: #fff;
        padding: 12px 16px;
        font-size: 18px;
        font-weight: 900;
        display: flex;
        justify-content: space-between;
        align-items: center;
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      }
      .gs-shop-subbar {
        background: #e2e8f0;
        padding: 8px 14px;
        font-size: 12px;
        font-weight: 800;
        display: flex;
        justify-content: space-between;
        border-bottom: 1px solid #cbd5e1;
        color: #334155;
      }
      .gs-pack-list {
        padding: 12px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 10px;
        flex: 1;
      }
      .gs-pack-card {
        background: #ffffff;
        border: 2px solid #cbd5e1;
        border-radius: 12px;
        padding: 12px 14px;
        display: flex;
        align-items: center;
        gap: 12px;
        cursor: pointer;
        box-shadow: 0 3px 0 #cbd5e1;
        transition: transform 0.1s;
        text-align: left;
      }
      .gs-pack-card:active {
        transform: translateY(2px);
        box-shadow: 0 1px 0 #cbd5e1;
      }
      .gs-coin-icon {
        width: 48px;
        height: 48px;
        border-radius: 10px;
        background: linear-gradient(135deg, #fff3bf, #ffd43b);
        border: 2px solid #f59f00;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        flex-shrink: 0;
      }
      .gs-pack-info {
        flex: 1;
      }
      .gs-pack-title {
        font-size: 15px;
        font-weight: 900;
        color: #0f172a;
        margin-bottom: 3px;
      }
      .gs-pack-gold {
        font-size: 14px;
        font-weight: 800;
        color: #d97706;
      }
      .gs-bonus-badge {
        display: inline-block;
        background: #fa5252;
        color: #fff;
        font-size: 10px;
        font-weight: 900;
        padding: 2px 6px;
        border-radius: 6px;
        margin-left: 6px;
      }
      .gs-shop-footer {
        padding: 12px;
        background: #e2e8f0;
        display: flex;
        justify-content: center;
        border-top: 1px solid #cbd5e1;
      }
      .gs-close-btn {
        background: linear-gradient(180deg, #4dabf7, #1c7ed6);
        color: #fff;
        border: 2px solid #1864ab;
        border-radius: 999px;
        padding: 10px 44px;
        font-size: 16px;
        font-weight: 900;
        cursor: pointer;
        box-shadow: 0 3px 0 #1864ab;
      }
      .gs-close-btn:active {
        transform: translateY(2px);
        box-shadow: 0 1px 0 #1864ab;
      }

      /* 確認・完了ダイアログ */
      .gs-dialog-box {
        width: 100%;
        max-width: 380px;
        background: #ffffff;
        border: 4px solid #228be6;
        border-radius: 18px;
        overflow: hidden;
        color: #1e293b;
        text-align: center;
        box-shadow: 0 14px 40px rgba(0, 0, 0, 0.7);
      }
      .gs-dialog-body {
        padding: 24px 18px;
        font-size: 16px;
        font-weight: 800;
        line-height: 1.6;
      }
      .gs-dialog-btns {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        padding: 0 18px 20px;
      }
      .gs-dialog-btns.single {
        grid-template-columns: 1fr;
      }
      .gs-btn-no {
        background: #94a3b8;
        color: #fff;
        border: none;
        border-radius: 999px;
        padding: 12px;
        font-size: 16px;
        font-weight: 900;
        cursor: pointer;
      }
      .gs-btn-yes {
        background: linear-gradient(180deg, #ff922b, #e8590c);
        color: #fff;
        border: none;
        border-radius: 999px;
        padding: 12px;
        font-size: 16px;
        font-weight: 900;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);

    // ヘッダー右上にウォレット表示を追加
    const header = document.querySelector("header");
    if (header) {
      const walletDiv = document.createElement("div");
      walletDiv.className = "wallet-bar";
      walletDiv.innerHTML = `
        <div class="wallet-pill">💴 <span id="uiAllowance">0</span>円</div>
        <div class="wallet-pill">🪙 <span id="uiGold">0</span>G <button type="button" class="wallet-plus-btn" id="openShopBtn" title="ゴールド購入">＋</button></div>
      `;
      header.appendChild(walletDiv);
    }

    // メイン画面にモード切替タブを追加
    const mainBox = document.querySelector("main .box");
    if (mainBox) {
      const switchDiv = document.createElement("div");
      switchDiv.className = "mode-switch-bar";
      switchDiv.innerHTML = `
        <button type="button" class="mode-tab sim" id="tabSimMode">無限シミュレーター</button>
        <button type="button" class="mode-tab real" id="tabRealMode">リアルモード (3000G)</button>
      `;
      mainBox.insertBefore(switchDiv, mainBox.firstChild);
    }

    // ショップ＆確認モーダルHTMLの追加
    const modalContainer = document.createElement("div");
    modalContainer.innerHTML = `
      <!-- ゴールド購入ショップ -->
      <div class="gs-modal-overlay" id="gsShopModal">
        <div class="gs-shop-window">
          <div class="gs-shop-header">
            <span>ゴールド購入</span>
          </div>
          <div class="gs-shop-subbar">
            <span>所持お小遣い: <strong id="shopAllowanceText">0</strong>円</span>
            <span>所持ゴールド: <strong id="shopGoldText">0</strong>G</span>
          </div>
