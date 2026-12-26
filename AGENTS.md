# text-cleaner 專案規則

此為獨立的 GitHub Pages Web App。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，按固定順序查 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一、二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。
- 使用者說「`收尾`」時依共用庫標準收尾 SOP 執行。

## 本專案分類與設計原則

- **類別**：(C) 通用型工具（無硬地區限定，不標記 `data-region`）。
- **裝置定位**：全裝置工具（行動裝置優先單手直覺＋桌面寬螢幕雙欄並排＋鍵盤快捷鍵友好）。
- **分享歸類（R053）**：純個人即時工具，分享按鈕置於「？」說明頁頂端（僅分享工具網址與簡介，絕不包含使用者文字）。
- **隱私底線**：使用者貼上或輸入的文字**僅留存於瀏覽器記憶體**，嚴禁寫入 `localStorage`、網址參數或統計端點；僅保存語系與清理規則偏好。
- **Beta 標記**：`version.js` 維持標準三位數 `v001`，頁首版號旁顯示低調 `· Beta` 與不可點擊純文字 `by TaiOne`。Beta 首版提供完整 `zh-TW` / `en` UI 並安全回退其他 16 語系；`tools/directory-names.json` 維持齊全 18 語在地短名。
- **離線單檔白名單**：`offline.html` 僅放行精確前綴 `https://peterkuo.github.io/webApps/feedback/` 供意見許願箱連結使用；`site.js` 僅於非離線單檔環境補掛 R042 公開清單連結。
- **禁止重寫自訂圖示**：`icons/app-{180,192,512}.png` 由專案版 `tools/icons.mjs` 產生，後續改版勿以範本加號圖示覆蓋。
