---
name: stage-verify
description: Use when 一個開發階段的功能完成、準備收尾時執行階段驗收（測試、lint、手動驗證清單、DEVLOG、semantic commit）。NOT for 日常單檔修改（直接改即可）。
---

# 階段驗收程序

## CRITICAL 停止句

**驗收未全數通過前，禁止開始下一階段的任何實作。**

## 程序（依序）

1. `pnpm -r test` —— 全部綠。
2. `pnpm -r lint`（若該階段已設 lint）+ `tsc --noEmit` 各 workspace 無錯。
3. 手動驗證清單：對照本階段在專案規格中的驗收條件逐條驗證（起 dev server 實際操作，不能只靠測試綠就過）。
4. 更新 `docs/DEVLOG.md`：日期、完成事項、關鍵決策與理由、未解問題、下一步。
5. Semantic commit（`feat:` / `chore:` / `docs:`…），訊息含階段名稱。

## 驗收失敗時

記錄失敗項目 → 修復 → 從第 1 步重跑，不可跳步。
