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

  function loadSaveData() {
    const defaultData = {
      mode: "sim",
      allowance: 0,
      gold: 0,
      lastAllowanceMonth: "",
      real: {
        totalSpent: 0,
        totalPulls: 0,
        rarityCount: { SSR: 0, SR: 0, R: 0 },
        cards: {}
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
    } catch (e) {}

    const now = new Date();
    const ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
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
    } catch (e) {}
  }

  let state = loadSaveData();

  function injectShopUI() {
    const style = document.createElement("style");
    style.textContent = `
      .wallet-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
      .wallet-pill { background: #121620; border: 1px solid #35405c; border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 800; display: flex; align-items: center; gap: 6px; color: #f6f8fc; }
      .wallet-plus-btn { background: linear-gradient(180deg, #38d9a9, #0ca678); color: #fff; border: none; border-radius: 50%; width: 20px; height: 20px; font-size: 15px; font-weight: 900; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(12, 166, 120, 0.4); }
      .wallet-plus-btn:active { transform: scale(0.92); }
      .mode-switch-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; background: #121620; padding: 5px; border-radius: 12px; border: 1px solid #2c354b; }
      .mode-tab { border: none; border-radius: 9px; padding: 9px 8px; font-size: 13px; font-weight: 800; cursor: pointer; background: transparent; color: #9aa6bd; transition: 0.15s; }
      .mode-tab.active.sim { background: #3b5bdb; color: #fff; }
      .mode-tab.active.real { background: linear-gradient(135deg, #f08c00, #d9480f); color: #fff; }
      .gs-modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.78); z-index: 100; display: none; align-items: center; justify-content: center; padding: 14px; }
      .gs-modal-overlay.active { display: flex; }
      .gs-shop-window { width: 100%; max-width: 440px; max-height: 88dvh; background: #f1f5f9; border: 4px solid #228be6; border-radius: 18px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6); color: #1e293b; }
      .gs-shop-header { background: linear-gradient(180deg, #339af0, #1c7ed6); color: #fff; padding: 12px 16px; font-size: 18px; font-weight: 900; display: flex; justify-content: space-between; align-items: center; text-shadow: 0 1px 2px rgba(0,0,0,0.3); }
      .gs-shop-subbar { background: #e2e8f0; padding: 8px 14px; font-size: 12px; font-weight: 800; display: flex; justify-content: space-between; border-bottom: 1px solid #cbd5e1; color: #334155; }
      .gs-pack-list { padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; flex: 1; }
      .gs-pack-card { background: #ffffff; border: 2px solid #cbd5e1; border-radius: 12px; padding: 12px 14px; display: flex; align-items: center; gap: 12px; cursor: pointer; box-shadow: 0 3px 0 #cbd5e1; transition: transform 0.1s; text-align: left; }
      .gs-pack-card:active { transform: translateY(2px); box-shadow: 0 1px 0 #cbd5e1; }
      .gs-coin-icon { width: 48px; height: 48px; border-radius: 10px; background: linear-gradient(135deg, #fff3bf, #ffd43b); border: 2px solid #f59f00; display: flex; align-items: center; justify-content: center; font-size: 24px; flex-shrink: 0; }
      .gs-pack-info { flex: 1; }
      .gs-pack-title { font-size: 15px; font-weight: 900; color: #0f172a; margin-bottom: 3px; }
      .gs-pack-gold { font-size: 14px; font-weight: 800; color: #d97706; }
      .gs-bonus-badge { display: inline-block; background: #fa5252; color: #fff; font-size: 10px; font-weight: 900; padding: 2px 6px; border-radius: 6px; margin-left: 6px; }
      .gs-shop-footer { padding: 12px; background: #e2e8f0; display: flex; justify-content: center; border-top: 1px solid #cbd5e1; }
      .gs-close-btn { background: linear-gradient(180deg, #4dabf7, #1c7ed6); color: #fff; border: 2px solid #1864ab; border-radius: 999px; padding: 10px 44px; font-size: 16px; font-weight: 900; cursor: pointer; box-shadow: 0 3px 0 #1864ab; }
      .gs-close-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #1864ab; }
      .gs-dialog-box { width: 100%; max-width: 380px; background: #ffffff; border: 4px solid #228be6; border-radius: 18px; overflow: hidden; color: #1e293b; text-align: center; box-shadow: 0 14px 40px rgba(0, 0, 0, 0.7); }
      .gs-dialog-body { padding: 24px 18px; font-size: 16px; font-weight: 800; line-height: 1.6; }
      .gs-dialog-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 18px 20px; }
      .gs-dialog-btns.single { grid-template-columns: 1fr; }
      .gs-btn-no { background: #94a3b8; color: #fff; border: none; border-radius: 999px; padding: 12px; font-size: 16px; font-weight: 900; cursor: pointer; }
      .gs-btn-yes { background: linear-gradient(180deg, #ff922b, #e8590c); color: #fff; border: none; border-radius: 999px; padding: 12px; font-size: 16px; font-weight: 900; cursor: pointer; }
    `;
    document.head.appendChild(style);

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

    const modalContainer = document.createElement("div");
    modalContainer.innerHTML = `
      <div class="gs-modal-overlay" id="gsShopModal">
        <div class="gs-shop-window">
          <div class="gs-shop-header"><span>ゴールド購入</span></div>
          <div class="gs-shop-subbar">
            <span>所持お小遣い: <strong id="shopAllowanceText">0</strong>円</span>
            <span>所持ゴールド: <strong id="shopGoldText">0</strong>G</span>
          </div>
          <div class="gs-pack-list" id="gsPackList"></div>
          <div class="gs-shop-footer"><button type="button" class="gs-close-btn" id="closeShopBtn">閉じる</button></div>
        </div>
      </div>
      <div class="gs-modal-overlay" id="gsConfirmModal" style="z-index:110;">
        <div class="gs-dialog-box">
          <div class="gs-shop-header"><span>購入確認</span></div>
          <div class="gs-dialog-body" id="gsConfirmText"></div>
          <div class="gs-dialog-btns">
            <button type="button" class="gs-btn-no" id="gsConfirmNo">いいえ</button>
            <button type="button" class="gs-btn-yes" id="gsConfirmYes">はい</button>
          </div>
        </div>
      </div>
      <div class="gs-modal-overlay" id="gsResultModal" style="z-index:120;">
        <div class="gs-dialog-box">
          <div class="gs-shop-header"><span>お知らせ</span></div>
          <div class="gs-dialog-body" id="gsResultText"></div>
          <div class="gs-dialog-btns single"><button type="button" class="gs-close-btn" id="gsResultClose">閉じる</button></div>
        </div>
      </div>
    `;
    document.body.appendChild(modalContainer);

    const packListEl = document.getElementById("gsPackList");
    GOLD_PACKS.forEach((pack) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gs-pack-card";
      const bonusHtml = pack.bonus > 0 ? `<span class="gs-bonus-badge">+${pack.bonus.toLocaleString()}G おまけ</span>` : "";
      btn.innerHTML = `
        <div class="gs-coin-icon">🪙</div>
        <div class="gs-pack-info">
          <div class="gs-pack-title">${pack.name}（${pack.price.toLocaleString()}円）</div>
          <div class="gs-pack-gold">${pack.gold.toLocaleString()}ゴールド獲得 ${bonusHtml}</div>
        </div>
      `;
      btn.onclick = () => openConfirmDialog(pack);
      packListEl.appendChild(btn);
    });

    document.getElementById("openShopBtn").onclick = () => {
      updateUI();
document.getElementById("gsShopModal").classList.add("active");
};
document.getElementById("closeShopBtn").onclick = () => {
document.getElementById("gsShopModal").classList.remove("active");
};
document.getElementById("gsConfirmNo").onclick = () => {
document.getElementById("gsConfirmModal").classList.remove("active");
};
document.getElementById("gsResultClose").onclick = () => {
document.getElementById("gsResultModal").classList.remove("active");
};
document.getElementById("tabSimMode").onclick = () => switchMode("sim");
document.getElementById("tabRealMode").onclick = () => switchMode("real");
}
let selectedPack = null;
function openConfirmDialog(pack) {
selectedPack = pack;
document.getElementById("gsConfirmText").innerHTML = <div style="font-size:18px; color:#0f172a; margin-bottom:8px;">${pack.name}（${pack.price.toLocaleString()}円）</div> <div style="color:#d97706; margin-bottom:12px;">${pack.gold.toLocaleString()}ゴールド獲得</div> <div>購入しますか？</div>;
document.getElementById("gsConfirmModal").classList.add("active");
document.getElementById("gsConfirmYes").onclick = () => {
document.getElementById("gsConfirmModal").classList.remove("active");
if (!selectedPack) return;
if (state.allowance < selectedPack.price) {
document.getElementById("gsResultText").innerHTML = お小遣いが足りません。<br><span style="font-size:13px; color:#64748b;">（毎月1日に50,000円支給されます）</span>;
document.getElementById("gsResultModal").classList.add("active");
return;
}
state.allowance -= selectedPack.price;
state.gold += selectedPack.gold;
state.real.totalSpent += selectedPack.price;
saveData(state);
updateUI();
document.getElementById("gsResultText").innerHTML = <div style="font-size:19px; color:#0ca678; margin-bottom:6px;">購入しました！</div> <div>${selectedPack.gold.toLocaleString()}ゴールドを獲得しました。</div>;
document.getElementById("gsResultModal").classList.add("active");
};
}
function switchMode(newMode) {
state.mode = newMode;
saveData(state);
updateUI();
}
function updateUI() {
const elAllow = document.getElementById("uiAllowance");
const elGold = document.getElementById("uiGold");
const shopAllow = document.getElementById("shopAllowanceText");
const shopGold = document.getElementById("shopGoldText");
if (elAllow) elAllow.textContent = state.allowance.toLocaleString();
if (elGold) elGold.textContent = state.gold.toLocaleString();
if (shopAllow) shopAllow.textContent = state.allowance.toLocaleString();
if (shopGold) shopGold.textContent = state.gold.toLocaleString();
const tabSim = document.getElementById("tabSimMode");
const tabReal = document.getElementById("tabRealMode");
const pull1Btn = document.getElementById("pull1Btn");
const pull10Btn = document.getElementById("pull10Btn");
if (tabSim && tabReal) {
tabSim.classList.toggle("active", state.mode === "sim");
tabReal.classList.toggle("active", state.mode === "real");
}
if (pull1Btn && pull10Btn) {
if (state.mode === "real") {
pull1Btn.style.display = "none";
pull10Btn.style.gridColumn = "1 / -1";
pull10Btn.innerHTML = 10回引く<span class="pull-caption">消費: 3,000ゴールド</span>;
} else {
pull1Btn.style.display = "flex";
pull10Btn.style.gridColumn = "";
pull10Btn.innerHTML = 10回引く<span class="pull-caption">SR以上1枚確定</span>;
}
}
}
window.GachaSystem = {
getState: () => state,
save: () => saveData(state),
updateUI: updateUI,
tryConsumeForPull: (count) => {
if (state.mode !== "real") return true;
if (count !== 10) return false;
if (state.gold < REAL_PULL_COST) {
document.getElementById("gsResultText").innerHTML = ゴールドが足りません。<br><span style="font-size:13px; color:#64748b;">（10連には 3,000ゴールドが必要です。右上の「＋」から購入できます）</span>;
document.getElementById("gsResultModal").classList.add("active");
return false;
}
state.gold -= REAL_PULL_COST;
saveData(state);
updateUI();
return true;
},
recordPullResults: (pulledCards) => {
const targetBucket = state.mode === "real" ? state.real : state.sim;
targetBucket.totalPulls += pulledCards.length;
pulledCards.forEach((card) => {
const r = card.rarity;
if (targetBucket.rarityCount[r] !== undefined) {
targetBucket.rarityCount[r] += 1;
}
const cName = String(card.name || "").normalize("NFC").trim();
if (cName) {
targetBucket.cards[cName] = (targetBucket.cards[cName] || 0) + 1;
}
});
saveData(state);
}
};
if (document.readyState === "loading") {
window.addEventListener("DOMContentLoaded", () => {
injectShopUI();
updateUI();
});
} else {
injectShopUI();
updateUI();
}
})();
