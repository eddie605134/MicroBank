# MicroBank DEVLOG

每則格式：日期、完成事項、關鍵決策與理由、未解問題、下一步。新的在上面。

---

## 2026-07-21 — #1 第零步：Native Federation v4 查證 + .claude 工作環境

### 完成事項

- 查證 Native Federation v4 與 Angular 當前版本（結論如下）
- 建立 `.claude` 工作環境：CLAUDE.md、四個 skills（native-federation / design-system / bff-contract / stage-verify）、hooks（secrets 保護、ts 檢查、action log）、reviewer subagent、本 DEVLOG

### 查證結論（federation 相關程式碼一律以此為準，禁止 v3 記憶寫法）

- **版本**：Angular 最新穩定 `22.0.7`；`@angular-architects/native-federation` 最新 `22.0.6`。版號跟隨 Angular 主版號（Angular 22.x ↔ NF 22.x）。本專案採 Angular 22 + NF 22。
- **v4 遷移**：專案已從 `angular-architects/module-federation-plugin` 遷移到新 repository `github.com/native-federation/angular-adapter`（v3 舊 repo 棄用）。core 拆為 `@softarc/native-federation` v4 與新的 `@softarc/native-federation-orchestrator`；底層 esbuild + `es-module-shims` 2.x（無 webpack）。Angular 20/21 可用 `@angular-architects/native-federation-v4` 提前採用 v4；Angular 22 起基底套件即 v4。
- **API 寫法**（詳見 `.claude/skills/native-federation/reference.md`）：
  - scaffold：`ng g @angular-architects/native-federation:init --project <p> --port <n> --type dynamic-host|remote`
  - 設定檔 `federation.config.mjs`：`withNativeFederation` + `shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' })` + `skip` rxjs 子路徑
  - remote entry 為 **`remoteEntry.json`**（metadata，非 v3 的 .js）；host manifest `federation.manifest.json` 於**執行期** fetch
  - 兩段式 bootstrap：`main.ts` 跑 `initFederation()` 後動態 `import('./bootstrap')`
  - 載入：`loadRemoteModule('<remote>', './<exposed>')`
- **Zoneless**：Angular 21 起新專案預設 zoneless，v22 宣告穩定、新元件預設 OnPush → 本專案直接採 zoneless。

### 關鍵決策與理由

- Hooks 的 tsc/prettier 檢查設為「回報不阻擋」（exit 0）：多檔連續編輯時中間態必然暫時報錯，阻擋會癱瘓開發流；錯誤仍會印出供即時修正。
- `.env.example` 明確排除在 secrets 保護外（規格要求要有此檔）。
- Remote exposes 統一曝露 `'./routes'`（route 陣列）而非單一 component：讓每個 remote 內部保有自己的子路由自由度。

### 未解問題

- native-federation.com 部分文件頁（v3-vs-v4.html）抓取 404，API 以 angular-adapter repo README 與 npm metadata 為準；若後續遇到 orchestrator 進階 API 需求再回頭查。

### 下一步

- 階段 2：pnpm workspace + 四個 Angular app + federation 打通（shell 載入三個空殼 remote）——全案風險最高的一步。
