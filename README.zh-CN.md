<div align="center">

# MZD-AIO Rust Studio

**Mazda Connect (CMU) 增强功能配置器、五步联动构建流水线、800×480 实时预览与 Rust + Tauri v2 源码及 USB ZIP 生成器。**

[English](README.md) · [Tiếng Việt](README.vi.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md)

</div>

---

## 关于项目 (About)

**MZD-AIO Rust Studio** 旨在使用轻量、类型安全的 **Rust + Tauri v2** 架构重新设计经典的 [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO)（Mazda All-in-One Tweaks）桌面工具，取代臃肿的 Electron + AngularJS 方案。

由于浏览器无法直接编译原生 Rust 程序或写入物理 U 盘，本工具作为纯客户端配置、校验与打包工作台提供：**01 → 05 五步联动流程**、实时生成的 Rust 与 POSIX `sh` 脚本预览、用户自备 **Android Auto（`headunit` ARMv7 ELF32）** 二进制架构校验、`800×480` 车机界面模拟，以及本地导出两个真实 `.zip` 压缩包（`*_USB.zip` 与 `*-tauri-v2.zip`，附带真实 `SHA-256` 校验清单）。

- **前端技术栈：** React 19、TypeScript、Vite、Tailwind CSS v4、JSZip、Web Crypto API (`SHA-256`)
- **生成目标：** Rust + Tauri v2 (`serde`, `sha2`, `hex`, `zip`, `thiserror`) + BusyBox POSIX `sh`
- **隐私保护：** 全程在浏览器本地打包，壁纸、预设及二进制文件不会上传到任何服务器

---

## 五步联动流水线 (`01 → 05`)

| 步骤 | 阶段 | 新增打包文件 | 传递给下一步的内容 |
| --- | --- | --- | --- |
| `01` | 固件与运行模式 | `firmware_db.rs`、`autorun.sh` 头部、`README_USB.txt` | 锁定兼容性规则与 USB 限制警告 |
| `02` | 核心 Tweak 与 Android Auto | `tweaks.sh`、`tweak_registry.rs`、可选 `content/headunit/headunit` | 校验冲突并同步预览状态至下一步 |
| `03` | 车机界面与壁纸 | `config/theme.css`、`content/background.png` (`800×480`) | 生成标准尺寸 PNG 以便备份与哈希校验 |
| `04` | 备份与安全策略 | `safety.rs`、`uninstall.sh`、`checksums.sha256`、空间检查 / `DRY_RUN` | 保护 `/jci` 分区并支持安全回滚 |
| `05` | 代码审查与 ZIP 导出 | `*_USB.zip` 与 `*-tauri-v2.zip` | 输出两个独立可交付压缩包 |

---

## Mazda Connect 固件兼容性

在车机上查看：**Settings → System → About → Version Information**。

| 固件版本 | 地区 / 年份 | USB 自运行状态 | 说明 |
| --- | --- | --- | --- |
| `55.00.753A` | GLOBAL · 2015 | 支持直接 USB | 建议先备份原始 `/jci`。 |
| `56.00.513B` | EU · 2016 | 支持直接 USB | 最常见稳定版本，支持安装 `ID7 Recovery`。 |
| `58.00.250A` | NA · 2016 | 支持直接 USB | 确保 `/jci` 剩余空间 ≥ 64 MB。 |
| `59.00.443C` | GLOBAL · 2017 | 需保留 ID7 | 最后一个允许 USB 直接运行 `autorun.sh` 的版本。 |
| `59.00.502A` | GLOBAL · 2017 | **已锁定 USB** | 需预先安装 `ID7 Recovery` 或使用串口 (Serial) root。 |
| `59.00.545A` | EU · 2018 | **已锁定 USB** | 同 `59.00.502A`。 |
| `70.00.100A` | GLOBAL · 2018 | **已锁定 USB** | 支持官方 CarPlay / Android Auto（需升级 USB Hub）。 |
| `70.00.367A` | NA · 2019 | **已锁定 USB** | 建议先使用仅备份或 `DRY_RUN=1` 模式测试。 |

---

## Android Auto (`headunit` ARMv7) 与 ELF32 校验

本网页应用**不会**自动下载或内置第三方可执行文件。在启用 **T12 — Android Auto (Headunit ARMv7)** 时：

1. 请从社区仓库（`Trevelopment/MZD-AIO` 或 `gartnera/headunit`）获取合法的 ARMv7 `headunit` 二进制文件。
2. 在 **Tweaks → T12 → 参数 → 选择 headunit 文件** 中附加该文件。
3. 浏览器会即时验证 ELF 魔数 (`0x7F 0x45 0x4C 0x46`)、**32 位架构 (`EI_CLASS = 1`)**、`e_machine = 0x28` (**ARMv7**) 并计算真实 **`SHA-256`**。
4. 导出 USB ZIP 时会以 `755` 权限写入 `content/headunit/headunit`，并在 `tweaks.sh` 中生成对应部署步骤。

> 请勿在已内置官方 CarPlay / Android Auto 的 **`70.00.100+`** 固件上叠加安装非官方 Android Auto。

---

## 本地运行与构建 Tauri v2

```bash
# 运行本网页工作台
npm install
npm run dev
npm run lint
npm run build

# 解压并构建导出的 Rust Tauri v2 桌面应用
cd <project-name>
npm install
npx tauri dev
npx tauri build
```

---

## USB FAT32 安全须知与免责声明

- 使用 `2 GB – 32 GB` 的 **FAT32** 格式 U 盘，并将 `*_USB.zip` 解压至 U 盘**根目录**。
- 上车前请执行 `sha256sum -c checksums.sha256` 校验完整性，建议首次使用 **`DRY_RUN=1`** 模拟测试。
- 执行过程中切勿拔出 U 盘；如车机卡在启动画面，可长按 **`Mute + Nav + Back`** 10 秒强制重启 CMU。
- 修改车机系统存在失去保修、无限重启或变砖风险，请自行承担使用风险。

---

## 参考链接

- [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO)
- [gartnera/headunit](https://github.com/gartnera/headunit)
- [Tauri v2 Documentation](https://v2.tauri.app/)
