---
name: native-federation
description: Use when 修改任何 federation 設定、新增/調整 remote、共享依賴、manifest 或 shell 載入流程。提供 Native Federation v4 (22.x) 的設定慣例、singleton 清單、runtime 載入流程與偵錯方法。NOT for UI 元件規範（用 design-system skill）。
---

# Native Federation v4 慣例（MicroBank）

版號跟隨 Angular：Angular 22.x ↔ `@angular-architects/native-federation` 22.x。
新 repository：`github.com/native-federation/angular-adapter`（v3 舊 repo 已棄用，禁止 v3 寫法）。
完整 API 對照見本資料夾 `reference.md`。

## CRITICAL 停止句

**新增任何共享依賴前，未先確認 shell 與所有 remotes 的該套件版本一致（`pnpm why <pkg>` 逐一檢查），禁止修改 federation 設定。**

## 必須 singleton 共享的套件

`@angular/core`、`@angular/common`、`@angular/router`、`rxjs`、`@microbank/shared`

- 為什麼：Angular 的 DI 容器、RxJS 的 Symbol、shared 內的 signals 狀態都依賴「同一份模組實例」。版本不一致或非 singleton 會造成：兩份 Angular runtime（`NG0203` injection context 錯誤）、事件匯流排收不到跨 remote 事件、auth 狀態分裂。
- 偵錯方法：DevTools Network 看同一套件是否被載入兩次（不同 URL）；`strictVersion: true` 會在 console 直接報版本衝突錯誤，優先看它。

## 設定慣例

- 設定檔：各 app 根目錄 `federation.config.mjs`，用 `withNativeFederation` + `shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' })`，`skip` rxjs 子路徑（ajax/fetch/testing/webSocket）。
- Remote exposes 命名：一律 `'./routes'` 曝露 route 陣列（不曝露單一 component），shell 用 `loadChildren` 掛載。
- Manifest：shell 的 `public/federation.manifest.json`，key 為 remote 名稱（`mfe-accounts` 等），value 指向 `http://localhost:<port>/remoteEntry.json`（**是 .json 不是 .js**）。執行期 fetch，不可 build-time 寫死。
- Bootstrap 兩段式：`main.ts` 只做 `initFederation(...)` 然後動態 `import('./bootstrap')`；真正的 `bootstrapApplication` 在 `bootstrap.ts`。

## 本機多 port 配置

shell 4200 / mfe-accounts 4201 / mfe-transfers 4202 / mfe-admin 4203 / bff 3000。
remote 先起、shell 後起；只重啟某個 remote 時 shell 不用重建，重新整理即載到新版。
