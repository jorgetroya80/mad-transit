# Plan: web-bus-favorites

- Created: 2026-12-02
- Status: **implemented** (2026-12-02)
- Spec: [SPEC-web-bus-favorites.md](../specs/SPEC-web-bus-favorites.md)

## Overview

Favoritos de paradas de bus, como los de estaciones de BiciMAD: la estrella en la parada abierta (ficha de escritorio y sheet de móvil) y una sección plegable «Favoritas» arriba de «Paradas cercanas». Son cuatro tareas en una rama y un PR `feat(web)`. La primera prepara `features/toggle-favorite` para dos servicios sin cambiar BiciMAD. Cada una de las otras tres deja algo que el usuario puede usar: marcar, ver la sección y volver con el foco a la fila correcta.

## Decisiones de implementación

- **Una rama, `feat/web-bus-favorites`, desde `main`**, con un commit por tarea y sin `Co-Authored-By`. La spec, este plan y el capability map entran en el commit de T1.
- **El servicio es un parámetro obligatorio**: `useFavorites(service)` y `<FavoriteButton service number />`, con `service: 'bicimad' | 'bus'`. Un valor por defecto escondería qué clave usa cada llamada. Las claves van en un mapa en `shared/config` (`FAVORITES_STORAGE_KEYS` y `FAVORITES_OPEN_STORAGE_KEYS`, o el nombre que encaje): BiciMAD mantiene `bicimad-now:favorites` y `bicimad-now:favorites-open`, y bus usa `mad-transit:bus-favorites` y `mad-transit:bus-favorites-open` (decisión 1). Los nombres de hoy (`FAVORITES_STORAGE_KEY`, `FAVORITES_OPEN_STORAGE_KEY`) se sustituyen por el mapa.
- **`pickFavorites` se mueve con `git mv`** a `features/toggle-favorite/lib`, con su test (supuesto 3). Así el floor guard ve un renombrado, no un test borrado.
- **La distancia de las favoritas** sale de las paradas cercanas que ya pide la lista (`useNearbyStopList`): si una favorita está entre ellas, la fila toma su `distanceMeters`; si no, no muestra distancia (supuesto 5). No hay petición nueva.
- **La sección** es `FavoriteStops` en `widgets/bus-stop-list`, copia de la forma de `FavoriteStations`: `Disclosure` con «Favoritas», el número e icono `star-filled`, `headingLevel={3}` (el de «Paradas cercanas»), plegado en `useLocalStorage`. Las filas son `BusStopRows`.
- **El foco** (supuesto 7): las filas ya llevan `data-stop-number`; cada sección lleva `data-stop-list="favorites"` o `data-stop-list="nearby"`. `useStopListFocusReturn` recuerda `{ section, number }` del clic y busca esa fila en esa sección. Sin origen, va al primer encabezado de la lista. `useListFocusReturn` y BiciMAD no cambian.
- **Sin dependencias nuevas.**

## Grafo de dependencias

```
T1 toggle-favorite con servicio + claves de bus + pickFavorites movido
          │
          ├──────────────────────────────┐
          ▼                              ▼
T2 estrella en la ficha y el sheet   T3 sección «Favoritas» en la lista
                                         │
                                         ▼
                                     T4 foco a la fila de su sección
          └──────────────┬───────────────┘
                         ▼
              Checkpoint final (manual, docs)
```

T2 y T3 no dependen entre sí; van en serie porque comparten la rama.

## Task List

- [x] **T1: favoritas por servicio** (M, ~1 h)
  - Descripción: test primero en `useFavorites.test.tsx`: con `useFavorites('bus')`, marcar «72» lo guarda en `mad-transit:bus-favorites` y `useFavorites('bicimad')` no lo ve, y al revés (SC5). Después, `useFavorites` y `FavoriteButton` reciben `service`; las claves pasan a un mapa por servicio en `shared/config`; `StationSheet`, `SelectedStationCard`, `useFavoriteStations` y `FavoriteStations` pasan `'bicimad'`. `pickFavorites` y su test se mueven con `git mv` a `features/toggle-favorite/lib` y se exportan desde su `index.ts`.
  - Aceptación:
    - Las favoritas de bus y las de BiciMAD no se mezclan con el mismo número (SC5).
    - Las claves de BiciMAD no cambian: sus tests y los de `shared/config` pasan con los mismos valores (SC6).
    - `pickFavorites` tiene los mismos tests en su nueva ruta.
  - Verificación: `pnpm --filter web exec vitest run src/features/toggle-favorite src/shared/config src/widgets/station-list src/widgets/station-card`; `pnpm --filter web depcruise`; `pnpm check:task`.
  - Archivos: `shared/config/{constants,index,index.test}.ts`, `features/toggle-favorite/{index.ts,model/useFavorites{,.test}.ts(x),ui/FavoriteButton{,.test}.tsx,lib/pickFavorites{,.test}.ts}`, `widgets/station-list/{model/useFavoriteStations.ts,ui/FavoriteStations.tsx}`, `widgets/station-card/ui/{StationSheet,SelectedStationCard}.tsx`, spec, plan, capability map.
  - Dependencias: ninguna.

- [x] **T2: la estrella en la parada abierta** (S, ~40 min)
  - Descripción: test primero en `BusStopCard.test.tsx` y `StopSheet.test.tsx`. `SelectedStopCard` y `StopSheetHeader` pasan `<FavoriteButton service="bus" number={number} />` como `titleAction` de `Card.Header`, solo con `detail.stop` (supuesto 4).
  - Aceptación:
    - Con la parada cargada, «Favorita» con `aria-pressed="false"`; pulsarla la pone a `true` y la guarda en `mad-transit:bus-favorites` (SC1).
    - Sin estrella mientras carga, con error y con «Parada no encontrada».
    - axe sin infracciones en la ficha y el sheet con la estrella.
  - Verificación: `pnpm --filter web exec vitest run src/widgets/bus-stop-detail`; `pnpm check:task`.
  - Archivos: `widgets/bus-stop-detail/ui/{SelectedStopCard,StopSheet,BusStopCard.test,StopSheet.test}.tsx`.
  - Dependencias: T1.

- [x] **T3: la sección «Favoritas» en la lista de paradas** (M, ~1 h 30 min)
  - Descripción: test primero en `BusStopList.test.tsx` con MSW y `localStorage`. `useFavoriteStops` toma la lista completa (`useAllStops`) y `pickFavorites` con `useFavorites('bus')`, y añade `distanceMeters` desde las cercanas. `FavoriteStops` pinta el `Disclosure` (supuesto 5) con `BusStopRows` y el plegado en `mad-transit:bus-favorites-open`. `BusStopList` la monta encima de «Paradas cercanas», en las dos pantallas.
  - Aceptación:
    - Con favoritas, «Favoritas» sale arriba con sus filas en orden de marcado, también una fuera de los 500 m, con su distancia solo si está entre las cercanas; tocar una escribe `?stop` (SC2).
    - Sin favoritas, o sin datos de la lista completa (cargando, error, sin conexión), no hay sección; con datos y un refresco fallido, las filas se quedan (supuesto 6).
    - El plegado y las favoritas siguen al recargar; un valor corrupto en cualquiera de las dos claves no rompe la lista (SC4). axe sin infracciones.
  - Verificación: `pnpm --filter web exec vitest run src/widgets/bus-stop-list src/pages/map`; `pnpm --filter web depcruise`; `pnpm check:task`.
  - Archivos: `widgets/bus-stop-list/{model/useFavoriteStops.ts,ui/FavoriteStops.tsx,ui/BusStopList.tsx,ui/BusStopList.test.tsx}`.
  - Dependencias: T1.

- [x] **T4: el foco vuelve a la fila de su sección** (S, ~45 min)
  - Descripción: test primero en `useStopListFocusReturn.test.tsx`: con la misma parada en «Favoritas» y en «Paradas cercanas», abrirla desde «Favoritas» y cerrarla deja el foco en la fila de «Favoritas»; sin origen, en el primer encabezado. Después, cada sección lleva `data-stop-list` con su nombre y el hook recuerda sección y número (supuesto 7). Un test de página por pantalla.
  - Aceptación:
    - Abrir desde «Favoritas» y cerrar devuelve el foco a esa fila, en escritorio y en móvil (SC3).
    - Sin fila de origen, el foco va a «Favoritas» si la sección está, o a «Paradas cercanas» si no.
    - Los tests de foco de hoy (web-bus-stop-card y web-bus-stop-sheet) pasan sin cambios en sus aserciones.
  - Verificación: `pnpm --filter web exec vitest run src/pages/map src/widgets/bus-stop-list`; `pnpm check:task`.
  - Archivos: `pages/map/model/useStopListFocusReturn{,.test}.ts(x)`, `widgets/bus-stop-list/ui/{BusStopList,FavoriteStops}.tsx`, `pages/map/ui/{BusPages,BusDesktopPage}.test.tsx`.
  - Dependencias: T3.

### Checkpoint final

- [x] Prueba manual en `pnpm --filter web dev:mock`, a 1440 px y a 390 px:
  - `/?service=bus&stop=72`: marcar la estrella y cerrar; «Favoritas» sale arriba;
  - abrir la favorita desde su fila y cerrar: el foco vuelve a esa fila;
  - recargar: siguen la favorita y el plegado;
  - desmarcar: la sección desaparece;
  - BiciMAD: sus favoritas siguen como antes y la estación 72 no aparece marcada.
- [x] `pnpm check:task` en verde, con el resultado real en el changelog (SC7).
- [x] Permiso del usuario para hacer push, abrir el PR y hacer el merge. Tras el merge, la spec, el plan y el capability map pasan a `implemented` en un PR `docs`.

## Riesgos

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Cambiar `useFavorites` o las claves rompe las favoritas guardadas de BiciMAD | Alto | Las claves de BiciMAD no cambian de valor; un test de T1 lo fija. Los tests de BiciMAD pasan sin cambios en sus aserciones. |
| Cambiar la firma de `useFavorites` y `FavoriteButton` toca tests de BiciMAD | Bajo | Solo cambian las llamadas (`render`, `renderHook`), no las aserciones, así que el floor guard no avisa. |
| Mover `pickFavorites` se lee como test borrado | Bajo | `git mv` con el mismo contenido: el guard ve un renombrado. |
| La lista completa (unas 4.900 paradas) se recorre en cada render | Bajo | `pickFavorites` usa un `Map`; `useAllStops` tiene `staleTime` de un día y ya la pide el buscador. |
| Con una parada en las dos secciones, el foco va a la fila equivocada | Medio | T4 recuerda sección y número, con un test que tiene la misma parada en las dos. |

## Open Questions

Ninguna.

## Changelog

- 2026-12-02: plan creado a partir de la spec aprobada.
- 2026-12-02: plan aprobado por el usuario.
- 2026-12-02: T1 hecha. Cambio frente a la decisión de las claves: en lugar de sustituir `FAVORITES_STORAGE_KEY` y `FAVORITES_OPEN_STORAGE_KEY` por un mapa, se mantienen y se añaden `BUS_FAVORITES_STORAGE_KEY` y `BUS_FAVORITES_OPEN_STORAGE_KEY`; el mapa servicio → clave vive en `useFavorites`. Sustituirlas habría reescrito aserciones de BiciMAD que el floor guard marca. `useFavorites(service)` y `<FavoriteButton service number />` con `service: 'bicimad' | 'bus'` obligatorio; BiciMAD pasa `'bicimad'`. `pickFavorites` y su test se mueven con `git mv` a `features/toggle-favorite/lib` y se exportan. Tests en rojo primero: las claves de bus en `shared/config` y las favoritas de bus separadas de las de BiciMAD con el mismo número (SC5). `pnpm check:task` en verde: floor guard clean, 2547 tests, 1 `skip` que ya existía, `depcruise` sin violaciones.
- 2026-12-02: T2 hecha. `SelectedStopCard` y `StopSheetHeader` pasan `<FavoriteButton service="bus" number={number} />` como `titleAction` de `Card.Header`, solo con `detail.stop`. 8 tests nuevos (4 en `BusStopCard.test.tsx`, 4 en `StopSheet.test.tsx`): los 2 de marcar en rojo primero; los 6 de «sin estrella» (cargando, `404`, `502`) ya pasaban y quedan como guarda. Los tests de axe de la ficha y del sheet ya cubren la estrella. `pnpm check:task` en verde: floor guard clean, 2555 tests, 1 `skip` que ya existía, 100 % de 13 líneas cambiadas cubiertas, `depcruise` sin violaciones.
- 2026-12-02: T3 hecha. `useFavoriteStops` toma `useAllStops` con `pickFavorites` y `useFavorites('bus')`, y copia `distanceMeters` de las cercanas que ya tiene la lista. `FavoriteStops` pinta el `Disclosure` «Favoritas · N» (`star-filled`, `h3`) con `BusStopRows` y el plegado en `mad-transit:bus-favorites-open`; va tras los avisos y antes de «Paradas cercanas», como en BiciMAD. 7 tests nuevos en `BusStopList.test.tsx`: los 4 de la sección con favoritas (orden y distancias, abrir, plegado que persiste, axe) en rojo primero; los de sin favoritas, valores corruptos y lista completa que falla ya pasaban. Sin test propio: sin conexión y refresco fallido con datos. Los dos dependen de que React Query no tenga datos o los conserve, y `useFavoriteStops` solo mira `data`. `pnpm check:task` en verde: floor guard clean, 2566 tests, 1 `skip` que ya existía, 100 % de 14 líneas cambiadas cubiertas, `depcruise` sin violaciones.
- 2026-12-02: T4 hecha. `useStopListFocusReturn` recuerda `{ section, number }` del clic (como `rowOriginOf` en BiciMAD) y busca la fila en esa sección; sin origen, enfoca el primer `h3` de una sección, que con favoritas es el de «Favoritas». La lista nombra sus secciones: `data-stop-list="favorites"` en un envoltorio de `FavoriteStops` y `data-stop-list="nearby"` en «Paradas cercanas». Tests en rojo primero: abrir desde «Paradas cercanas» con la misma parada en las dos secciones (el hook enfocaba la fila de favoritas), y un test de página por pantalla (abrir desde «Favoritas» y cerrar). Los de abrir desde «Favoritas» y sin origen ya pasaban. Los tests de foco de web-bus-stop-card y web-bus-stop-sheet pasan sin cambios. `pnpm check:task` en verde: floor guard clean, 2571 tests, 1 `skip` que ya existía, 100 % de 46 líneas cambiadas cubiertas, `depcruise` sin violaciones.
- 2026-12-02: checkpoint final, prueba manual aprobada por el usuario. `pnpm check:task` en verde tras T4.
- 2026-12-02: revisión del PR #148 (aprobada por el usuario: nit y opcionales). Comentario partido de `useStopListFocusReturn` arreglado. El plegado pasa a `useFavoritesOpen(service)` en `features/toggle-favorite`: las claves de favoritas y de plegado de los dos servicios viven en `model/storageKeys.ts`, y `FavoriteStations` y `FavoriteStops` dejan de repetir `parseOpen`. 3 tests nuevos del hook, en rojo primero porque no existía; los de BiciMAD pasan sin cambios. El supuesto 6 de la spec se ajusta al caso sin conexión con la lista ya cargada.
- 2026-12-02: segunda revisión del PR #148 con clean-code (aprobada por el usuario: nits y opcional 1). El comentario de `FavoriteButton` vuelve encima de la función; fuera el alias `FAVORITE_NEAR_LABEL` del test; `rowButton` busca las filas con el selector de su sección, como `findRow` en BiciMAD. `pnpm check:task` en verde: floor guard clean, 2579 tests, 1 `skip` que ya existía, 100 % de 48 líneas cambiadas cubiertas.
- 2026-12-02: mergeado en `main` con el PR #148, tras dos revisiones. `pnpm check:task` quedó en verde. Spec, plan y capability map pasan a `implemented`.
