# MicroBank DEVLOG

每則格式：日期、完成事項、關鍵決策與理由、未解問題、下一步。新的在上面。

---

## 2026-07-21 — #9 階段 9：README + 收尾

### 完成事項

- 英文 README：Mermaid 架構圖與 runtime 載入流程、「為什麼微前端」（五家台灣銀行網銀開發的組織現實作為動機 + 誠實的取捨與「何時不該用」）、NF v4 vs Webpack Module Federation 選型、共享依賴策略（singleton 清單 + 版本偏移政策）、跨 remote 通訊選型比較表、獨立部署演示腳本（一步步指令）、AI-Assisted Development Setup、模擬資料免責聲明
- 總驗收：`pnpm dev` 一鍵啟動（BFF + 四前端）後，12 項階段 5 E2E 全數通過

### 驗收標準對照（規格 → 結果）

- ✅ `pnpm dev` 一鍵啟動、登入後三 remote 可用
- ✅ 關掉 mfe-admin → 其餘正常、admin 顯示錯誤卡片 + 重試（dev 與 docker 皆演練）
- ✅ 只重建 mfe-transfers → shell 不動（容器 StartedAt / dist mtime 未變）→ 重新整理見新版
- ✅ customer 看不到也進不去 /admin（導航隱藏 + canMatch 守衛 + in-app 導向驗證）
- ✅ 轉帳完成 → 帳戶總覽餘額與明細即時更新（跨 remote 事件，未重新整理）
- ✅ 錯誤格式請求 → 統一錯誤格式（curl 與 E2E 皆驗）
- ✅ TypeScript strict、semantic commits 階段化、DEVLOG 與階段一一對應、第一則為 v4 查證結論

### 專案完成。累計：9 commits、33 單元/整合測試、35+ 項瀏覽器 E2E 檢查點。

---

## 2026-07-21 — #8 階段 8：降級演練 + docker-compose 四源獨立部署

### 完成事項

- Shell 降級元件改用 `mb-error-card`（design system 一致性）
- `docker-compose.yml`：4 個 nginx 獨立源（shell :8090、remotes :8081-8083）+ BFF 容器 :3001（multi-stage Dockerfile，monorepo context）
- Runtime manifest 覆蓋：`deploy/federation.manifest.docker.json` mount 蓋掉 build 產物內的 manifest——同一份 shell build 不改一行就指向 docker 源，證明「執行期讀 manifest」的價值
- Remote nginx 設 `Access-Control-Allow-Origin: *`（shell 跨源 fetch remoteEntry.json 與 chunks）
- **獨立部署演練 ✅**：改 mfe-transfers 文案 → 只重建/重啟 mfe-transfers → shell 容器 StartedAt 與 dist mtime 皆未變 → 重新整理即見新版
- **降級演練 ✅**：`docker stop mfe-admin` → /admin 顯示錯誤卡片與重試，accounts / transfers 完全不受影響
- 全 workspace 33 測試綠

### 關鍵決策與理由

- Shell 對外 port 用 8090：8080 已被本機其他服務佔用（同 3000 的教訓——demo 不搶常用 port）。
- 前端靜態檔用 bind mount 而非 build 進 image：demo 迭代快；注意 `ng build` 會重建 dist 目錄，需 `docker compose restart <svc>` 讓 nginx 重新解析 mount（寫進 README 部署腳本）。
- E2E 發現的邊界：staff 登入時 /accounts、/transfers 是空清單（staff 無客戶帳戶），remote 仍正常掛載——屬預期行為。

### 未解問題

- 無。

### 下一步

- 階段 9：README（英文、含架構圖與演示腳本）+ 收尾。

---

## 2026-07-21 — #7 階段 7：mfe-admin 行員後台 + 權限守衛驗證

### 完成事項

- 客戶列表：分頁、姓名/Email/客戶編號搜尋、狀態 badge
- 客戶詳情 drawer：基本資料、各帳戶狀態、最近登入紀錄（裝置/IP/成敗）
- 操作（皆需 `mb-confirm-dialog` 二次確認 + **必填原因**）：鎖定/解鎖帳戶、重置模擬 OTP；成功後寫入 BFF 稽核紀錄
- 稽核紀錄頁：時間/操作人/操作/對象/原因，分頁
- 驗收（Playwright 12 項全過）：staff 才看得到 admin；鎖定後客戶登入被擋（`ACCOUNT_LOCKED`）、解鎖後恢復；稽核紀錄完整含操作人與原因；無原因時確認鈕停用

### 關鍵決策與理由

- 鎖定客戶會連動鎖定其所有帳戶（BFF 端 `setCustomerLock`），登入與轉帳雙雙被擋——狀態單一來源在 BFF，前端只呈現。
- 操作原因必填由 UI（confirm dialog `requireReason`）與 contracts（`LockCustomerSchema.reason min(1)`）雙層強制。

### 未解問題

- 無。

### 下一步

- 階段 8：降級處理演練 + docker-compose 模擬四個獨立部署源 + 獨立部署驗證（只重建 mfe-transfers）。

---

## 2026-07-21 — #6 階段 6：mfe-transfers + 跨 remote 事件

### 完成事項

- 轉帳精靈五步驟（響應式表單、每步驟驗證）：選來源帳戶（僅可轉的活存）→ 對象/金額/備註（餘額上限檢查）→ 確認摘要 → 模擬 OTP（畫面顯示 otpHint、錯誤碼重輸）→ 結果頁（新餘額 + 再轉一筆）
- 約定帳號管理：列表、新增/編輯（表單驗證）、刪除（mb-confirm-dialog 二次確認）
- **跨 remote 事件實證**：轉帳完成 `emitEvent('transfer:completed')` → 不重新整理切到 /accounts，餘額與交易明細已更新——證明 `@microbank/shared` 經 federation singleton 共享後，模組層級 signal 就是同一份實例
- 驗收：Playwright 11 項 E2E 全過；全 workspace 33 測試綠

### 關鍵決策與理由

- **修 BFF CORS**：`@fastify/cors` 預設 methods 只有 GET/HEAD/POST，PUT/DELETE 的 preflight 被擋（vitest 用 inject 不走 CORS 所以測試沒抓到）——瀏覽器 E2E 抓到的典型盲區，記入教訓：跨源行為必須用真瀏覽器驗。
- OTP 在 demo 直接回傳給前端顯示（`otpHint`）：模擬簡訊而不用真的發送通道；README 免責聲明涵蓋。
- 轉帳來源僅限活存：信用卡在 BFF 端也擋（422），前端過濾 + 後端防禦雙層。

### 未解問題

- 無。

### 下一步

- 階段 7：mfe-admin（客戶列表/詳情、鎖定/解鎖 + 稽核、重置 OTP）+ staff 權限驗證。

---

## 2026-07-21 — #5 階段 5：shell 登入/guards + shared API client + mfe-accounts

### 完成事項

- `@microbank/shared/api`：fetch-based API client（singleton 共享）——統一 base URL、自動帶 Bearer、統一錯誤解析（`ApiClientError`）、401 → refresh → 重試一次
- Shell：登入頁（帳密 + 模擬 OTP 響應式表單、欄位/伺服器錯誤顯示、demo 帳號提示）、`authGuard`（canMatch → /login）、`staffGuard`（/admin 限 staff）、topbar（使用者名稱、登出、admin 連結僅 staff 可見）
- mfe-accounts 完整功能：三帳戶卡片（型別 badge、餘額、鎖定標示、選取切換）、交易明細表（分頁 10 筆/頁、日期範圍、類別、關鍵字篩選）、單筆交易詳情 drawer、幣別格式化（TWD/USD）
- 跨 remote 事件的接收端先接好：`transfer:completed` → 重載帳戶與交易（發送端在階段 6）
- `mb-table` 增加 `clickableRows`/`rowClick`
- 驗收：Playwright（系統 Chrome）12 項 E2E 全過；全 workspace 33 測試綠

### 關鍵決策與理由

- **API client 用 fetch 而非 HttpClient**：放在 shared singleton，shell 與所有 remotes 免各自接 interceptor，行為天然一致；代價是不進 Angular DI/測試攔截生態，demo 規模可接受。
- **JWT memory-only 的可見後果**：整頁重新整理即登出（直接輸入 /admin URL 一律回 /login）；這是刻意的安全取捨，README 會說明。
- 交易面板用 `computed` snapshot + `effect` 觸發載入；切換帳戶時先重置頁碼避免多餘 fetch。

### 未解問題

- E2E 腳本目前放 scratchpad（驗收工具，不進 repo）；若要進 repo 需加 playwright devDep 與 CI，留待收尾評估。

### 下一步

- 階段 6：mfe-transfers（多步驟轉帳表單 + 約定帳號 CRUD + 發送 `transfer:completed` 事件），並驗證跨 remote 事件在 federation singleton 下實際生效。

---

## 2026-07-21 — #4 階段 4：packages/ui design system + Tailwind 接線

### 完成事項

- `packages/ui`：Angular library workspace（ng-packagr build、`ng test` 用 v22 內建 Vitest builder）
- 元件（全部 `mb-*`、standalone、signals inputs/outputs、OnPush）：`mb-button`（variant/size/loading）、`mb-card`、`mb-badge`、`mb-spinner`、`mb-field`（label/hint/error 包裝）、`mb-table`（泛型欄位 + `mbCell` 自訂 cell template + 分頁）、`mb-drawer`、`mb-confirm-dialog`（支援 requireReason，供行員稽核操作）、`mb-error-card`（降級 + 重試）
- Design tokens：`packages/ui/theme.css` 用 Tailwind v4 `@theme` 定義（`--color-mb-*`、`--radius-mb*`），四個 app 的 `styles.css` 匯入同一份——Tailwind utilities 與元件內 `var(--color-mb-*)` 共用同一組色票
- 四個 app 接上 Tailwind 4（`.postcssrc.json` + `@tailwindcss/postcss`）
- 驗收：ui 5 測試綠；四 app + shared + bff 全部 build/test 綠；federation shared 清單確認含 `@microbank/shared/*` 與 `@microbank/ui`（singleton）

### 關鍵決策與理由

- **ui 以「built library」被消費**（ng-packagr dist），不是 source + tsconfig paths：Angular CLI esbuild 拒絕編譯 app root 之外的 source（`is outside of root` 硬檢查）；每個 app 是獨立 CLI workspace，Nx 式 source 共享行不通。pnpm 拓撲順序保證 ui 先 build。
- **ui 元件樣式不用 Tailwind utilities**，用 component CSS + design token 變數：dist 裡的 class 不會被 app 的 Tailwind content scan 掃到，utility 會缺；token 變數則由 app 端 Tailwind 從 theme.css 產出，天然共用。
- `@microbank/ui` 一併經 federation 共享（無狀態但省 payload）；`@microbank/shared` 為 singleton 是硬需求（auth 狀態 + 事件匯流排）。

### 未解問題

- ui watch mode 未接進 `pnpm dev`（改 ui 需重跑）；對 demo 可接受，README 註明。

### 下一步

- 階段 5：mfe-accounts 完整功能（帳戶卡片、交易明細表、詳情 drawer）。

---

## 2026-07-21 — #3 階段 3：shared contracts + Fastify BFF + mock 資料層 + auth

### 完成事項

- `packages/shared`（`@microbank/shared`）：zod 契約單一來源（common/auth/accounts/transfers/admin + 統一錯誤格式）、in-memory auth 狀態（signals）、跨 remote 事件匯流排（signals，階段 6 使用）；tsc 編譯到 dist、subpath exports（`/contracts`、`/auth`、`/events`）
- `apps/bff`（Fastify 5 + TS strict）：`/auth/login`（帳密 + 模擬 OTP `000000`）、`/auth/refresh`、`/accounts`、`/accounts/:id/transactions`（分頁 + 日期/類別/關鍵字篩選）、`/transfers` 兩段式 OTP 流程、`/payees` CRUD、`/admin/*`（staff-only：客戶列表/詳情/鎖定/重置 OTP/稽核紀錄）
- Mock 資料層：mulberry32 固定 seed=42 + 固定時間錨點（2026-07-01），3 客戶 × 3 帳戶 × 55-70 筆交易，台灣在地商家名稱；完全可重現
- 測試：shared 6 + bff 16 全綠；curl 冒煙驗證（登入、取帳戶、統一錯誤格式、篩選、403）

### 關鍵決策與理由

- **BFF port 3000 → 3001**：本機 3000 已被其他服務佔用（EADDRINUSE）；demo 專案不該跟開發者常用 port 打架。
- **事件匯流排選 signals 而非 CustomEvent**：`@microbank/shared` 經 federation singleton 共享，模組層級 signal 天然就是全 remote 同一份，有型別、且與 zoneless/OnPush 變更偵測直接整合；代價是僅限共享此模組的 Angular remotes（本專案成立）。若未來要混不同框架的 remote，才需要換 `window` CustomEvent。
- **JWT 只存 memory**（shared auth-store）：localStorage 可被 XSS 讀走；memory-only 的代價是重新整理要重登，銀行情境可接受。
- Seed 用固定時間錨點而非 `Date.now()`：資料不隨執行日期漂移，測試斷言與 demo 截圖穩定。
- refresh token 標記 `type: 'refresh'`，`authenticate` 拒收 refresh token 當 access token 用。

### 未解問題

- BFF 尚無 rate limit / helmet 等（demo 範圍外，README 免責聲明會提）。
- 首次冒煙測試誤殺了使用者佔用 3000 的既有 process——已在對話中告知。

### 下一步

- 階段 4：`packages/ui` design system（Tailwind preset + mb-* 基礎元件）。

---

## 2026-07-21 — #2 階段 2：monorepo 骨架 + federation 打通

### 完成事項

- pnpm workspace（`apps/*`、`packages/*`）+ root scripts（`dev`/`build`/`test`/`lint`）
- 四個 Angular 22.0.7 app（shell 4200 / mfe-accounts 4201 / mfe-transfers 4202 / mfe-admin 4203），各自獨立 CLI workspace
- Native Federation 22.0.6 schematic 打通：三個 remote 曝露 `./routes`，shell 於執行期 fetch `public/federation.manifest.json` 後 `loadRemoteModule`
- Shell 基本 layout（導航 + router-outlet）與 `RemoteError` 降級元件（loadChildren catch → 錯誤卡片 + 重試）
- 驗收（headless Chrome 實測）：三個 remote 全部 runtime 載入成功；kill mfe-admin 後 `/admin` 顯示錯誤卡片、`/accounts` 完全不受影響；四個 app 測試綠

### 關鍵決策與理由

- **每個 app 是獨立 Angular CLI workspace**（非單一 workspace 多 projects）：貼合「獨立開發、獨立部署」的微前端敘事，每個 app 有自己的 angular.json 與依賴宣告；版本一致性交給 pnpm workspace 同版號 + federation `strictVersion` 把關。
- **Node 24.18.0（nvm，`.nvmrc`）**：Angular 22 要求 Node `^22.22.3 || ^24.15.0 || >=26`，機器預設 22.11.0 不符。未改使用者預設版本，指令以 PATH 前綴切換。
- **exposes 統一 `./routes`**：remote 曝露 route 陣列而非單一元件，內部保留子路由自由度；shell 用 `loadChildren` 掛載。
- 降級重試用整頁 reload：Angular 對失敗的 `loadChildren` 結果會快取在 session 中，純 router 重導不會重新 fetch remote。

### 未解問題

- 產生的 `zone.js` 不存在依賴中（v22 zoneless 預設）✅；但 remotes 尚未接 Tailwind / shared / ui——後續階段處理。
- `pnpm dev` 的 bff filter 還指不到東西（階段 3 才建 BFF）。

### 下一步

- 階段 3：`packages/shared` contracts（zod）+ Fastify BFF + mock 資料層 + auth。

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
