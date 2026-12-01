# テスト構成

## 実行方法

```bash
pnpm run test          # 全テストを一度実行
pnpm run test:watch    # ウォッチモード
```

## ディレクトリ構成

```
tests/
├── setup.ts                          # Chrome API グローバルモック（全テスト共通）
└── unit/
    ├── utils/
    │   └── site-detection.test.ts    # サイト判定関数のユニットテスト
    ├── options/
    │   └── options.test.ts           # オプションページ（設定の読込・保存・リセット、フッター版数）のテスト
    ├── background/
    │   └── background.test.ts        # コンテキストメニュー作成のゲーティング等のテスト
    └── content/
        ├── auto-reenable.test.ts     # grace period（連続再生時の快適モード維持）のテスト
        ├── player-restore.test.ts    # プレースホルダーベースのプレーヤー復元テスト
        ├── click-toggle.test.ts      # 動画クリックの再生/一時停止トグル（二重トグル防止）のテスト
        ├── prime-captions-exempt.test.ts  # Prime Video字幕オーバーレイのexemptクラス付与テスト
        ├── prime-top-buttons.test.ts      # Prime Video上部ボタン行へのコントロールボタン挿入テスト
        ├── captions-controls-offset.test.ts  # カスタムコントロール表示中の字幕オフセット同期テスト
        ├── controls-hide-on-mouse-leave.test.ts  # マウス離脱監視によるコントロール自動非表示のテスト
        ├── vjs-captions.test.ts           # Video.js（TVer等）字幕表示要素の退避・復元テスト
        ├── settings.test.ts               # 設定の読み込み・反映（d-5）のテスト
        ├── settings-load.test.ts          # 起動時の設定読み込み（d-5）のテスト
        ├── settings-mobile-youtube.test.ts # m.youtube.com でのサイト別設定ゲーティングのテスト
        ├── resize-watcher.test.ts         # リサイズ・動画監視による自動解除（d-4、YouTube経路）のテスト
        └── resize-generic.test.ts         # リサイズによる自動解除（d-4、汎用経路）のテスト
```

## テスト環境

- フレームワーク: Vitest
- DOM環境: happy-dom
- 設定ファイル: `vitest.config.ts`
- セットアップ: `tests/setup.ts`（Chrome API mock）

## テスト対象と更新タイミング

| ソースファイル | テストファイル | 更新タイミング |
|---|---|---|
| `src/utils/site-detection.ts` | `tests/unit/utils/site-detection.test.ts` | 判定関数の追加・変更時 |
| `src/options.ts` | `tests/unit/options/options.test.ts` | 設定項目・保存/リセット・フッター版数表示の変更時 |
| `src/background.ts` | `tests/unit/background/background.test.ts` | コンテキストメニュー作成・メッセージ処理の変更時 |
| `src/content.ts`（m.youtube ゲーティング） | `tests/unit/content/settings-mobile-youtube.test.ts` | `isSiteEnabled` / YouTube 判定の変更時 |
| `src/content.ts`（grace period） | `tests/unit/content/auto-reenable.test.ts` | `disableComfortMode` / `checkVideoEnded` / `startGracePeriod` / `cancelGracePeriod` の変更時 |
| `src/content.ts`（プレーヤー復元） | `tests/unit/content/player-restore.test.ts` | `maximizeVideo` / `disableComfortMode` の復元ロジック変更時 |
| `src/content.ts`（クリック処理） | `tests/unit/content/click-toggle.test.ts` | `handleClick` / `startCursorDetection` の変更時 |
| `src/content.ts`（Prime Video字幕） | `tests/unit/content/prime-captions-exempt.test.ts` | `startPrimeCaptionsObserver` / `moveCaptionsToBody` の変更時 |
| `src/content.ts`（Prime Video上部ボタン） | `tests/unit/content/prime-top-buttons.test.ts` | `findPrimeTopButtonsContainer` / `addPrimeControlButton` の変更時 |
| `src/content.ts`（Video.js字幕） | `tests/unit/content/vjs-captions.test.ts` | `maximizeVideo` / `disableComfortMode` の Video.js 字幕処理変更時 |
| `src/content.ts`（字幕オフセット） | `tests/unit/content/captions-controls-offset.test.ts` | `setCustomControlsHidden` / `syncCaptionsOffsetWithControls` の変更時 |
| `src/content.ts`（マウス離脱監視） | `tests/unit/content/controls-hide-on-mouse-leave.test.ts` | `handleMouseMove` / 再生開始時の初期タイマー / 一時停止時の監視停止の変更時 |
| `src/content.ts`（設定の反映） | `tests/unit/content/settings.test.ts` / `tests/unit/content/settings-load.test.ts` | `loadSettings` / `applySettings` / `isSiteEnabled` / 設定で変わる挙動の変更時 |
| `src/content.ts`（リサイズ・動画監視） | `tests/unit/content/resize-watcher.test.ts` / `tests/unit/content/resize-generic.test.ts` | リサイズハンドラ / `maximizeVideo` / `startVideoWatcher` の変更時 |

## テスト更新が必要なタイミング

- `src/utils/site-detection.ts` に関数を追加・変更したとき
- 新しいサイトに対応したとき（`isTTFC` 等の判定関数追加）
- 既存判定ロジックの修正時
- `disableComfortMode` / `disableComfortModeByUser` の動作を変更したとき
- grace periodロジック（`startGracePeriod` / `cancelGracePeriod`）を変更したとき
- `maximizeVideo` / プレーヤー復元ロジックを変更したとき
- `handleClick` / クリックの伝播制御を変更したとき

## 命名規則

- ファイル名: `<対象モジュール名>.test.ts`
- `describe`: モジュール内の関数名またはテスト対象の機能名
- `it`: 「〜を検出する」「〜は false」「〜が発生しない」等、日本語で具体的な条件を記述

## 重要なテスト対象（必須）

- `isYouTube()` / `isTTFC()` / `isTTFCMovieStories()` / `isPrimeVideo()` — サイト判定の誤検出・見落としはユーザー影響が大きいため必ずテストする
- `disableComfortModeByUser()` — ユーザー操作時に即座に解除されることを保証する
- grace period — 動画終了後5秒以内に次の動画が再生されれば快適モードが維持され、タイムアウトすれば解除されることを保証する

## content.ts テストの注意事項

`content.ts` は Chrome 拡張機能 API と DOM に強く依存するため、以下の制約がある：

- テストは `happy-dom` 環境で実行される
- `chrome` グローバルは `tests/setup.ts` でモックされる
- `content.ts` はモジュールとしてキャッシュされるため、テスト間で状態が共有される
  - `beforeEach` で `__disableComfortModeByUser()` を呼んで状態をリセットする
- `video.videoWidth` / `video.videoHeight` は `Object.defineProperty` でモック値を設定する
- `vi.useFakeTimers()` で `setTimeout` をコントロールし、`await Promise.resolve()` でMutationObserver のマイクロタスクを処理する
