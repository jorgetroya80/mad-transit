# Plan: web-bus-attribution

- Created: 2026-12-02
- Status: **implemented** (2026-12-02)
- Spec: [SPEC-web-bus-attribution.md](../specs/SPEC-web-bus-attribution.md)

## Overview

Bus pasa a mostrar «Powered by EMT de Madrid» con el `DataAttribution` de `shared/ui`, sin tocarlo y en los mismos sitios que BiciMAD. Son dos tareas en una rama y un PR `feat(web)`:

- La primera pone la atribución al pie de la lista de paradas, en escritorio y en móvil.
- La segunda la pone al pie de la parada abierta en el sheet de móvil.

Cada tarea deja una pantalla que cumple las condiciones de MobilityLabs.

## Decisiones de implementación

- **Una rama, `feat/web-bus-attribution`, desde `main`.**
  - Un commit por tarea, sin `Co-Authored-By`.
  - La spec, este plan y el capability map entran en el commit de T1.
- **El pie de la lista vive en `BusPanel`** (supuesto 2), que montan las dos páginas.
  - El contenedor es `flex flex-1 flex-col gap-4`, con `BusStopList` y un `<footer className="mt-auto">` con `DataAttribution`.
  - En escritorio, `flex-1` lo estira dentro de la columna `min-h-full` del `SidePanel`. Así el pie queda abajo, como el de `DesktopPanel`.
  - En móvil, el envoltorio de `BusMobileSheet` que lleva `panelRef` pasa a `flex min-h-full flex-col`, como la raíz de `MobilePanel`. Sin esto, `mt-auto` no tiene alto que repartir.
- **El pie de la parada abierta vive en `StopSheetBody`** (supuesto 3).
  - Su raíz pasa de `flex flex-col gap-4` a `flex min-h-full flex-col gap-4`.
  - Debajo de `BodyContent` va `<footer className="mt-auto"><DataAttribution /></footer>`. Así sale en todos los estados: cargando, error, no encontrada y con datos. Es lo mismo que hace `StationSheetBody`.
  - `SelectedStopCard`, la ficha de escritorio, no cambia.
- **Los tests buscan el enlace por rol y nombre**: `getByRole('link', { name: 'EMT de Madrid' })`.
  - Comprobar que hay uno solo (supuesto 4) con `getAllByRole(...).toHaveLength(1)` sobre la página entera.
- **Sin dependencias nuevas.** `DataAttribution` y sus tests no cambian.

## Grafo de dependencias

```
T1 pie en la lista (BusPanel, escritorio y móvil)
          │
          ▼
T2 pie en la parada abierta (StopSheetBody, móvil)
          │
          ▼
Checkpoint final (manual, docs)
```

T2 no depende del código de T1. Va detrás porque el test de «un solo enlace» en móvil necesita los dos pies, y porque comparten la rama.

## Task List

- [x] **T1: la atribución al pie de la lista de paradas** (S, ~30 min)
  - Descripción: primero los tests en `BusPages.test.tsx`, uno en «from md» y otro en «below md»: con Bus elegido, el panel o el sheet muestran el enlace «EMT de Madrid» a `https://www.emtmadrid.es`. Después, `BusPanel` monta el pie y `BusMobileSheet` estira su envoltorio.
  - Aceptación:
    - En escritorio, el panel «Paradas» muestra la atribución, con o sin parada abierta. Con la ficha abierta hay un solo enlace (SC1, SC4).
    - En móvil, la lista del sheet acaba con la atribución (SC2).
    - Los tests de axe de la lista y los de BiciMAD pasan sin cambios en sus aserciones (SC5).
  - Verificación:
    - `pnpm --filter web exec vitest run src/pages/map`
    - `pnpm check:task`
  - Archivos:
    - `pages/map/ui/{BusPanel,BusMobileSheet,BusPages.test}.tsx`
    - spec, plan y capability map
  - Dependencias: ninguna.

- [x] **T2: la atribución al pie de la parada abierta en móvil** (S, ~30 min)
  - Descripción:
    - Primero los tests en `StopSheet.test.tsx`: `StopSheetBody` muestra el enlace con la parada cargada, mientras carga, con `404` y con `502`.
    - Después, un test en «below md» de `BusPages.test.tsx`: con `?stop=72` hay un solo enlace en la pantalla.
    - Por último, el pie en `StopSheetBody`.
  - Aceptación:
    - La parada abierta en el sheet acaba con la atribución en todos sus estados (SC3).
    - Nunca hay dos atribuciones en la pantalla (SC4).
    - El test de axe del sheet con la parada abierta sigue pasando.
  - Verificación:
    - `pnpm --filter web exec vitest run src/widgets/bus-stop-detail src/pages/map`
    - `pnpm --filter web depcruise`
    - `pnpm check:task`
  - Archivos: `widgets/bus-stop-detail/ui/{StopSheet,StopSheet.test}.tsx` y `pages/map/ui/BusPages.test.tsx`.
  - Dependencias: T1.

### Checkpoint final

- [x] Prueba manual en `pnpm --filter web dev:mock`:
  - A 1440 px, en `/?service=bus`, la atribución sale al pie del panel. Al abrir una parada, el pie sigue y la ficha no la repite.
  - A 390 px, con el sheet en `half` y en `full`, la atribución sale al final de la lista.
  - A 390 px, en `/?service=bus&stop=72`, la atribución sale al final de la parada.
  - El enlace abre la web de la EMT en otra pestaña.
  - BiciMAD sigue igual.
- [x] `pnpm check:task` en verde, con el resultado real en el changelog (SC6).
- [ ] Permiso del usuario para hacer push, abrir el PR y hacer el merge.
- [ ] Tras el merge, un PR `docs` pasa la spec, el plan y el capability map a `implemented`.

## Riesgos

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| El `mt-auto` no baja el pie porque el contenedor no tiene alto | Bajo | Se copian las clases de BiciMAD (`min-h-full` en la raíz del sheet y `flex-1` en el panel), y se comprueba en la prueba manual con una lista corta. |
| Un test de bus que hoy busca un único `link` falla al aparecer el de la EMT | Bajo | Hoy ningún test de bus busca enlaces sin nombre. Si alguno falla, se acota con el nombre accesible, sin reescribir su aserción. |
| Dos atribuciones en el sheet al pasar de la lista a la parada | Bajo | El sheet monta la lista o la parada, nunca las dos. Un test de T2 lo fija. |

## Open Questions

Ninguna.

## Changelog

- 2026-12-02: plan creado a partir de la spec aprobada.
- 2026-12-02: plan aprobado por el usuario al lanzar `/agent-skills:build auto`.
- 2026-12-02: T1 hecha. `BusPanel` envuelve la lista en `flex flex-1 flex-col gap-4` con un `<footer className="mt-auto">` y `DataAttribution`. En móvil, el envoltorio con `panelRef` de `BusMobileSheet` pasa a `flex min-h-full flex-col`. Tres tests nuevos en `BusPages.test.tsx`, los tres en rojo primero: el enlace al pie del panel «Paradas», un solo enlace con la ficha abierta y el enlace al pie de la lista del sheet. `pnpm check:task` en verde: floor guard clean, 2582 tests, 1 `skip` que ya existía, 100 % de 7 líneas cambiadas cubiertas, `depcruise` sin violaciones. `tsc --noEmit` en verde.
- 2026-12-02: T2 hecha. `StopSheetBody` pasa a `flex min-h-full flex-col gap-4` y acaba con un `<footer className="mt-auto">` con `DataAttribution`, como `StationSheetBody`. Cinco tests nuevos, todos en rojo primero: cuatro en `StopSheet.test.tsx` (con datos, cargando, `404` y `502`) y uno en `BusPages.test.tsx` (un solo enlace, en el cuerpo del sheet, con `?stop=72`). El lint (`vitest/expect-expect`) no cuenta un helper con `expect` dentro, así que la aserción va en cada test. `pnpm check:task` en verde: floor guard clean, 2587 tests, 1 `skip` que ya existía, 100 % de 10 líneas cambiadas cubiertas, `depcruise` sin violaciones.
- 2026-12-02: checkpoint final, prueba manual aprobada por el usuario. `pnpm check:task` en verde tras T2.
- 2026-12-02: implemented tras el merge del PR #151.
