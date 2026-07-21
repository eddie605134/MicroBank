---
name: design-system
description: Use when 建立或修改任何跨 remote 使用的 UI 元件、樣式 tokens 或元件 API。規範 packages/ui 的元件寫法（standalone + signals、mb-* 前綴）與依賴邊界。NOT for federation 設定（用 native-federation skill）。
---

# Design System 規範（packages/ui）

## 鐵則

1. 所有跨 remote 使用的 UI 元件**只能**來自 `packages/ui`（`@microbank/ui`）。
2. **不允許 remote 之間直接 import 彼此的元件**——需要共用就下沉到 packages/ui。
3. 元件 selector 一律 `mb-*` 前綴（`mb-button`、`mb-card`、`mb-table`…）。

## 元件寫法

- Standalone components（不建 NgModule）。
- Inputs/outputs 用 signals API：`input()`、`input.required()`、`output()`、`model()`。
- `ChangeDetectionStrategy.OnPush`（v22 預設，不要改回 Eager）。
- 模板用新版控制流：`@if` / `@for`（`track` 必填）/ `@switch`。
- 樣式：Tailwind utility classes；design tokens（色彩、間距、圓角）定義在 packages/ui 的 Tailwind preset，apps 只 extend 這份 preset，不各自定義色票。

## 基礎元件清單

`mb-button`、`mb-card`、`mb-table`（泛型 + 分頁）、`mb-field`（label + error 包裝）、`mb-drawer`、`mb-confirm-dialog`、`mb-badge`、`mb-spinner`、`mb-error-card`（remote 降級用，含重試 output）。

## 測試

每個元件至少一個 Vitest 冒煙測試（render + 關鍵 input/output）。
