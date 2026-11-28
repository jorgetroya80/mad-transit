# Plan: web-bus-stop-sheet

- Created: 2026-11-28
- Status: **implemented** (2026-11-28)
- Spec: [SPEC-web-bus-stop-sheet.md](../specs/SPEC-web-bus-stop-sheet.md)

## Overview

En móvil, la parada abierta se lee en el bottom sheet como la estación de BiciMAD: sin popup en el mapa, con la cabecera fija y el cuerpo con scroll, las líneas en filas `ListItem`, un sheet que nombra lo que tiene y el foco que va y vuelve como en BiciMAD. Son cinco tareas en una rama y un PR `feat(web)`. La primera quita el popup de todas partes, porque es la que más tests toca y la que puede chocar con el floor guard. Las otras cuatro cambian el sheet de móvil por partes, y cada una deja la app funcionando. El escritorio no cambia en ninguna.

## Decisiones de implementación

- **Una rama, `feat/web-bus-stop-sheet`, desde `main`**, con un commit por tarea y sin `Co-Authored-By`. La spec, este plan y el capability map entran en el commit de T1.
- **Primero se borra el popup** (supuestos 2 y 3, decisión 2). En cuanto `BusMobilePage` deja de pintarlo, `StopPopup`, `showPopup` y el `popup` de `BaseMap` quedan sin uso. Hacerlo todo en T1 evita una tarea con código muerto a medias.
- **Los tests de cerrar sin popup.** Tres tests de `BusStopsMap` cierran la parada con `popup.onClose()` para comprobar otra cosa: que el mapa se queda en la parada (`PLAN-web-close-keeps-map.md`) y que sigue al usuario después. Ese comportamiento se mantiene. Los tests pasan a cerrar navegando a `/?service=bus`, como hace «Volver a la lista», y sus aserciones no cambian. Solo se borran los tests y las aserciones que comprueban el popup en sí.
- **El detalle de móvil se parte en dos piezas** dentro de `widgets/bus-stop-detail`, como `StationSheetHeader` y `StationSheetBody` (supuesto 4): `StopSheetHeader` va en el slot `header` del `BottomSheet` y `StopSheetBody` en su cuerpo. Sustituyen a `BusStopDetail`, que se borra en T3, y `BusPanel` vuelve a montar solo la lista. Las dos piezas leen la misma query de `useStopDetail`.
- **Las líneas en filas `ListItem`** (supuesto 7), en `ui/SheetLines.tsx`. `ListItem` ya tiene `leading`, `subtitle` y `trailingCaption`, así que `shared/ui` no cambia. La frecuencia sale de `row.frequency`; si no hay datos (`NO_FREQUENCY`), la fila muestra solo el horario. El plan no usa `scheduleNote`, porque aquí el horario y la frecuencia van en la misma línea y «Nocturno» va aparte, detrás.
- **«Parada no encontrada» en el cuerpo** (supuesto 8), con el `EmptyState` de hoy y el texto y el icono `pin` del tablero. La cabecera muestra «Parada 99999» con «Volver a la lista».
- **La franja del sheet** (supuesto 10) es un componente como `DetailStripLabel`, `StopStripLabel`, en `pages/map/ui/SheetStripLabel.tsx`. Lee `useStopDetail` desde `widgets/bus-stop-detail`, que lo exporta para esto, porque `pages` puede importar widgets. Si `depcruise` lo impide, el plan lo cambia en T4.
- **El foco, ampliando `useStopListFocusReturn`** (supuesto 12) con un segundo argumento opcional `sheet: { detailHeading, listFallback }`, como `useListFocusReturn`. Sin él, el escritorio sigue igual. Al abrir una parada desde una fila de la lista, el foco va al nombre. Es lo que hace BiciMAD: abierta desde el mapa, el buscador o un enlace, el foco no se mueve, porque no se ha perdido. Al cerrar, el foco va a la fila o al encabezado de la lista y, con el sheet oculto (`inert`), al asa. `useListFocusReturn` y BiciMAD no cambian.
- **La altura no cambia** (decisión 3): `useSheetSnap` y `SHEET_HEIGHT_PX` siguen igual.
- **Floor guard en T1** (2026-11-28, del usuario, opción a). Una fila E en `CONSTRAINTS.md`, que apruebas tú, cita las aserciones quitadas del popup en `BaseMap.test.tsx`, `BusStopsMap.test.tsx` y `BusDesktopPage.test.tsx`, nombrando esos archivos en «Ruta» y con una fecha en «Caduca». El aviso `test-deleted` de `StopPopup.test.tsx` no lo puede cubrir ninguna fila: se acepta y se explica en el commit. El guard solo avisa en CI, como pasó con E2. La fila se quita cuando el cambio está en `main`.
- **Sin dependencias nuevas.**

## Grafo de dependencias

```
T1 sin popup: BusMobilePage, BusStopsMap, StopPopup y BaseMap ───────────┐
T2 SheetLines: líneas en filas ListItem ──────┐                          │
                                              ▼                          │
T3 StopSheetHeader + StopSheetBody en el sheet (cabecera fija, Escape) ◄─┘
                                              │
                    ┌─────────────────────────┴──────────┐
                    ▼                                    ▼
T4 el sheet nombra lo que tiene          T5 el foco va al nombre y vuelve a la fila
                    └─────────────────────────┬──────────┘
                                              ▼
                               Checkpoint final (manual, docs)
```

T1 y T2 no dependen entre sí, y T4 y T5 tampoco. Van en serie porque comparten la rama.

## Task List

- [x] **T1: sin popup en el mapa de paradas** (M, ~1 h)
  - Descripción: test primero en `BusPages.test.tsx`: por debajo de `md`, con `?stop`, `BaseMap` no recibe `popup` y `selectedId` es la parada (SC1). Después, `BusMobilePage` deja de pintarlo, y se borran `StopPopup{,.test}.tsx`, la prop `showPopup` y el objeto `popup` de `BusStopsMap`, la prop `popup`, `MapPopup`, `PopupCard` y `useMapPopup.ts` de `BaseMap`, y la exportación de `MapPopup` en `base-map/index.ts` y `shared/ui/index.ts`. Los tests de cerrar en `BusStopsMap` pasan a navegar a `/?service=bus` (ver las decisiones). Se borran el `describe('BaseMap popup')`, el mock de `Popup` si nadie más lo usa y las aserciones del popup en `BusStopsMap.test.tsx` y `BusDesktopPage.test.tsx`. La spec, el plan y el capability map entran en este commit.
  - Aceptación:
    - En móvil y en escritorio no hay popup, y la parada sigue marcada en el mapa.
    - `rg -n "popup|Popup" web/src` solo encuentra textos que no son del popup del mapa (por ejemplo, `aria-haspopup`).
    - «Se queda en la parada al cerrar» y «sigue al usuario después de cerrar» pasan cerrando por la URL, con las mismas aserciones.
  - Verificación: `pnpm --filter web exec vitest run src/shared/ui/base-map src/widgets/bus-stops-map src/pages/map`; `pnpm --filter web depcruise`; `pnpm check:task`.
  - Archivos: `pages/map/ui/{BusMobilePage,BusDesktopPage,BusPages.test,BusDesktopPage.test}.tsx`, `widgets/bus-stops-map/ui/{BusStopsMap,BusStopsMap.test,StopPopup,StopPopup.test}.tsx`, `shared/ui/base-map/{BaseMap,BaseMap.test,index}.tsx`, `shared/ui/base-map/useMapPopup.ts`, `shared/ui/index.ts`, spec, plan, capability map.
  - Dependencias: ninguna.
  - Floor guard: fila E con las aserciones quitadas y el aviso `test-deleted` de `StopPopup.test.tsx` explicado en el commit (ver las decisiones). `pnpm check:task` fallará solo en el floor guard por ese aviso.

- [x] **T2: las líneas en filas `ListItem`** (S, ~40 min)
  - Descripción: test primero en `SheetLines.test.tsx`. `SheetLines` pinta el `h3` «Líneas de esta parada · horario de hoy» y una lista «Líneas de la parada» con una `ListItem` `sm` por línea: `Tag` delante (`inverse` y `ring` en las nocturnas), «Hacia SAN AMARO», «07:00–23:30 · cada 8–15 min» debajo y «Nocturno» detrás (`trailingCaption` `muted`) solo en las nocturnas (supuesto 7). `BusStopDetail` la usa en lugar de `LineList` y `LineLabel`, que se borran.
  - Aceptación:
    - Una fila por línea, con destino, horario y frecuencia, y «Nocturno» en texto solo en las nocturnas.
    - Sin datos de frecuencia, la fila muestra solo el horario.
    - axe sin infracciones.
  - Verificación: `pnpm --filter web exec vitest run src/widgets/bus-stop-detail src/pages/map`; `pnpm check:task`.
  - Archivos: `widgets/bus-stop-detail/ui/{SheetLines,SheetLines.test,BusStopDetail,BusStopDetail.test}.tsx`.
  - Dependencias: ninguna.

- [x] **T3: cabecera fija y cuerpo del detalle en el sheet** (M, ~1 h 30 min)
  - Descripción: test primero en `StopSheet.test.tsx` con MSW. `StopSheetHeader` es un `Card` plano con `Card.Header`: «Volver a la lista» delante, meta «Parada 48 · a 45 m», título (nombre o «Parada 48») y `onEscape={clear}`. Acepta `headingRef` (`titleRef`) para T5. `StopSheetBody`, con `useCloseOnEscape(clear)`, pinta en orden la dirección, `StaleNotice` `mobile`, `Arrivals` con «Próximas llegadas», nivel 3 y `showUpdated`, y `SheetLines` (T2) (supuestos 5 y 6). Estados: el `EmptyState` del supuesto 8 con `isNotFound`, `StopLoadError` con un error y el spinner mientras carga. En `BusMobilePage`, el `BottomSheet` recibe `StopSheetHeader` en `header` y `StopSheetBody` como hijo cuando hay parada. `BusPanel` solo lista, y `BusStopDetail{,.test}.tsx` se borran, con lo que cubrían pasado a `StopSheet.test.tsx`.
  - Aceptación:
    - La cabecera queda en el slot `header` del sheet, fuera del cuerpo que hace scroll (SC2).
    - El cuerpo muestra la dirección, «Próximas llegadas» con «Actualizado hace X» y las líneas; el `404` muestra el texto del tablero sin pedir llegadas; un `502` muestra «No se pudo cargar la parada» (SC3, SC6).
    - «Volver a la lista» y `Escape`, en la cabecera o en el cuerpo, quitan `?stop`, y el sheet recupera la altura de la lista.
  - Verificación: `pnpm --filter web exec vitest run src/widgets/bus-stop-detail src/pages/map`; `pnpm --filter web depcruise`; `pnpm check:task`.
  - Archivos: `widgets/bus-stop-detail/ui/{StopSheet,StopSheet.test,BusStopDetail,BusStopDetail.test}.tsx`, `widgets/bus-stop-detail/index.ts`, `pages/map/ui/{BusMobilePage,BusPanel,BusPages.test}.tsx`.
  - Dependencias: T1 (mismo `BusMobilePage`), T2.

- [x] **T4: el sheet nombra lo que tiene** (S, ~30 min)
  - Descripción: test primero en `BusPages.test.tsx`. Con una parada abierta, el sheet se llama «Detalle de la parada» y el asa «Ocultar detalle» (`useSheetSnap(...).hideLabel`); con la lista, «Paradas» y «Ocultar lista», como hoy. Oculto, la franja dice «Mostrar detalle · Puerta del Sol», con «Parada 48» mientras carga y «Parada no encontrada» con un `404`; con la lista, «Mostrar paradas cercanas», como hoy (supuesto 10). `StopStripLabel` va en `SheetStripLabel.tsx`.
  - Aceptación:
    - Los nombres del sheet, del asa y de la franja cambian con la parada abierta y vuelven a los de hoy al cerrarla (SC5).
    - Los tests de la franja de BiciMAD pasan sin cambios.
  - Verificación: `pnpm --filter web exec vitest run src/pages/map`; `pnpm --filter web depcruise`; `pnpm check:task`.
  - Archivos: `pages/map/ui/{BusMobilePage,SheetStripLabel,BusPages.test}.tsx`, `widgets/bus-stop-detail/index.ts` (si exporta `useStopDetail`).
  - Dependencias: T3.

- [x] **T5: el foco va al nombre y vuelve a la fila** (S, ~45 min)
  - Descripción: test primero en `useStopListFocusReturn.test.tsx`. El hook gana un segundo argumento opcional `sheet: { detailHeading, listFallback }`. Con él, al abrir una parada desde una fila, enfoca `detailHeading`. Al cerrarla, enfoca la fila, el encabezado «Paradas cercanas» o, si el panel está dentro de un `[inert]`, `listFallback`. En `BusMobilePage`, el `ref` va en el contenedor de la lista del sheet, `detailHeading` en `StopSheetHeader` y `listFallback` en el asa (`handleRef`) (supuesto 12).
  - Aceptación:
    - Abrir desde la fila mueve el foco al nombre. Cerrar con «Volver a la lista», con `Escape` o con atrás lo devuelve a esa fila (SC4).
    - Abierta desde el mapa o con `?stop` en la URL, el foco no se mueve al abrir y, al cerrar, va a «Paradas cercanas». Con el sheet oculto, va al asa.
    - Sin `sheet`, los tests de escritorio de T5 de web-bus-stop-card pasan sin cambios. Los tests de `useListFocusReturn` y de BiciMAD también.
  - Verificación: `pnpm --filter web exec vitest run src/pages/map`; `pnpm check:task`.
  - Archivos: `pages/map/model/useStopListFocusReturn{,.test}.ts(x)`, `pages/map/ui/{BusMobilePage,BusPages.test}.tsx`, `widgets/bus-stop-detail/ui/StopSheet.tsx` (si hace falta pasar el `ref`).
  - Dependencias: T3.

### Checkpoint final

- [x] Prueba manual en `pnpm --filter web dev:mock` a 390 px, contra el tablero «Bus · móvil — parada abierta (patrón BiciMAD)»:
  - `/?service=bus&stop=72`: sin popup y con el icono marcado;
  - scroll con la cabecera fija y las líneas en filas;
  - «Ver en el mapa» con la parada y el autobús encima del sheet;
  - sheet oculto con su franja;
  - cerrar con «Volver a la lista», con `Escape` y con atrás, y ver el foco;
  - `stop=99999`.
  A 1440 px, el escritorio igual que antes, sin popup (SC7).
- [x] `pnpm check:task` en verde salvo el aviso `test-deleted` de `StopPopup.test.tsx`, con el resultado real en el changelog (SC8).
- [x] `vitest-axe` sobre el sheet con una parada abierta (en T3).
- [x] Permiso del usuario para hacer push, abrir el PR y hacer el merge. Tras el merge, la spec, el plan y el capability map pasan a `implemented` en un PR `docs`.

## Riesgos

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Borrar el popup quita tests y aserciones, y el floor guard avisa | Alto | Fila E y aviso aceptado (ver las decisiones). Los tests de cerrar que no son del popup se reescriben con las mismas aserciones. |
| El `header` del `BottomSheet` y el cuerpo duplican la query o el `Escape` | Bajo | Las dos piezas leen la misma clave de `useStopDetail`, como BiciMAD. El test de T3 pulsa `Escape` desde cada una y comprueba que `?stop` se quita una vez. |
| La franja necesita datos del detalle desde `pages` | Bajo | `pages` puede importar widgets. `depcruise` en T4. |
| Ampliar `useStopListFocusReturn` cambia el escritorio | Bajo | El argumento es opcional y los tests de escritorio no cambian. |
| `focusPadding` y el encuadre de «Ver en el mapa» sin MapLibre real | Bajo | Los tests comprueban las props en el mock; el encuadre se mira a mano en el checkpoint. |

## Open Questions

Ninguna.

## Changelog

- 2026-11-28: plan creado a partir de la spec aprobada.
- 2026-11-28: floor guard en T1, opción a (del usuario): fila E para las aserciones quitadas y aviso `test-deleted` aceptado.
- 2026-11-28: plan aprobado por el usuario.
- 2026-11-28: T1 hecha. Un test nuevo en `BusPages.test.tsx` (móvil, `?stop=72`: parada marcada y `BaseMap` sin `popup`), en rojo antes del cambio (recibía el popup «Parada 72»); el mock de `BaseMap` de ese archivo pasa a guardar sus props, como en `BusDesktopPage.test.tsx`. Se borran `StopPopup{,.test}.tsx`, `showPopup` y el popup de `BusStopsMap`, y `popup`, `MapPopup`, `PopupCard` y `useMapPopup.ts` de `BaseMap`, con el `MockPopup` de su test. Los dos tests de cerrar de `BusStopsMap` cierran con `router.history.push('/?service=bus')`; en «se queda en la parada al cerrar», `popup` indefinido pasa a `selectedId` indefinido. La aserción del popup de escritorio pasa a `not.toHaveProperty('popup')`. Fila E2 en `CONSTRAINTS.md` con las 14 aserciones quitadas. `pnpm check:task` falla solo en el floor guard por el `test-deleted` de `StopPopup.test.tsx`, aceptado (opción a); el resto pasa por separado: 2513 tests, 1 `skip` que ya existía, 100 % de 1 línea cambiada cubierta y `depcruise` sin violaciones.
- 2026-11-28: T2 hecha. `SheetLines` pinta el `h3` «Líneas de esta parada · horario de hoy» y una `ListItem` `sm` por línea: `Tag` (`inverse` y `ring` en las nocturnas), «Hacia …», «horario · cada …» (solo el horario sin frecuencia) y «Nocturno» como `trailingCaption`. `BusStopDetail` la usa y pierde `LineList` y `LineLabel`. 5 tests nuevos en `SheetLines.test.tsx`, en rojo primero porque el módulo no existía. En `BusStopDetail.test.tsx` se reescriben 2 aserciones al texto nuevo («Hacia Cibeles» y «23:30–05:30 · cada …»), que comprueban más que antes; el floor guard las marca como quitadas y van en la fila E2, aprobado por el usuario. `pnpm check:task` falla solo en el floor guard por el `test-deleted` de T1; el resto pasa por separado: 2521 tests, 1 `skip` que ya existía, 100 % de las líneas cambiadas cubiertas, lint y `depcruise` sin errores.
- 2026-11-28: T3 hecha. `StopSheetHeader` (`Card` plano con «Volver a la lista», meta, título y `headingRef`, `onEscape`) va en el slot `header` del sheet y `StopSheetBody` (`useCloseOnEscape`) en su cuerpo: dirección, `StaleNotice`, «Próximas llegadas» (`h3`, `showUpdated`) y `SheetLines`; «Parada no encontrada» con el texto del tablero e icono `pin`. `BusStopDetail.tsx` se borra y su test se renombra con `git mv` a `StopSheet.test.tsx`, así que el floor guard no lo ve como borrado; la fila E2 apunta a la nueva ruta. Sale `BusMobileSheet` de `BusMobilePage` (el lint pide funciones de ≤ 50 líneas), como `MobileSheet` en BiciMAD. `BusPanel` solo lista. Para no repetir código con la ficha de escritorio salen `lib/stopMeta.ts` y `ui/StopPending.tsx`. Tests en rojo primero: 1 de página (cabecera fuera del cuerpo que hace scroll) y 5 del widget (texto de no encontrada con «Parada 99999» en la cabecera, orden del cuerpo con «Actualizado», `Escape` desde la cabecera y desde el cuerpo, axe). `pnpm check:task` falla solo en el floor guard por el `test-deleted` de T1; el resto pasa: 2533 tests, 1 `skip` que ya existía, 100 % de 20 líneas cambiadas cubiertas, lint y `depcruise` sin errores.
- 2026-11-28: T4 hecha. Con una parada abierta, `BusMobileSheet` llama al sheet «Detalle de la parada», toma el asa de `useSheetSnap(...).hideLabel` («Ocultar detalle») y la franja de `StopStripLabel`: «Mostrar detalle · <nombre>», «Parada 72» mientras carga y «Parada no encontrada» con un `404`. `StopStripLabel` vive en el widget `bus-stop-detail` y no en `SheetStripLabel.tsx`, para no exportar `useStopDetail`. 4 tests nuevos en `BusPages.test.tsx`, en rojo primero. Una aserción de «abre el sheet cuando llega ?stop» pasa de «Ocultar lista» a «Ocultar detalle», como pide la spec; va en la fila E2, aprobado por el usuario. `pnpm check:task` falla solo en el floor guard por el `test-deleted` de T1; el resto pasa: 2539 tests, 1 `skip` que ya existía, 100 % de 73 líneas cambiadas cubiertas, lint y `depcruise` sin errores.
- 2026-11-28: T5 hecha. `useStopListFocusReturn` gana el argumento opcional `sheet: { detailHeading, listFallback }`, como `useListFocusReturn`: con él, una parada abierta desde su fila mueve el foco al nombre, y al cerrar el foco va a la fila, al encabezado «Paradas cercanas» o, si la lista vuelve dentro del sheet oculto (`inert`), al asa. Sin él, el escritorio no cambia: sus 5 tests pasan sin tocarlos. `BusMobilePage` crea los `ref` y `BusMobileSheet` los pone en el asa, en el título de `StopSheetHeader` y en un `div` alrededor de la lista. Tests en rojo primero: 2 de los 4 nuevos del hook (los otros 2 ya los cumplía) y 2 de página (abrir desde la fila y cerrar; cerrar tras abrir desde un enlace). `pnpm check:task` falla solo en el floor guard por el `test-deleted` de T1; el resto pasa: 2545 tests, 1 `skip` que ya existía, 100 % de 98 líneas cambiadas cubiertas, lint y `depcruise` sin errores.
- 2026-11-28: checkpoint final, prueba manual aprobada por el usuario. `pnpm check:task` falla solo en el floor guard por el `test-deleted` de `StopPopup.test.tsx` (aceptado); el resto en verde tras T5.
- 2026-11-28: tras el merge de #145, rebase sobre `main` y `StopPopup.test.tsx` en la «Ruta» de E2, que ahora cubre su borrado. `node scripts/floor-guard.mjs`: clean.
- 2026-11-28: mergeado en `main` con el PR #144, tras el #145 (el floor guard acepta un archivo de test borrado que nombra una excepción aprobada). `pnpm check:task` quedó en verde. E2 se quita de `CONSTRAINTS.md`; spec, plan y capability map pasan a `implemented`.
