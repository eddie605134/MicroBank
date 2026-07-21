# MicroBank

Angular 22 micro-frontend banking workbench: Native Federation v4 (22.x) + Fastify BFF + pnpm workspaces + zod contracts + Tailwind. All data is simulated.

## 常用指令

- `pnpm dev` — 啟動 BFF + shell + 三個 remotes（各自獨立 port）
- `pnpm build` / `pnpm test` / `pnpm lint` — 全 workspace
- `pnpm --filter <app> dev` — 單獨啟動某個 app

## Monorepo 結構

```
apps/
  shell/           # 宿主：登入、導航、layout、runtime 載入 remotes (port 4200)
  mfe-accounts/    # Remote：帳戶總覽 (4201)
  mfe-transfers/   # Remote：轉帳中心 (4202)
  mfe-admin/       # Remote：行員後台 (4203)
  bff/             # Fastify BFF + in-memory mock core banking (3001)
packages/
  ui/              # design system（mb-* 元件）
  shared/          # zod contracts、auth 狀態、跨 remote 事件匯流排
docs/DEVLOG.md     # 開發日誌（每階段一則）
```

## 開工儀式（必守）

1. 每個 session 開工前：先讀 `docs/DEVLOG.md` 最後三則，再檢視 `.claude/skills/` 清單並宣告本次任務會用到哪些 skill。
2. 每完成一個開發階段：更新 DEVLOG、semantic commit（經 stage-verify skill 驗收後才可進入下一階段）。

## 鐵則

- Federation 設定一律依 `.claude/skills/native-federation/`（v4 API，禁止 v3 憑記憶寫法）。
- API 契約先在 `packages/shared/contracts/`（zod）定義，BFF 才能實作 handler。
- 跨 remote 共用 UI 一律來自 `packages/ui`；remote 之間禁止互相 import。
- TypeScript strict；semantic commits。
