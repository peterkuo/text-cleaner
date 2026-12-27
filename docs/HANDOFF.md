# text-cleaner 接手紀錄

## 目前狀態（2026-12-26）

- **狀態**：**已完成本機交付與驗收，待 GH 發布員統一建倉發布**。
- **版號**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。
- **分支與遠端**：本機獨立 Git 倉 `main` 分支（**尚未建立 GitHub 遠端倉、未 push、未啟用 Pages、未投遞 `directory-queue`**，嚴守新 App 首發 GH 單線解耦原則）。
- **Local 清單**：已登記 `catalog.mjs --add text-cleaner`。

## 待 GH 發布員接手資訊

- **目標儲存庫**：`peterkuo/text-cleaner`（公開、純靜態 `main` 根目錄部署 GitHub Pages）
- **預計正式網址**：`https://peterkuo.github.io/text-cleaner/`
- **英文 About 建議**：`Clean broken PDF lines, chat timestamps, duplicate rows, stray spaces and URL tracking parameters 100% locally in your browser.`
- **18 語公開清單名稱**：已於 `tools/directory-names.json` 填齊並通過 `validateDirectoryNames`。
- **公開清單分類與標記**：文字／日常工具；通用型工具（無硬地區限定，**不加** `data-region`），同步加上低調 `Beta` 標籤。
- **單線發布步驟**：確認本機工作區乾淨 → 建倉並推送 `main` → 啟用 Pages → 驗證正式站 `index.html`、`version.js`、`offline.html` 與 GoatCounter `/text-cleaner/` → 投遞 `directory-queue`。

## 施工前查核與適用條件

- **查核日期**：2026-12-26（依使用者全權授權建立全新 Beta 首版）。
- **主要裝置**：全裝置工具（行動裝置 `390×844` 首屏完整涵蓋 4 預設、輸入區、統計、結果區、複製結果與規則折疊開關；桌面 `1280×800` 雙欄並排輸入／輸出且規則面板預設展開）。
- **分類與例外**：
  - (C) 通用型工具，不標記 `data-region`。
  - **Beta 首版語系策略**：`zh-TW` 與 `en` 提供完整介面與範例文字，其餘 16 語系保留在地化 Help／更新／授權／回饋文案並安全回退英文操作介面；`tools/directory-names.json` 已填齊 18 語簡短在地名稱。轉正（移除 Beta）前應補齊其餘 16 語工具 UI 翻譯並通過 5 角色黑盒假人驗貨（Persona QA）。
  - **R053 分享二分**：純個人即時工具，分享按鈕收進「？」說明頁頂端，只分享工具網址與簡介，不含使用者文字。
  - **R098 / R099**：全域 `#toast` 使用 Top Layer `popover="manual"`；「清空」提供 4.5 秒可點擊「復原」按鈕，且視覺使用低調赭紅區別於主綠色「複製結果」。
  - **R100 頂列減肥**：語言選單 `#language` 與分享鍵 `#shareTool` 收折於「？」頂端，頂列維持極簡 `標題 + v001 · Beta by TaiOne + ?`。
  - **離線白名單與 R042 協調**：`offline.html` 僅放行 `https://peterkuo.github.io/webApps/feedback/?...` 前綴以符合 `publishing.md` 嚴格離線檢查；公開清單連結 `#moreApps`（`https://peterkuo.github.io/webApps/`）由 `site.js` 於線上／已安裝版掛載於說明底部。

## 核心檔案分工與資料保存

- `cleaner.js`：純本機文字清理引擎（無外部依賴，瀏覽器與 Node 共用），含 4 預設、10 項布林規則、2 項模式選單（全半形與排序）、範例文字與 LCS 行差異計算。
- `app.js`：UI 狀態、安全 `localStorage`（`text-cleaner.state`，`schemaVersion: 1`，**僅儲存清理規則偏好與 `text-cleaner.language` 語系，絕不儲存貼上之私人文字**）、Top Layer Toast/Undo、鍵盤快捷鍵與全域錯誤逃生橫幅。
- `index.html` / `style.css` / `locales.js`：極簡無印紙感介面、等寬數字防抖動、18 語字典（`zh-TW`/`en` 完整 + 16 語回退）。
- `site.js`：SW 註冊與手動更新保護（有草稿時不自動重載）、線上版 R042 目錄連結、GoatCounter `/text-cleaner/` 統計。
- `tools/icons.mjs`：專案專屬深森林綠幾何文字行＋勾選圖示（`icons/app-{180,192,512}.png`）。
- `tools/verify.mjs`：涵蓋範本 19 項規範檢查＋`cleaner.js` 核心演算法單元測試。
- `offline.html`：由 `node tools/offline.mjs`／`node tools/prepare-preview.mjs` 產生之單檔離線版。

## 本機預覽、測試與驗收指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node ../webapp-kit/tools/stability-lint.mjs text-cleaner
node ../webapp-kit/tools/stability-smoke.mjs text-cleaner
```

## 已測項目與結果（2026-12-26）

- `node tools/prepare-preview.mjs`：`Preview v001`，已重建 `offline.html`。
- `node --test tools/verify.mjs`：**25/25 PASS**（含 19 項範本規範檢查、18 語 `directory-names.json` 驗證、`offline.html` 嚴格許願箱白名單驗證、以及 6 組 `cleaner.js` 核心演算法單元測試）。
- `node ../webapp-kit/tools/stability-lint.mjs text-cleaner --strict`：**PASS（0 error, 0 warn）**。
- `node ../webapp-kit/tools/stability-smoke.mjs text-cleaner`（經 `concurrency-gate.mjs` 排隊）：**PASS（5/5 gates）**。
- 深度無頭瀏覽器 CDP 巡檢（經 `concurrency-gate.mjs`）：
  - 手機 `390×844`：11 個可見控制項全過 Hit-Test、零水平溢位、主按鈕「複製結果」底部 `717px`（`.seg-btn` 隨後補齊至 `44px` 後仍完整落於首屏內）、頁首顯示 `v001 · Beta by TaiOne`。
  - 互動流程：載入範例（`260 → 209 (−51)` 字元、`12 → 6 (−6)` 行、追蹤碼 `−3`、隱形字元 `−1`）→ 切換差異檢視（`del: 9, add: 3`）→ 清空觸發 Top Layer 復原 Toast → 點擊復原完整還原 `260` 字元。
  - 語系切換：`zh-TW`（`文字清潔器`、`ltr`）、`de`（`Textbereiniger`、`ltr`）、`ar`（`منظف النصوص`、`rtl`）對話框與主頁均零溢位，許願箱網址帶正確 `?app=text-cleaner&v=v001&lang=...`。
  - 桌面 `1280×800`：規則面板預設展開、零溢位。
  - `file://` 實開 `offline.html`：離線載入與清理正常、僅保留 `#feedback` 外部連結、零 `console.error`/`pageerror`。

## 已知限制與下一步

1. **Beta 轉正待辦**：補齊其餘 16 語系工具控制項翻譯，並執行 5 角色黑盒假人驗貨（Persona QA）。
2. **實機待測**：iPhone Safari / iPadOS 主畫面加入與手動更新、Android Chrome 安裝與剪貼簿權限行為、軟鍵盤彈出時輸入區捲動表現。
3. **LINE／PDF 格式邊界**：特殊 PDF 多欄排版與自訂聊天 App 格式尚未納入，可視後續使用者回饋（許願箱）迭代強化。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T18:51:16.550Z
- **GitHub 儲存庫**：https://github.com/peterkuo/text-cleaner（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/text-cleaner/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs text-cleaner --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
