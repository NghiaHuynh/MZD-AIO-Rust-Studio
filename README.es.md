<div align="center">

# MZD-AIO Rust Studio

**Configurador web para tweaks de Mazda Connect (CMU), flujo conectado de 5 pasos, vista previa 800×480 y generador de código Rust + Tauri v2 y paquetes ZIP para USB.**

[English](README.md) · [Tiếng Việt](README.vi.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md)

</div>

---

## Acerca del proyecto (About)

**MZD-AIO Rust Studio** replantea el clásico [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO) (basado en Electron + AngularJS) hacia una arquitectura **Rust + Tauri v2** ligera y con tipado estricto.

Dado que el navegador no puede compilar binarios nativos de Rust ni escribir directamente en una memoria USB física, esta aplicación funciona como un entorno local de configuración, validación y empaquetado: guía al usuario por un **flujo enlazado de 5 pasos (`01 → 05`)**, permite inspeccionar cada archivo Rust y POSIX `sh`, valida binarios **Android Auto (`headunit` ARMv7 ELF32)** aportados por el usuario, simula la pantalla `800×480` y genera dos archivos `.zip` reales (`*_USB.zip` y `*-tauri-v2.zip`) con sumas `SHA-256`.

- **Stack web:** React 19, TypeScript, Vite, Tailwind CSS v4, JSZip, Web Crypto API (`SHA-256`)
- **Objetivo generado:** Rust + Tauri v2 (`serde`, `sha2`, `hex`, `zip`, `thiserror`) + BusyBox POSIX `sh`
- **Privacidad:** Empaquetado 100% en el navegador; tus fondos, preajustes y binarios nunca salen de tu equipo

---

## Flujo conectado de 5 pasos (`01 → 05`)

| Paso | Etapa | Archivos añadidos al paquete | Entrega al siguiente paso |
| --- | --- | --- | --- |
| `01` | Firmware y modo | `firmware_db.rs`, cabecera `autorun.sh`, `README_USB.txt` | Fija reglas de compatibilidad y alertas USB |
| `02` | Tweaks y Android Auto | `tweaks.sh`, `tweak_registry.rs`, opcional `content/headunit/headunit` | Detecta conflictos y sincroniza vista previa |
| `03` | Apariencia CMU | `config/theme.css`, `content/background.png` (`800×480`) | Normaliza el fondo en PNG `800×480` |
| `04` | Respaldo y seguridad | `safety.rs`, `uninstall.sh`, `checksums.sha256`, espacio / `DRY_RUN` | Protege `/jci` y habilita reversión |
| `05` | Revisión y exportación | `*_USB.zip` y `*-tauri-v2.zip` | Entrega ambos paquetes listos para uso local |

---

## Matriz de firmware de Mazda Connect

Consulta la versión en el coche: **Settings → System → About → Version Information**.

| Firmware | Región / Año | Autorun USB | Notas |
| --- | --- | --- | --- |
| `55.00.753A` | GLOBAL · 2015 | Compatible | Haz copia de `/jci` antes de modificar. |
| `56.00.513B` | EU · 2016 | Compatible | Versión estable muy popular; soporta `ID7 Recovery`. |
| `58.00.250A` | NA · 2016 | Compatible | Verifica ≥ 64 MB libres en `/jci`. |
| `59.00.443C` | GLOBAL · 2017 | Precaución (ID7) | Última compilación que permite `autorun.sh` por USB. |
| `59.00.502A` | GLOBAL · 2017 | **Bloqueado** | Requiere `ID7 Recovery` previo o acceso Serial root. |
| `59.00.545A` | EU · 2018 | **Bloqueado** | Misma restricción que `59.00.502A`. |
| `70.00.100A` | GLOBAL · 2018 | **Bloqueado** | CarPlay / Android Auto oficial con hub USB actualizado. |
| `70.00.367A` | NA · 2019 | **Bloqueado** | Prueba primero en modo solo respaldo o `DRY_RUN=1`. |

---

## Android Auto (`headunit` ARMv7) y verificación ELF32

Esta aplicación **no** descarga ni incluye ejecutables de terceros. Para habilitar **T12 — Android Auto (Headunit ARMv7)**:

1. Obtén el binario ARMv7 legítimo `headunit` desde `Trevelopment/MZD-AIO` o `gartnera/headunit`.
2. Adjúntalo en **Tweaks → T12 → Parámetros → Elegir archivo headunit**.
3. El navegador comprueba la firma ELF (`0x7F 0x45 0x4C 0x46`), arquitectura **32-bit (`EI_CLASS = 1`)**, `e_machine = 0x28` (**ARMv7**) y calcula el **`SHA-256`** real.
4. Al exportar el ZIP de USB, se empaqueta en `content/headunit/headunit` con permiso `755`.

> Evita instalar Android Auto no oficial sobre firmwares **`70.00.100+`** que ya incluyen CarPlay / Android Auto de fábrica.

---

## Ejecución local y compilación Tauri v2

```bash
# Ejecutar la aplicación web
npm install
npm run dev
npm run lint
npm run build

# Compilar el proyecto desktop Rust Tauri v2 exportado
cd <project-name>
npm install
npx tauri dev
npx tauri build
```

---

## Seguridad USB FAT32 y aviso legal

- Formatea una unidad USB (`2 GB – 32 GB`) en **FAT32** y extrae `*_USB.zip` en la **raíz**.
- Verifica `sha256sum -c checksums.sha256` antes de usarla y prueba primero con **`DRY_RUN=1`**.
- No retires la memoria durante la ejecución. Si el CMU se queda en el logotipo, mantén **`Mute + Nav + Back`** durante 10 segundos para reiniciar.
- Modificar el software del vehículo conlleva riesgos de pérdida de garantía o bloqueo del equipo; úsalo bajo tu propia responsabilidad.

---

## Referencias

- [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO)
- [gartnera/headunit](https://github.com/gartnera/headunit)
- [Tauri v2 Documentation](https://v2.tauri.app/)
