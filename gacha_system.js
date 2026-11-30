(function () {
  var STORAGE_KEY = "grimoire_gacha_save_v1";
  var MONTHLY_ALLOWANCE = 50000;
  var REAL_PULL_COST = 3000;

  var GOLD_PACKS = [
    { id: "D",  name: "ゴールドパックD",  price: 120,   gold: 120,   bonus: 0 },
    { id: "C",  name: "ゴールドパックC",  price: 300,   gold: 300,   bonus: 0 },
    { id: "B",  name: "ゴールドパックB",  price: 600,   gold: 600,   bonus: 0 },
    { id: "A",  name: "ゴールドパックA",  price: 1200,  gold: 1300,  bonus: 100 },
    { id: "S",  name: "ゴールドパックS",  price: 3000,  gold: 3300,  bonus: 300 },
    { id: "S1", name: "ゴールドパックS1", price: 6000,  gold: 6800,  bonus: 800 },
    { id: "SS", name: "ゴールドパックSS", price: 10000, gold: 11700, bonus: 1700 }
  ];

  function loadSaveData() {
    var defaultData = {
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

    var data = defaultData;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        data = Object.assign({}, defaultData, parsed);
        data.real = Object.assign({}, defaultData.real, parsed.real || {});
        data.sim = Object.assign({}, defaultData.sim, parsed.sim || {});
      }
    } catch (e) {}

    var now = new Date();
    var ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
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

  var state = loadSaveData();

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function injectShopUI() {
    var style = document.createElement("style");
    style.textContent = [
      ".wallet-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }",
      ".wallet-pill { background: #121620; border: 1px solid #35405c; border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 800; display: flex; align-items: center; gap: 6px; color: #f6f8fc; }",
      ".wallet-plus-btn { background: linear-gradient(180deg, #38d9a9, #0ca678); color: #fff; border: none; border-radius: 50%; width: 20px; height: 20px; font-size: 15px; font-weight: 900; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(12, 166, 120, 0.4); }",
      ".wallet-plus-btn:active { transform: scale(0.92); }",
      ".mode-switch-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; background: #121620; padding: 5px; border-radius: 12px; border: 1px solid #2c354b; }",
      ".mode-tab { border: none; border-radius: 9px; padding: 9px 8px; font-size: 13px; font-weight: 800; cursor: pointer; background: transparent; color: #9aa6bd; transition: 0.15s; }",
      ".mode-tab.active.sim { background: #3b5bdb; color: #fff; }",
      ".mode-tab.active.real { background: linear-gradient(135deg, #f08c00, #d9480f); color: #fff; }",
      ".gs-modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.78); z-index: 100; display: none; align-items: center; justify-content: center; padding: 14px; }",
      ".gs-modal-overlay.active { display: flex; }",
      ".gs-shop-window { width: 100%; max-width: 440px; max-height: 88dvh; background: #f1f5f9; border: 4px solid #228be6; border-radius: 18px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6); color: #1e293b; }",
      ".gs-shop-header { background: linear-gradient(180deg, #339af0, #1c7ed6); color: #fff; padding: 12px 16px; font-size: 18px; font-weight: 900; display: flex; justify-content: space-between; align-items: center; text-shadow: 0 1px 2px rgba(0,0,0,0.3); }",
      ".gs-shop-subbar { background: #e2e8f0; padding: 8px 14px; font-size: 12px; font-weight: 800; display: flex; justify-content: space-between; border-bottom: 1px solid #cbd5e1; color: #334155; }",
      ".gs-pack-list { padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; flex: 1; }",
      ".gs-pack-card { background: #ffffff; border: 2px solid #cbd5e1; border-radius: 12px; padding: 12px 14px; display: flex; align-items: center; gap: 12px; cursor: pointer; box-shadow: 0 3px 0 #cbd5e1; transition: transform 0.1s; text-align: left; }",
      ".gs-pack-card:active { transform: translateY(2px); box-shadow: 0 1px 0 #cbd5e1; }",
      ".gs-coin-icon { width: 48px; height: 48px; border-radius: 10px; background: linear-gradient(135deg, #fff3bf, #ffd43b); border: 2px solid #f59f00; display: flex; align-items: center; justify-content: center; font-size: 24px; flex-shrink: 0; }",
      ".gs-pack-info { flex: 1; }",
      ".gs-pack-title { font-size: 15px; font-weight: 900; color: #0f172a; margin-bottom: 3px; }",
      ".gs-pack-gold { font-size: 14px; font-weight: 800; color: #d97706; }",
      ".gs-bonus-badge { display: inline-block; background: #fa5252; color: #fff; font-size: 10px; font-weight: 900; padding: 2px 6px; border-radius: 6px; margin-left: 6px; }",
      ".gs-shop-footer { padding: 12px; background: #e2e8f0; display: flex; justify-content: center; border-top: 1px solid #cbd5e1; }",
      ".gs-close-btn { background: linear-gradient(180deg, #4dabf7, #1c7ed6); color: #fff; border: 2px solid #1864ab; border-radius: 999px; padding: 10px 44px; font-size: 16px; font-weight: 900; cursor: pointer; box-shadow: 0 3px 0 #1864ab; }",
      ".gs-close-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #1864ab; }",
      ".gs-dialog-box { width: 100%; max-width: 380px; background: #ffffff; border: 4px solid #228be6; border-radius: 18px; overflow: hidden; color: #1e293b; text-align: center; box-shadow: 0 14px 40px rgba(0, 0, 0, 0.7); }",
      ".gs-dialog-body { padding: 24px 18px; font-size: 16px; font-weight: 800; line-height: 1.6; }",
      ".gs-dialog-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 18px 20px; }",
      ".gs-dialog-btns.single { grid-template-columns: 1fr; }",
      ".gs-btn-no { background: #94a3b8; color: #fff; border: none; border-radius: 999px; padding: 12px; font-size: 16px; font-weight: 900; cursor: pointer; }",
      ".gs-btn-yes { background: linear-gradient(180deg, #ff922b, #e8590c); color: #fff; border: none; border-radius: 999px; padding: 12px; font-size: 16px; font-weight: 900; cursor: pointer; }"
    ].join("\n");
    document.head.appendChild(style);

    var header = document.querySelector("header");
    if (header) {
      var walletDiv = el("div", "wallet-bar");
      var pill1 = el("div", "wallet-pill");
      pill1.append("💴 ", Object.assign(el("span"), { id: "uiAllowance", textContent: "0" }), "円");
      var pill2 = el("div", "wallet-pill");
      var plusBtn = Object.assign(el("button", "wallet-plus-btn", "＋"), { id: "openShopBtn", type: "button", title: "ゴールド購入" });
      pill2.append("🪙 ", Object.assign(el("span"), { id: "uiGold", textContent: "0" }), "G ", plusBtn);
      walletDiv.append(pill1, pill2);
      header.appendChild(walletDiv);
    }

    var mainBox = document.querySelector("main .box");
    if (mainBox) {
      var switchDiv = el("div", "mode-switch-bar");
      var tabSim = Object.assign(el("button", "mode-tab sim", "無限シミュレーター"), { id: "tabSimMode", type: "button" });
      var tabReal = Object.assign(el("button", "mode-tab real", "リアルモード (3000G)"), { id: "tabRealMode", type: "button" });
      switchDiv.append(tabSim, tabReal);
      mainBox.insertBefore(switchDiv, mainBox.firstChild);
    }

    // ショップモーダル作成
    var shopModal = Object.assign(el("div", "gs-modal-overlay"), { id: "gsShopModal" });
    var shopWin = el("div", "gs-shop-window");
    var shopHead = el("div", "gs-shop-header");
    shopHead.appendChild(el("span", "", "ゴールド購入"));

    var shopSub = el("div", "gs-shop-subbar");
    var subAllow = el("span");
    subAllow.append("所持お小遣い: ", Object.assign(el("strong"), { id: "shopAllowanceText", textContent: "0" }), "円");
    var subGold = el("span");
    subGold.append("所持ゴールド: ", Object.assign(el("strong"), { id: "shopGoldText", textContent: "0" }), "G");
    shopSub.append(subAllow, subGold);

    var packListEl = Object.assign(el("div", "gs-pack-list"), { id: "gsPackList" });
    var shopFoot = el("div", "gs-shop-footer");
    var closeShopBtn = Object.assign(el("button", "gs-close-btn", "閉じる"), { id: "closeShopBtn", type: "button" });
    shopFoot.appendChild(closeShopBtn);
    shopWin.append(shopHead, shopSub, packListEl, shopFoot);
    shopModal.appendChild(shopWin);

    // 確認モーダル作成
    var confirmModal = Object.assign(el("div", "gs-modal-overlay"), { id: "gsConfirmModal" });
    confirmModal.style.zIndex = "110";
    var confirmBox = el("div", "gs-dialog-box");
    var confirmHead = el("div", "gs-shop-header");
    confirmHead.appendChild(el("span", "", "購入確認"));
    var confirmBody = Object.assign(el("div", "gs-dialog-body"), { id: "gsConfirmText" });
    var confirmBtns = el("div", "gs-dialog-btns");
    var btnNo = Object.assign(el("button", "gs-btn-no", "いいえ"), { id: "gsConfirmNo", type: "button" });
    var btnYes = Object.assign(el("button", "gs-btn-yes", "はい"), { id: "gsConfirmYes", type: "button" });
    confirmBtns.append(btnNo, btnYes);
    confirmBox.append(confirmHead, confirmBody, confirmBtns);
    confirmModal.appendChild(confirmBox);

    // 完了モーダル作成
    var resultModal = Object.assign(el("div", "gs-modal-overlay"), { id: "gsResultModal" });
    resultModal.style.zIndex = "120";
var resultBox = el("div", "gs-dialog-box");
var resultHead = el("div", "gs-shop-header");
resultHead.appendChild(el("span", "", "お知らせ"));
var resultBody = Object.assign(el("div", "gs-dialog-body"), { id: "gsResultText" });
var resultBtns = el("div", "gs-dialog-btns single");
var btnResClose = Object.assign(el("button", "gs-close-btn", "閉じる"), { id: "gsResultClose", type: "button" });
resultBtns.appendChild(btnResClose);
resultBox.append(resultHead, resultBody, resultBtns);
resultModal.appendChild(resultBox);
document.body.append(shopModal, confirmModal, resultModal);
GOLD_PACKS.forEach(function (pack) {
var btn = Object.assign(el("button", "gs-pack-card"), { type: "button" });
var icon = el("div", "gs-coin-icon", "🪙");
var info = el("div", "gs-pack-info");
var title = el("div", "gs-pack-title", pack.name + "（" + pack.price.toLocaleString() + "円）");
var gold = el("div", "gs-pack-gold", pack.gold.toLocaleString() + "ゴールド獲得 ");
if (pack.bonus > 0) {
gold.appendChild(el("span", "gs-bonus-badge", "+" + pack.bonus.toLocaleString() + "G おまけ"));
}
info.append(title, gold);
btn.append(icon, info);
btn.onclick = function () { openConfirmDialog(pack); };
packListEl.appendChild(btn);
});
document.getElementById("openShopBtn").onclick = function () {
updateUI();
shopModal.classList.add("active");
};
closeShopBtn.onclick = function () { shopModal.classList.remove("active"); };
btnNo.onclick = function () { confirmModal.classList.remove("active"); };
btnResClose.onclick = function () { resultModal.classList.remove("active"); };
document.getElementById("tabSimMode").onclick = function () { switchMode("sim"); };
document.getElementById("tabRealMode").onclick = function () { switchMode("real"); };
}
var selectedPack = null;
function openConfirmDialog(pack) {
selectedPack = pack;
var box = document.getElementById("gsConfirmText");
box.textContent = "";
var t1 = el("div", "", pack.name + "（" + pack.price.toLocaleString() + "円）");
t1.style.cssText = "font-size:18px; color:#0f172a; margin-bottom:8px;";
var t2 = el("div", "", pack.gold.toLocaleString() + "ゴールド獲得");
t2.style.cssText = "color:#d97706; margin-bottom:12px;";
var t3 = el("div", "", "購入しますか？");
box.append(t1, t2, t3);
var confirmModal = document.getElementById("gsConfirmModal");
confirmModal.classList.add("active");
document.getElementById("gsConfirmYes").onclick = function () {
confirmModal.classList.remove("active");
if (!selectedPack) return;
var resBox = document.getElementById("gsResultText");
var resModal = document.getElementById("gsResultModal");
resBox.textContent = "";
if (state.allowance < selectedPack.price) {
var err1 = el("div", "", "お小遣いが足りません。");
var err2 = el("div", "", "（毎月1日に50,000円支給されます）");
err2.style.cssText = "font-size:13px; color:#64748b; margin-top:6px;";
resBox.append(err1, err2);
resModal.classList.add("active");
return;
}
state.allowance -= selectedPack.price;
state.gold += selectedPack.gold;
state.real.totalSpent += selectedPack.price;
saveData(state);
updateUI();
var ok1 = el("div", "", "購入しました！");
ok1.style.cssText = "font-size:19px; color:#0ca678; margin-bottom:6px;";
var ok2 = el("div", "", selectedPack.gold.toLocaleString() + "ゴールドを獲得しました。");
resBox.append(ok1, ok2);
resModal.classList.add("active");
};
}
function switchMode(newMode) {
state.mode = newMode;
saveData(state);
updateUI();
}
function updateUI() {
var elAllow = document.getElementById("uiAllowance");
var elGold = document.getElementById("uiGold");
var shopAllow = document.getElementById("shopAllowanceText");
var shopGold = document.getElementById("shopGoldText");
if (elAllow) elAllow.textContent = state.allowance.toLocaleString();
if (elGold) elGold.textContent = state.gold.toLocaleString();
if (shopAllow) shopAllow.textContent = state.allowance.toLocaleString();
if (shopGold) shopGold.textContent = state.gold.toLocaleString();
var tabSim = document.getElementById("tabSimMode");
var tabReal = document.getElementById("tabRealMode");
var pull1Btn = document.getElementById("pull1Btn");
var pull10Btn = document.getElementById("pull10Btn");
if (tabSim && tabReal) {
tabSim.classList.toggle("active", state.mode === "sim");
tabReal.classList.toggle("active", state.mode === "real");
}
if (pull1Btn && pull10Btn) {
if (state.mode === "real") {
pull1Btn.style.display = "none";
pull10Btn.style.gridColumn = "1 / -1";
pull10Btn.textContent = "";
pull10Btn.append("10回引く", el("span", "pull-caption", "消費: 3,000ゴールド"));
} else {
pull1Btn.style.display = "flex";
pull10Btn.style.gridColumn = "";
pull10Btn.textContent = "";
pull10Btn.append("10回引く", el("span", "pull-caption", "SR以上1枚確定"));
}
}
}
window.GachaSystem = {
getState: function () { return state; },
save: function () { saveData(state); },
updateUI: updateUI,
tryConsumeForPull: function (count) {
if (state.mode !== "real") return true;
if (count !== 10) return false;
if (state.gold < REAL_PULL_COST) {
var resBox = document.getElementById("gsResultText");
resBox.textContent = "";
var m1 = el("div", "", "ゴールドが足りません。");
var m2 = el("div", "", "（10連には 3,000ゴールドが必要です。右上の「＋」から購入できます）");
m2.style.cssText = "font-size:13px; color:#64748b; margin-top:6px;";
resBox.append(m1, m2);
document.getElementById("gsResultModal").classList.add("active");
return false;
}
state.gold -= REAL_PULL_COST;
saveData(state);
updateUI();
return true;
},
recordPullResults: function (pulledCards) {
var targetBucket = state.mode === "real" ? state.real : state.sim;
targetBucket.totalPulls += pulledCards.length;
pulledCards.forEach(function (card) {
var r = card.rarity;
if (targetBucket.rarityCount[r] !== undefined) {
targetBucket.rarityCount[r] += 1;
}
var cName = String(card.name || "").normalize("NFC").trim();
if (cName) {
targetBucket.cards[cName] = (targetBucket.cards[cName] || 0) + 1;
}
});
saveData(state);
}
};
if (document.readyState === "loading") {
window.addEventListener("DOMContentLoaded", function () {
injectShopUI();
updateUI();
});
} else {
injectShopUI();
updateUI();
}
})();
