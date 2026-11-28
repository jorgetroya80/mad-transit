# Constraints

- Created: 2026-10-29
- Last reviewed: 2026-10-29 by @jorgetroya80

Lo mínimo que tiene que cumplir un cambio para darse por bueno, con el comando que lo comprueba. Este archivo manda: los scripts de `package.json` y los pasos de CI lo reflejan, y si no coinciden, gana el archivo.

**Bloquea o avisa.** Lo que ya bloqueaba antes de este archivo sigue bloqueando: tipos, lint, formato, tests con su umbral de cobertura, commitlint, pr-title y release-scope. Todo lo nuevo (el mínimo común, secretos, Semgrep, dependencias, capas y cobertura de las líneas cambiadas) **solo avisa**. En CI va con `continue-on-error`: el hallazgo aparece en el log y no impide el merge. Decidido el 2026-10-29; revisar el 2027-01-29 si alguno pasa a bloquear.

## Floor (siempre, en cada diff)

Lo comprueba `node scripts/floor-guard.mjs` contra el merge base con `origin/main`. Mira solo el diff, incluidos los archivos sin seguimiento. Sale con 0 si está limpio, 1 si hay algo y 2 si no puede ejecutarse. En la tabla de valores medidos solo avisa si un valor empeora según su columna "Dirección", y quitar un hueco de "Sin cubrir" es solo una nota. Sus casos están en `scripts/floor-guard.test.mjs` (`pnpm test:scripts`).

- Sin supresiones nuevas: `@ts-ignore`, `@ts-expect-error`, `oxlint-disable`, `eslint-disable`, `@Suppress(`, `ktlint-disable`, `istanbul ignore`, `v8 ignore`, `nosemgrep`, `gitleaks:allow`.
- Sin trabajo a medias: `TODO`, `FIXME`, `TODO()`, `NotImplementedError`, `catch` vacíos.
- Sin tests saltados, enfocados, borrados ni con aserciones quitadas: `.skip`, `.only`, `.todo`, `@Disabled`. Una aserción que se reescribe cuenta como quitada y avisa; si el cambio la refuerza, se explica en el commit. Una aserción que solo se mueve (la misma línea, sin la indentación, quitada y añadida en el mismo archivo) no avisa; un inicio suelto como `expect(` sí, porque no dice qué comprueba.
- Sin secretos en el código ni en el historial.
- Excepciones aprobadas: una fila E de la tabla Exceptions, con las seis celdas rellenas y una fecha de «Caduca» (AAAA-MM-DD) que no ha pasado, hace que el guard acepte la propia fila y las aserciones quitadas que cita literalmente en «Regla» de un archivo que nombra en «Ruta», y un archivo de test borrado cuya ruta completa nombra en «Ruta». Una fila caducada no cubre nada. Una aserción con `|` no se puede citar en una celda. La fila la aprueba el usuario y se quita cuando el cambio está en `main`. Una fila W, o una E incompleta o caducada, sigue avisando como excepción nueva.
- Este archivo no se relaja para que un cambio pase. Si se baja un umbral, se quita una regla o se añade una excepción, el guard avisa.

## Enforced with numbers

| Dimensión | Regla | Comprobado con | Cuándo | Por qué este número |
| --- | --- | --- | --- | --- |
| Tipos | 0 errores | `pnpm --filter web typecheck`; `./api/gradlew -p api compileKotlin compileTestKotlin` | cada edición (pre-push), CI (bloquea) | Ya estaba |
| Lint y formato | 0 errores | `pnpm --filter web lint`; `oxfmt` (lint-staged); `./api/gradlew -p api spotlessCheck` | cada commit, CI (bloquea) | Ya estaba |
| Cobertura web por capa | ≥ 80 % de líneas en cada capa | `pnpm --filter web test:coverage` (umbrales en `web/vite.config.ts`) | final de tarea, CI (bloquea) | Ya estaba |
| Cobertura api | ≥ 80 % de líneas en `shared` y en cada módulo | `./api/gradlew -p api build` (JaCoCo) | final de tarea, CI (bloquea) | Ya estaba |
| Cobertura de líneas cambiadas | ≥ 80 % de las líneas nuevas o cambiadas | `node scripts/changed-coverage.mjs` (lee `web/coverage/coverage-final.json` y el XML de JaCoCo; no repite los tests) | final de tarea, CI (avisa) | El mismo 80 % que ya usan Vitest y JaCoCo; obliga a escribir un test sin pedirlo para cada línea de configuración |
| Secretos | 0 hallazgos | `pnpm check:secrets` (gitleaks 8.28.0 en Docker, `--redact`, commits de la rama) | cada edición, CI (avisa) | Un secreto filtrado no se puede deshacer; `--redact` evita que el valor acabe en un log |
| Seguridad del código | 0 hallazgos de severidad alta (`ERROR`) | `pnpm check:semgrep` (Semgrep 1.140.0, `p/default` + `p/owasp-top-ten`) | `check:full`, CI (avisa) | Hoy hay 0; los de severidad media son configuración y se miden abajo |
| Dependencias de producción | 0 vulnerabilidades altas o críticas | `pnpm audit --prod --audit-level high` | `check:full`, CI (avisa) | Hoy hay 0 en producción; por debajo de alta casi todo es ruido |
| Capas (web) | 0 violaciones | `pnpm --filter web depcruise` (`web/.dependency-cruiser.cjs`) | final de tarea, CI (avisa) | Reglas de capas de Feature-Sliced Design y las prohibiciones de `SPEC-web-bicimad.md`: `maplibre-gl` solo en `shared/ui/base-map`, `search-by-number` sin estaciones y sin ciclos en ejecución. Hoy pasan todas |

Cada regla dice qué comando da el veredicto. Si una regla tiene número pero no tiene comando, es un deseo, no una constraint.

### Comandos por momento

| Script | Qué ejecuta | Tiempo hoy | Presupuesto |
| --- | --- | --- | --- |
| `pnpm check:fast` | typecheck de lo cambiado, lint de web, gitleaks de la rama y el floor guard | ~1 s | unos segundos |
| `pnpm check:task` | `check:fast` + tests del floor guard, tests de web, tests de api con JaCoCo, cobertura de líneas cambiadas y capas | ~9 s sin cambios en api, ~30 s con ellos | 90 s |
| `pnpm check:full` | `check:task` + Semgrep + `pnpm audit --prod` | ~15 s, más la descarga de las reglas de Semgrep | sin límite (CI) |

`check:secrets` y `check:semgrep` necesitan Docker en local. CI usa las mismas imágenes, fijadas por digest.

## Measured, not yet enforced

Medidos el 2026-10-29 en `main` (`ca07422`). Cada comprobación se compara con este valor; si empeora, es un hallazgo.

| Métrica | Hoy | Dirección | Comando |
| --- | --- | --- | --- |
| Cobertura de líneas de web | 99.1 % | must not fall (tolerancia 0.5 %) | `pnpm --filter web test:coverage` (resumen "All files") |
| Vulnerabilidades altas en dependencias de desarrollo | 0, tras el override de `js-yaml` (PR #78) y la subida de `vite` y `jsdom`. Medido el 2026-10-29 | must not grow | `pnpm audit --audit-level high` |
| Alertas altas abiertas de Dependabot | npm: 0 cuando Dependabot cierre la alerta de `vite` tras el merge de la subida (era 1). Gradle: 0, tras el PR #78 (quedan 2 medias: `commons-lang3` y `kotlin-gradle-plugin`). Medido el 2026-10-29 | must not grow | `gh api repos/jorgetroya80/mad-transit/dependabot/alerts` (abiertas, severidad `high` o `critical`) |
| Hallazgos de Semgrep por debajo de alta | 6: 5 de configuración (Dependabot, `.npmrc` y `pnpm-workspace.yaml`) y 1 `detect-non-literal-regexp` en `MapPage.test.tsx` | must not grow | `check:semgrep` sin `--severity ERROR` (cuenta todo; los altos son 0) |

## Sin cubrir

- **osv-scanner con el lockfile de pnpm.** La 2.2.4 solo reconoce 15 de los ~880 paquetes de `pnpm-lock.yaml` (v9). Por eso se usa `pnpm audit`, que consulta la base de avisos de GitHub.
- **Rendimiento y accesibilidad.** Necesitan una URL, y Render solo despliega `main`. No se comprueban; se decidió así el 2026-10-29.

## Exceptions

| ID | Regla | Ruta | Motivo | Responsable | Caduca |
| --- | --- | --- | --- | --- | --- |
| W1 | Sin tests saltados ni supresiones (`it.skip` y su `oxlint-disable-next-line vitest/no-disabled-tests`) | `web/src/widgets/station-card/ui/StationSheet.test.tsx` («greys out both availabilities when the data is not confirmed») | MSW 3 deja salir a veces la petición de detalle a la red real con carga (mswjs/interceptors#897, abierta); el test falla 1 de cada 2–3 vueltas en CI. Se revisa cuando MSW publique el arreglo | Jorge Troya | 2026-12-31 |
| E1 | Aserción de T2 en «with Bus chosen»: `expect(screen.queryByTestId('base-map')).not.toBeInTheDocument();` | `web/src/pages/map/ui/MapPage.test.tsx` | T4 añade el mapa de paradas con Bus, así que la aserción deja de ser cierta y pasa a `getByTestId('base-map')`. Excepción aprobada por el usuario el 2026-11-12 | Jorge Troya | 2026-12-31 |
| E2 | Aserciones del popup del mapa, que se borra (T1 de PLAN-web-bus-stop-sheet): `expect(lastMapProps().popup).toBeUndefined();`, `expect(maplibre.popups).toHaveLength(1);`, `expect(maplibre.popups[0]?.options).toMatchObject({ closeButton: false, closeOnClick: false });`, `expect(maplibre.popups[0]?.lngLat).toEqual(popup.at);`, `expect(`, `expect(first?.remove).toHaveBeenCalledOnce();`, `expect(maplibre.popups.at(-1)?.lngLat).toEqual({ lng: -3.7059, lat: 40.42 });`, `expect(maplibre.popups.at(-1)?.remove).toHaveBeenCalledOnce();`, `expect(screen.queryByRole('dialog')).not.toBeInTheDocument();`, `expect(onClose).not.toHaveBeenCalled();`, `expect(onClose).toHaveBeenCalledOnce();`, `expect(lastMapProps().popup).toMatchObject({`, `expect(lastMapProps()).toMatchObject({ selectedId: '73' });`, `expect(router.state.location.href).toBe('/?service=bus');`; y de T2, reescritas al texto nuevo de las líneas: `expect(within(lines).getByText('Cibeles')).toBeInTheDocument();`, `expect(within(lines).getByText('23:30–05:30')).toBeInTheDocument();`; y de T4, el asa con una parada abierta: `expect(await screen.findByRole('button', { name: 'Ocultar lista' })).toHaveAttribute(` | `web/src/shared/ui/base-map/BaseMap.test.tsx`, `web/src/widgets/bus-stops-map/ui/BusStopsMap.test.tsx`, `web/src/widgets/bus-stops-map/ui/StopPopup.test.tsx` (borrado con `StopPopup`), `web/src/pages/map/ui/BusDesktopPage.test.tsx`, `web/src/widgets/bus-stop-detail/ui/StopSheet.test.tsx` (antes `BusStopDetail.test.tsx`), `web/src/pages/map/ui/BusPages.test.tsx` | La spec web-bus-stop-sheet (decisión 2) borra el popup de `BaseMap` y de `BusStopsMap`: sus tests dejan de tener qué comprobar. Los tests de cerrar que no son del popup cierran por la URL con las mismas aserciones. Las de T2 pasan a «Hacia Cibeles» y al horario con su frecuencia. Aprobada por el usuario el 2026-11-28 (opción a del plan; las de T2 y T4, el mismo día). La de T4 pasa a «Ocultar detalle» | Jorge Troya | 2026-12-31 |
