---
name: bff-contract
description: Use when 新增/修改任何 API endpoint、request/response 型別或錯誤格式。規範 zod 契約單一來源流程（contracts 先行、BFF 與前端共用同一份 schema）。NOT for UI 元件（用 design-system skill）。
---

# BFF 契約管理（packages/shared/contracts）

## CRITICAL 停止句

**BFF 新增 endpoint 時，未先在 `packages/shared/contracts/` 定義 zod schema 前，禁止實作 handler。**

## 單一來源流程

1. 在 `packages/shared/contracts/<domain>.ts` 定義 zod schema（request params/query/body + response）。
2. 前端用 `z.infer<typeof XxxSchema>` 推導型別，**不手寫 interface 重複定義**。
3. BFF handler 用同一份 schema `parse` 驗證輸入與（dev 模式）輸出。

## REST 路徑慣例

- 資源複數名詞：`/accounts`、`/accounts/:id/transactions`、`/transfers`、`/payees`
- 行員操作動詞放尾段：`/admin/customers/:id/lock`
- 分頁/篩選一律 query string：`?page=1&pageSize=20&from=...&to=...&category=...&q=...`

## 統一錯誤格式

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [] } }
```

- code 為 SCREAMING_SNAKE 列舉（`VALIDATION_ERROR`、`UNAUTHORIZED`、`FORBIDDEN`、`NOT_FOUND`、`OTP_INVALID`…），定義在 contracts 的 `errors.ts`。
- zod 驗證失敗 → 400 + `VALIDATION_ERROR`，`details` 放 zod issues。
- 所有 handler 不得丟裸字串錯誤；一律經統一 error handler 轉成此格式。

## 認證

- JWT（模擬）：`role: 'customer' | 'staff'`；staff-only 路由掛 preHandler 驗 role。
