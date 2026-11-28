# Plan: web-bus-stop-card

- Created: 2026-11-28
- Status: **implemented** (2026-11-28)
- Spec: [SPEC-web-bus-stop-card.md](../specs/SPEC-web-bus-stop-card.md)

## Overview

En escritorio, la parada abierta pasa del panel a una ficha flotante sobre el mapa, como la estación de BiciMAD: la lista queda siempre visible, el mapa ya no pinta el popup y deja sitio a la ficha. Son cinco tareas en una rama y un PR `feat(web)`. Primero van las piezas sueltas (mapa sin popup, tabla y ficha), que no cambian nada visible; la tarea 4 las conecta en `BusDesktopPage` y la 5 devuelve el foco a la lista. El móvil no cambia en ninguna.

## Decisiones de implementación

- **Una rama, `feat/web-bus-stop-card`, desde `main`**, con un commit por tarea y sin `Co-Authored-By`. La spec, este plan y el capability map entran en el commit de T1.
- **La ficha vive en `widgets/bus-stop-detail`** (supuesto 3): `BusStopCard` se exporta junto a `BusStopDetail` y comparte sus piezas internas. `LoadError` sale de `BusStopDetail.tsx` a `ui/StopLoadError.tsx` para que la usen los dos; es un cambio interno del widget.
- **«Parada no encontrada» de la ficha es propio**, con el texto del supuesto 10 y en línea con `CardBody` de BiciMAD (texto con `role="alert"` y `Button` «Volver a la lista»). El `NotFound` del detalle de móvil, con su `EmptyState` y su texto, no cambia.
- **`Arrivals` gana dos props opcionales**, con los valores de hoy por defecto para que el móvil no cambie: `title` («Llegadas» por defecto; la ficha pasa «Próximas llegadas») y `headingLevel` (4 por defecto; la ficha pasa 3 bajo el título de nivel 2 de `Card.Header`). Con `showUpdated`, la ficha pinta «Actualizado hace X» con `StatusText` `success` también con llegadas frescas (supuesto 5).
- **La tabla de la ficha usa `Table` de `shared/ui`** (supuesto 6). La `LineTable` propia de `BusStopDetail.tsx` se queda para el detalle, que en escritorio deja de montarse, y en móvil se usa `LineList`. Quitar `LineTable` cuando deje de usarse va en T4.
- **Mapa sin popup con `showPopup`** (por defecto `true`) en `BusStopsMap` (supuesto 7). `BaseMap` no cambia: ya acepta `popup` opcional.
- **Foco de vuelta con un hook propio de bus**, `useStopListFocusReturn`, en `pages/map/model` (supuesto 9). La lista de bus tiene una sola sección, así que basta con el número: las filas ganan `data-stop-number` en su `<li>` y el hook enfoca el botón de esa fila o, si no hay, el `h3` «Paradas cercanas». `useListFocusReturn` y `stationListFocus` no cambian, así que BiciMAD no se toca (Boundaries: preguntar antes de cambiarlo).
- **Sin dependencias nuevas.**

## Grafo de dependencias

```
T1 BusStopsMap showPopup ───────────────────────────┐
T2 scheduleNote + tabla de líneas de la ficha ──┐   │
                                                ▼   │
T3 BusStopCard (cabecera, estados, llegadas) ───────┤
                                                    ▼
                         T4 BusDesktopPage: lista + ficha + focusPadding, sin popup
                                                    │
                                                    ▼
                         T5 foco de vuelta a la fila de la parada
                                                    │
                                                    ▼
                                         Checkpoint final (manual, docs)
```

T1 y T2 no dependen entre sí; van en serie porque comparten rama.

## Task List

- [x] **T1: `BusStopsMap` sin popup con `showPopup`** (XS, ~20 min)
  - Descripción: test primero en `BusStopsMap`: con `showPopup={false}` y `?stop`, el mapa no pinta el popup y el punto sigue seleccionado; sin la prop, el popup sale como hoy. Después, `showPopup = true` en las props y `popup={showPopup ? popup : undefined}`. La spec, el plan y el capability map entran en este commit.
  - Aceptación:
    - Con `showPopup={false}` no hay diálogo «Parada 72» y `selectedId` sigue siendo la parada.
    - Sin la prop, los tests del popup de hoy pasan sin cambios.
  - Verificación: `pnpm --filter web exec vitest run src/widgets/bus-stops-map`; `pnpm check:task`.
  - Archivos: `widgets/bus-stops-map/ui/BusStopsMap{,.test}.tsx`, spec, plan, capability map.
  - Dependencias: ninguna.

- [x] **T2: tabla de líneas de la ficha** (S, ~40 min)
  - Descripción: `scheduleNote(row)` en `widgets/bus-stop-detail/lib/` (Code Style de la spec), con su test. `CardLines` en `ui/CardLines.tsx` traduce las `LineRow` a la `Table` de `shared/ui`: «Línea» (60 px, `Tag` con `ring` y `variant="inverse"` si es nocturna), «Hacia» (resto, `strong`) y «Horario» (116 px, con la nota), con el nombre «Líneas de la parada y horario de hoy». Encima, el encabezado «Líneas de esta parada · horario de hoy» con el nivel que reciba.
  - Aceptación:
    - `scheduleNote` da «cada 8–15 min» y «cada 20–35 min · Nocturno».
    - La tabla tiene 3 cabeceras de columna, una fila por línea, y «Nocturno» en texto en las nocturnas.
    - axe sin infracciones.
  - Verificación: `pnpm --filter web exec vitest run src/widgets/bus-stop-detail`; `pnpm check:task`.
  - Archivos: `widgets/bus-stop-detail/lib/scheduleNote{,.test}.ts`, `widgets/bus-stop-detail/ui/CardLines{,.test}.tsx`.
  - Dependencias: ninguna.

- [x] **T3: `BusStopCard` con cabecera, estados y llegadas** (M, ~1 h 30 min)
  - Descripción: test primero con MSW. `BusStopCard` lee `?stop` con `useSelectedStop` y monta `SelectedStopCard` con `key={number}`, o nada sin parada. `SelectedStopCard` es un `Card` flotante (supuestos 3 a 5): `absolute top-4 right-4`, 380 px, `max-w-[calc(100%-2rem)]`, `max-h-[calc(100%-196px)]` con scroll, `onEscape={clear}`; `Card.Header` con meta «Parada 72 · a 45 m», título (nombre o «Parada 72»), dirección y `IconButton` «Cerrar la ficha de la parada». Cuerpo: `StaleNotice`, `Arrivals` con «Próximas llegadas», nivel 3 y `showUpdated`, y `CardLines` (T2). Estados: `isNotFound` con el texto del supuesto 10 y «Volver a la lista»; error con `StopLoadError` (sacado de `BusStopDetail.tsx`); cargando con el spinner de hoy. Se exporta desde `index.ts`.
  - Aceptación:
    - La ficha muestra cabecera, llegadas y tabla; sin distancia si la parada no está en las cercanas.
    - El `404` problem+json del API muestra el aviso, no pide llegadas y no reintenta; un `502` en la misma petición muestra «No se pudo cargar la parada» con «Reintentar» (supuestos 10 y 11).
    - El botón de cerrar y `Escape` quitan `?stop`; abrirla no mueve el foco. Los tests de `BusStopDetail` y `Arrivals` pasan sin cambios.
  - Verificación: `pnpm --filter web exec vitest run src/widgets/bus-stop-detail`; `pnpm check:task`.
  - Archivos: `widgets/bus-stop-detail/ui/{BusStopCard,SelectedStopCard,SelectedStopCard.test,StopLoadError}.tsx`, `ui/Arrivals.tsx`, `ui/BusStopDetail.tsx`, `index.ts`.
  - Dependencias: T2.

- [x] **T4: `BusDesktopPage` con la lista siempre y la ficha sobre el mapa** (M, ~1 h)
  - Descripción: test primero en `BusDesktopPage.test.tsx`. En escritorio el panel monta siempre `BusStopList` (`BusPanel` solo cambia la lista por el detalle con `layout="mobile"`), y sobre el mapa va `BusStopCard`. `BusStopsMap` recibe `showPopup={false}` y `focusPadding={{ bottom: 0, right: 396 }}` (supuesto 8, constante con su comentario como `CARD_COVERED_MAP`). Se quita `LineTable` de `BusStopDetail.tsx` si ya no la usa nadie, y la rama `layout === 'desktop'` que la elegía.
  - Aceptación:
    - Con `?service=bus&stop=72`, la lista «Paradas cercanas» sigue visible con la fila 72 marcada (`aria-current` o el estado de `ListItem`) y la ficha muestra la parada; tocar otra fila cambia la ficha (SC1, SC6).
    - No hay popup en escritorio; `BusPages.test.tsx` (móvil) pasa sin cambios, con popup y detalle en el sheet (SC2).
    - `BaseMap` recibe `focusPadding` con 396 a la derecha; «Ver en el mapa» sigue encuadrando la parada y el autobús (SC5).
  - Verificación: `pnpm --filter web exec vitest run src/pages/map src/widgets/bus-stop-detail`; `pnpm --filter web depcruise`; `pnpm check:task`.
  - Archivos: `pages/map/ui/{BusDesktopPage,BusDesktopPage.test,BusPanel}.tsx`, `widgets/bus-stop-detail/ui/BusStopDetail{,.test}.tsx`.
  - Dependencias: T1, T3.

- [x] **T5: el foco vuelve a la fila de la parada** (S, ~45 min)
  - Descripción: test primero en `useStopListFocusReturn.test.tsx`, como el de BiciMAD. `BusStopRows` pone `data-stop-number` en cada `<li>`. El hook escucha los clics del panel para recordar la fila y, al cerrarse la ficha, enfoca su botón o, si se abrió desde el mapa, el buscador o un enlace, el `h3` «Paradas cercanas» (con `tabIndex={-1}`). En `BusDesktopPage`, el `ref` va en `SidePanel`.
  - Aceptación:
    - Abrir desde la fila y cerrar con el botón, con `Escape` o con atrás deja el foco en esa fila (SC4).
    - Abrir desde el mapa o con `?stop` en la URL y cerrar deja el foco en «Paradas cercanas».
    - Abrir la ficha no mueve el foco. Los tests de `useListFocusReturn` y de BiciMAD pasan sin cambios.
  - Verificación: `pnpm --filter web exec vitest run src/pages/map src/widgets/bus-stop-list`; `pnpm check:task`.
  - Archivos: `pages/map/model/useStopListFocusReturn{,.test}.ts(x)`, `pages/map/ui/BusDesktopPage.tsx`, `widgets/bus-stop-list/ui/{BusStopRows,BusStopList}.tsx`.
  - Dependencias: T4.

- [x] **T6: cabecera fija y cuerpo con scroll en la ficha** (S, ~45 min)
  - Descripción: tras la prueba manual, el usuario vio que con muchas llegadas la ficha entera se desplazaba y el título y «Cerrar» se iban de la vista: el scroll estaba en el envoltorio, como en el tablero. `Card` gana `fitHeight` (`min-h-0 max-h-full`) y `Card.Body` gana `scrollable` (`min-h-0 overflow-y-auto`), genéricos y apagados por defecto. `SelectedStopCard` pasa el alto máximo a un envoltorio `flex flex-col` sin `overflow`, y el contenido va en `Card.Body scrollable`.
  - Aceptación:
    - La cabecera (meta, título y «Cerrar») queda fuera del elemento que hace scroll; solo se desplaza el cuerpo.
    - Sin las opciones, `Card` y `Card.Body` pintan lo de hoy: los tests de `Card` y de BiciMAD pasan sin cambios.
  - Verificación: `pnpm --filter web exec vitest run src/shared/ui/card src/widgets/bus-stop-detail`; `pnpm check:task`.
  - Archivos: `shared/ui/card/Card{,.test}.tsx`, `widgets/bus-stop-detail/ui/{SelectedStopCard,BusStopCard.test}.tsx`.
  - Dependencias: T3.

### Checkpoint final

- [x] Prueba manual en `pnpm --filter web dev:mock` a 1440 px contra el tablero «Bus · escritorio — parada abierta (patrón BiciMAD)»: `/?service=bus&stop=72`, lista con la fila marcada y ficha arriba a la derecha, sin popup; cambiar de parada desde la lista; «Ver en el mapa» con la parada y el autobús fuera de la ficha; cerrar con el botón, `Escape` y atrás, y ver el foco; `stop=99999` con la lista visible. A 390 px, el móvil igual que antes.
- [x] `pnpm check:task` en verde; resultado real en el changelog (SC7). En verde salvo el floor guard por E2, que solo avisa en CI; ver el changelog.
- [x] Permiso del usuario para push, PR y merge. Tras el merge, la spec, el plan y el capability map pasan a `implemented` en un PR `docs`.

## Riesgos

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Cambiar `Arrivals` o sacar `LoadError` altera el detalle de móvil | Medio | Props opcionales con los valores de hoy; los tests de `BusStopDetail`, `Arrivals` y `BusPages` pasan sin cambios en T3 y T4. |
| La ficha de 380 px tapa los controles del mapa o la atribución | Bajo | `max-h-[calc(100%-196px)]` del tablero; se mira en el checkpoint manual. |
| El hook de foco de bus duplica lógica de `useListFocusReturn` | Bajo | Es más simple (una sección, sin sheet). Unificarlos cambiaría BiciMAD, así que se deja para después y se apunta si sale. |
| `focusPadding` sin probar en jsdom con MapLibre real | Bajo | El test comprueba la prop en el mock de `BaseMap`; el encuadre se mira a mano. |

## Open Questions

Ninguna.

## Changelog

- 2026-11-28: plan creado y aprobado por el usuario.
- 2026-11-28: T1 hecha. `BusStopsMap` acepta `showPopup` (por defecto `true`) y con `false` no pasa `popup` a `BaseMap`; la parada sigue seleccionada. Un test nuevo, en rojo antes del cambio (recibía el popup «Parada 73»); el popup de siempre ya lo cubría un test que no cambia. `pnpm check:task` en verde (2484 tests, 1 `skip` que ya existía); 100 % de las 2 líneas cambiadas cubiertas; `depcruise` sin violaciones.
- 2026-11-28: T2 hecha. `scheduleNote` une «cada X» y «Nocturno» con « · » y deja fuera la frecuencia cuando no hay datos: vacía en una línea de día y «Nocturno» en una nocturna (caso que el plan no cubría). `toLineRows` exporta `NO_FREQUENCY` para no repetir «Sin datos». `CardLines` pinta el `h3` «Líneas de esta parada · horario de hoy» y la `Table` de 3 columnas; aún no la monta nadie (T3). En rojo primero porque los módulos no existían. `pnpm check:task` en verde (2499 tests, 1 `skip` que ya existía); 100 % de las 15 líneas cambiadas cubiertas.
- 2026-11-28: T3 hecha. `BusStopCard` (exportada) monta `SelectedStopCard` con `key={number}`: `Card` flotante de 380 px (`w-95`) con `max-h-[calc(100%-196px)]` y scroll, `Card.Header` con meta «Parada 72 · 12 m», título y «Cerrar la ficha de la parada», y `onEscape`. `Card.Header` no tiene subtítulo, así que la dirección va como primer párrafo del cuerpo. «Actualizado hace X» reutiliza `UpdatedAt` (el mismo de las llegadas antiguas) en lugar de un `StatusText` nuevo. `Arrivals` gana `title`, `headingLevel` (3 o 4) y `showUpdated`, con los valores de hoy por defecto. `LoadError` sale a `StopLoadError.tsx`. Un archivo de tests nuevo (10 tests: vacío sin `?stop`, cabecera con y sin distancia, llegadas y tabla, cierre con botón y `Escape`, foco sin mover, `404` sin llegadas ni reintento, `502` con «Reintentar», axe), en rojo primero porque el módulo no existía. Los tests de `BusStopDetail` y `Arrivals` pasan sin cambios. `pnpm check:task` en verde (2516 tests, 1 `skip` que ya existía); 100 % de las 69 líneas cambiadas cubiertas.
- 2026-11-28: T4 hecha. En escritorio `BusPanel` solo lista (el detalle queda para `layout="mobile"`, con un tipo por layout), y `BusDesktopPage` pone `BusStopCard` sobre el mapa, con `showPopup={false}` y `focusPadding` de 396 px a la derecha (`STOP_CARD_CLEARANCE_PX`). `BusStopDetail` pierde `layout` y `LineTable`: solo pinta la lista de líneas de móvil. Tests en rojo primero: 3 en `BusPages.test.tsx` (lista con la fila marcada junto a la ficha, cambiar de parada desde la lista, `404` en la ficha con la lista) y 1 en `BusDesktopPage.test.tsx` (mapa sin popup, `selectedId` y `focusPadding`, con un `BaseMap` simulado que guarda sus props). El floor guard marca 14 aserciones quitadas o reescritas del comportamiento que cambia la spec (detalle en el panel, tabla de 4 columnas, tests por `layout`); se añade la excepción E2 a `CONSTRAINTS.md`, aprobada por el usuario, que el guard también marca como `new-exception`. Por eso `pnpm check:task` falla solo en el floor guard (15 avisos); el resto pasa por separado: 2516 tests, 1 `skip` que ya existía, 100 % de las 79 líneas cambiadas cubiertas y `depcruise` sin violaciones.
- 2026-11-28: T5 hecha. `useStopListFocusReturn` en `pages/map/model` recuerda la última fila pulsada en el panel y, al cerrarse la ficha, enfoca esa fila si es la de la parada cerrada; si no (abierta desde el mapa, el buscador, un enlace u otra parada después), el `h3` «Paradas cercanas». Contrato de DOM: `data-stop-number` en el `<li>` de cada fila y `data-stop-list` en la sección, con el `h3` enfocable (`tabIndex={-1}`, `focus-ring`). `useListFocusReturn` y BiciMAD no cambian. Tests en rojo primero: 5 del hook y 2 de la página (cerrar tras abrir desde la fila, y tras abrir desde un enlace). `pnpm check:task` falla solo en el floor guard, con los mismos 15 avisos de T4 (E2), ninguno nuevo; el resto pasa: 2526 tests, 1 `skip` que ya existía, 100 % de las 117 líneas cambiadas cubiertas y `depcruise` sin violaciones.
- 2026-11-28: T6 hecha (añadida tras la prueba manual, aprobada por el usuario). `Card` gana `fitHeight` y `Card.Body` gana `scrollable`, apagados por defecto; `SelectedStopCard` desplaza solo el cuerpo y deja fija la cabecera con el título y «Cerrar». Tests en rojo primero: 3 en `Card.test.tsx` y 1 en `BusStopCard.test.tsx`. `pnpm check:task` falla solo en el floor guard, con los mismos 15 avisos de E2; el resto pasa: 2531 tests, 1 `skip` que ya existía, 100 % de las 127 líneas cambiadas cubiertas y `depcruise` sin violaciones.
- 2026-11-28: checkpoint final, prueba manual aprobada por el usuario (incluida la cabecera fija de T6). `pnpm check:task` sigue fallando solo en el floor guard por E2 (15 avisos); el resto en verde tras T6.
- 2026-11-28: mergeado en `main` con el PR #141. `pnpm check:task` quedó en verde salvo el floor guard, que avisaba por E2 y solo avisa en CI. E2 se quita y el guard aprende a reconocer las aserciones movidas y las excepciones aprobadas en el PR del plan `PLAN-floor-guard-moved-assertions.md`. Spec, plan y capability map pasan a `implemented`.
