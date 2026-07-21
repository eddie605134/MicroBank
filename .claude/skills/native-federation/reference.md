# Native Federation v4 API 對照（2026-07-21 查證）

來源：native-federation.com、github.com/native-federation/angular-adapter、npm registry。

## 版本事實

- Angular latest：`22.0.7`；`@angular-architects/native-federation` latest：`22.0.6`（版號跟隨 Angular 主版號）。
- Angular 20/21 若要用 v4，裝 `@angular-architects/native-federation-v4`；Angular 22 起 v4 就是基底套件本身。
- 內部依賴：`@softarc/native-federation` ^4.x、`@softarc/native-federation-orchestrator` ^4.x、`es-module-shims` ^2.x、esbuild。
- Angular 21 起新專案預設 zoneless；v22 宣告 zoneless 穩定、新元件預設 OnPush。

## 安裝與 scaffold

```bash
npm i @angular-architects/native-federation -D
ng g @angular-architects/native-federation:init --project shell --port 4200 --type dynamic-host
ng g @angular-architects/native-federation:init --project mfe1  --port 4201 --type remote
```

## federation.config.mjs（remote）

```js
import { withNativeFederation, shareAll } from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'mfe1',
  exposes: { './routes': './apps/mfe1/src/app/app.routes.ts' },
  shared: { ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }) },
  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket'],
});
```

host 同上但無 `exposes`。

## federation.manifest.json（host 的 public/）

```json
{ "mfe1": "http://localhost:4201/remoteEntry.json" }
```

注意：v4 的 remote entry 是 **`remoteEntry.json`**（metadata JSON），不是 v3 webpack 時代的 `remoteEntry.js`。

## Bootstrap（兩段式）

```ts
// main.ts (host)
import { initFederation } from '@angular-architects/native-federation';
initFederation('federation.manifest.json')
  .catch(console.error)
  .then(() => import('./bootstrap'))
  .catch(console.error);

// main.ts (remote)：initFederation() 不帶參數
```

## Runtime 載入

```ts
import { loadRemoteModule } from '@angular-architects/native-federation';

export const APP_ROUTES: Routes = [
  {
    path: 'accounts',
    loadChildren: () => loadRemoteModule('mfe-accounts', './routes').then(m => m.routes),
  },
];
```

## 已知坑

- `loadRemoteModule` 失敗會 reject —— shell 必須 catch 並給降級 UI（本專案的錯誤卡片 + 重試）。
- dev 時 remote 要先起，host fetch 不到 manifest 內的 remoteEntry.json 會在 console 報錯但不會擋 shell 本身。
- esbuild-based：無 webpack，任何 webpack module federation 的文章/寫法都不適用。
