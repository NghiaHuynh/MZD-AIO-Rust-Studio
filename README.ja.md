<div align="center">

# MZD-AIO Rust Studio

**Mazda Connect (CMU) カスタマイズ設定ツール、5ステップ連携パイプライン、800×480 ライブプレビュー、Rust + Tauri v2 ソース＆USB ZIP 生成スタジオ。**

[English](README.md) · [Tiếng Việt](README.vi.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md)

</div>

---

## このプロジェクトについて (About)

**MZD-AIO Rust Studio** は、従来の [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO)（Electron + AngularJS）を、軽量かつ型安全な **Rust + Tauri v2** アーキテクチャとして再設計するための Web ワークスペースです。

ブラウザ上からネイティブ Rust バイナリのビルドや物理 USB メモリへの直接書き込みは行えないため、本ツールは**連携した 5 ステップ（`01 → 05`）**の設定・整合性チェック・パッケージ生成を担当します。Rust コードや POSIX `sh` スクリプトのプレビュー、ユーザー提供の **Android Auto（`headunit` ARMv7 ELF32）** バイナリの検証、`800×480` CMU 画面シミュレーション、および `SHA-256` チェックサム付きの 2 つの `.zip`（`*_USB.zip` と `*-tauri-v2.zip`）のローカル生成に対応しています。

- **技術スタック:** React 19、TypeScript、Vite、Tailwind CSS v4、JSZip、Web Crypto API (`SHA-256`)
- **生成ターゲット:** Rust + Tauri v2 (`serde`, `sha2`, `hex`, `zip`, `thiserror`) + BusyBox POSIX `sh`
- **プライバシー:** すべてのパッケージ生成はブラウザ内で完結し、画像やバイナリが外部へ送信されることはありません

---

## 連携 5 ステップパイプライン (`01 → 05`)

| ステップ | 内容 | パッケージに追加されるファイル | 次ステップへの引き継ぎ |
| --- | --- | --- | --- |
| `01` | ファームウェアとモード | `firmware_db.rs`, `autorun.sh` 先頭部, `README_USB.txt` | 互換性ルールと USB ロック警告を確定 |
| `02` | コア Tweak / Android Auto | `tweaks.sh`, `tweak_registry.rs`, 任意 `content/headunit/headunit` | 競合を検証しプレビュー状態を連携 |
| `03` | CMU 外観・壁紙 | `config/theme.css`, `content/background.png` (`800×480`) | 標準サイズ PNG を生成 |
| `04` | バックアップ・安全性 | `safety.rs`, `uninstall.sh`, `checksums.sha256`, 空き容量 / `DRY_RUN` | `/jci` の保護とロールバック手順を組み込み |
| `05` | 確認・ZIP エクスポート | `*_USB.zip` および `*-tauri-v2.zip` | 2 つの独立した ZIP を出力 |

---

## Mazda Connect ファームウェア互換表

車両側の確認手順: **Settings → System → About → Version Information**

| バージョン | 地域 / 年 | USB 自動実行 | 備考 |
| --- | --- | --- | --- |
| `55.00.753A` | GLOBAL · 2015 | 対応 | 事前に `/jci` バックアップを推奨。 |
| `56.00.513B` | EU · 2016 | 対応 | 定番の安定版。`ID7 Recovery` 対応。 |
| `58.00.250A` | NA · 2016 | 対応 | `/jci` 空き容量 64 MB 以上を推奨。 |
| `59.00.443C` | GLOBAL · 2017 | 注意 (ID7 保持) | USB `autorun.sh` が直接動作する最終系。 |
| `59.00.502A` | GLOBAL · 2017 | **ロック済み** | 事前の `ID7 Recovery` または Serial root が必要。 |
| `59.00.545A` | EU · 2018 | **ロック済み** | `59.00.502A` と同様。 |
| `70.00.100A` | GLOBAL · 2018 | **ロック済み** | 純正 CarPlay / Android Auto 対応（専用ハブ必要）。 |
| `70.00.367A` | NA · 2019 | **ロック済み** | まずバックアップ専用 / `DRY_RUN=1` での確認を推奨。 |

---

## Android Auto (`headunit` ARMv7) と ELF32 検証

本アプリはサードパーティ製の実行バイナリを自動ダウンロード・同梱しません。**T12 — Android Auto (Headunit ARMv7)** を利用する場合:

1. `Trevelopment/MZD-AIO` または `gartnera/headunit` から正規の ARMv7 `headunit` バイナリを取得してください。
2. **Tweaks → T12 → パラメータ → ファイルを選択** から添付します。
3. ブラウザ上で ELF マジック (`0x7F 0x45 0x4C 0x46`)、**32-bit (`EI_CLASS = 1`)**、`e_machine = 0x28` (**ARMv7**)、および実 **`SHA-256`** を検証します。
4. USB ZIP 出力時に `content/headunit/headunit`（権限 `755`）として埋め込まれます。

> 純正 CarPlay / Android Auto を搭載する **`70.00.100+`** への非公式 Android Auto の上書き導入は避けてください。

---

## ローカル実行と Tauri v2 ビルド

```bash
# Web スタジオの起動
npm install
npm run dev
npm run lint
npm run build

# 出力した Rust Tauri v2 プロジェクトのビルド
cd <project-name>
npm install
npx tauri dev
npx tauri build
```

---

## USB FAT32 の安全手順と免責事項

- `2 GB – 32 GB` の **FAT32** USB メモリを使用し、`*_USB.zip` を**ルート直下**に展開してください。
- 実行前に `sha256sum -c checksums.sha256` で整合性を確認し、初回は **`DRY_RUN=1`** でのシミュレーションを推奨します。
- 処理中は絶対に USB を抜かないでください。起動ロゴで停止した場合は **`Mute + Nav + Back`** を 10 秒長押しして強制再起動できます。
- 車両インフォテインメントの変更は保証対象外・文鎮化等のリスクを伴います。すべて自己責任でご使用ください。

---

## 参考リンク

- [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO)
- [gartnera/headunit](https://github.com/gartnera/headunit)
- [Tauri v2 Documentation](https://v2.tauri.app/)
