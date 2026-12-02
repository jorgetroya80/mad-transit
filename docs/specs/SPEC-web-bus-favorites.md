# Spec: web-bus-favorites

- Created: 2026-12-02
- Status: **implemented** (2026-12-02)
- Plan: [PLAN-web-bus-favorites.md](../plans/PLAN-web-bus-favorites.md)

Módulo `web-bus-favorites` del [Capability Map](CAPABILITY-MAP.md). Añade favoritos de paradas de autobús, como los de estaciones de BiciMAD: una estrella en la parada abierta (ficha de escritorio y sheet de móvil) y una sección «Favoritas» arriba de la lista de paradas. La estrella sale en los tableros «Bus · escritorio — parada abierta (patrón BiciMAD)» y «Bus · móvil — parada abierta (patrón BiciMAD)» del lienzo «Mad Transit · rediseño», que es privado; la sección no tiene tablero de bus y sigue la de BiciMAD. Cierra la decisión 4 de [web-bus](SPEC-web-bus.md) y la decisión 1 de [web-bus-stop-card](SPEC-web-bus-stop-card.md) y [web-bus-stop-sheet](SPEC-web-bus-stop-sheet.md). No cambia el API ni el cliente.

## Objective

Que quien coge siempre los mismos autobuses tenga sus paradas a un toque, estén donde estén, como ya pasa con las estaciones de BiciMAD.

- Como usuario, marco una parada como favorita con la estrella de su ficha o de su sheet, y la desmarco igual.
- Como usuario, veo mis paradas favoritas en una sección «Favoritas» arriba de «Paradas cercanas», aunque estén lejos.
- Como usuario, toco una favorita y se abre su parada, como con cualquier fila.
- Como usuario, mis favoritas siguen ahí al recargar la página.
- Como usuario de lector de pantalla, la estrella dice si la parada es favorita.

**Fuera de alcance:** sincronizar favoritas entre dispositivos (no hay cuentas); ordenar las favoritas a mano; marcar las favoritas en el mapa o en el buscador; llegadas en las filas de favoritas (decisión 6 de web-bus: la lista no muestra llegadas); cambios en el API, en el cliente o en el comportamiento de BiciMAD.

## Decisiones

1. **Claves de `localStorage`** (2026-12-02, del usuario). `mad-transit:bus-favorites` para las favoritas y `mad-transit:bus-favorites-open` para el plegado de su sección, con el nombre actual de la app. Las de BiciMAD siguen con `bicimad-now:`.

## Assumptions

Salen de los tableros, de los favoritos de BiciMAD (`features/toggle-favorite`, `widgets/station-list`) y del código actual. Se confirman al aprobar el spec.

1. **Clave propia en `localStorage`.** Las paradas y las estaciones usan números que coinciden («72» existe en las dos), así que las paradas no pueden compartir `bicimad-now:favorites`. Las paradas van en claves nuevas (decisión 1). Las de BiciMAD no cambian, para no perder las favoritas guardadas.
2. **Mismo formato y misma validación.** Un array de números de parada (texto, tal como los da el API). Un valor guardado que no es válido se ignora sin errores, como hace `parseFavorites`. Una favorita que ya no existe en el API no se muestra.
3. **Se generaliza `features/toggle-favorite`.** `useFavorites` y `FavoriteButton` reciben el servicio (`'bicimad' | 'bus'`, o directamente la clave) en lugar de tener la de BiciMAD fija. BiciMAD pasa `bicimad` y se comporta igual que hoy. Así no se duplica el hook ni el botón. `pickFavorites`, que ya es genérico (`<T extends { number: string }>`), pasa de `widgets/station-list/lib` a `features/toggle-favorite` para que lo usen las dos listas sin que un widget importe otro. El plan decide la forma exacta.
4. **La estrella.** Es el `FavoriteButton` de hoy: nombre accesible «Favorita», `aria-pressed`, icono `star` / `star-filled`, tooltip «Añadir a favoritas» / «Quitar de favoritas».
   - En la ficha de escritorio (`SelectedStopCard`), como `titleAction` de `Card.Header`, al lado del título, igual que en `SelectedStationCard`.
   - En el sheet de móvil (`StopSheetHeader`), como `titleAction`, igual que en `StationSheetHeader`.
   - Solo con la parada cargada: mientras carga, con un error o con «Parada no encontrada» no hay estrella, como en BiciMAD.
5. **Sección «Favoritas» en la lista de paradas** (`widgets/bus-stop-list`), encima de «Paradas cercanas», en las dos pantallas, como `FavoriteStations`:
   - Se pliega con `Disclosure` («Favoritas», el número de favoritas, icono `star-filled`). Abierta por defecto, y el plegado se recuerda al recargar (supuesto 1).
   - Sin favoritas, la sección no aparece. Tampoco aparece mientras no hay datos de la lista completa (supuesto 6).
   - Las filas son las de `BusStopRows`: número, nombre, líneas y la fila de `?stop` marcada. La distancia sale solo si la parada está entre las cercanas, como en el detalle.
   - El orden es el de marcado, como en BiciMAD.
6. **Datos de las favoritas.** Salen de la lista completa de paradas (`useAllStops`, `GET /v1/bus/stops`). El buscador ya la pide siempre que Bus está elegido (`useBusSource`, comprobado en el código el 2026-12-02), así que las favoritas no añaden peticiones: leen la misma consulta. Estados, en concreto:
   - Sin datos de la lista completa (cargando, o error o sin conexión sin haberla cargado antes): la sección no aparece. La lista completa no se guarda en `localStorage`, así que tras recargar sin conexión no hay favoritas de bus; si ya estaba cargada en la sesión, React Query la conserva en memoria y la sección sigue. «Paradas cercanas» sigue con sus propios estados.
   - Con datos y un refresco que falla: las filas se quedan. Las paradas casi no cambian y las filas de bus no tienen disponibilidad que pueda quedar antigua, así que no se marcan como sin confirmar (las de BiciMAD sí, por sus bicis).
7. **Foco al cerrar.** Una parada puede estar a la vez en «Favoritas» y en «Paradas cercanas». Al cerrar la parada, el foco vuelve a la fila de la sección desde la que se abrió, no a la primera que coincida. `useStopListFocusReturn` recuerda hoy solo el número: pasa a recordar sección y número, como `rowOriginOf` en BiciMAD. Las filas ganan la sección en el DOM (por ejemplo, `data-stop-list="favorites"`). Sin fila de origen, el foco va al primer encabezado de la lista, que con favoritas es «Favoritas», como hace `findFirstSectionHeading` en BiciMAD. Vale para escritorio y móvil.
8. **Sin cambios en el API.** Todo es del navegador.

## Tech Stack

El de [web-bus](SPEC-web-bus.md#tech-stack), sin dependencias nuevas. Piezas de `shared/ui`: `IconButton`, `Disclosure`, `ListItem` y `Tag`. De `shared/lib`: `useLocalStorage`.

## Commands

```bash
pnpm --filter web dev:mock
pnpm --filter web test
pnpm --filter web test:coverage
pnpm --filter web depcruise
pnpm --filter web build
pnpm check:task
```

Manual en `dev:mock`, a 1440 px y a 390 px: abrir `/?service=bus&stop=72`, marcar la estrella, cerrar y ver «Favoritas» arriba de la lista; abrir la favorita desde su fila y cerrar con el foco en esa fila; recargar y ver que sigue; plegar la sección y recargar; desmarcar y ver que la sección desaparece; comprobar que las favoritas de BiciMAD no cambian.

## Project Structure

```
web/src/
  shared/config/constants.ts            + claves de favoritas de bus
  features/toggle-favorite/
    model/useFavorites.ts               recibe el servicio o la clave
    lib/pickFavorites.ts                movido desde widgets/station-list/lib
    ui/FavoriteButton.tsx               recibe el servicio o la clave
  widgets/
    station-list/                       pasa `bicimad` (sin cambio de comportamiento)
    station-card/                       pasa `bicimad` (sin cambio de comportamiento)
    bus-stop-detail/
      ui/SelectedStopCard.tsx           + estrella en la cabecera de la ficha
      ui/StopSheet.tsx                  + estrella en la cabecera del sheet
    bus-stop-list/
      model/useFavoriteStops.ts         favoritas desde la lista completa, con pickFavorites (nuevo)
      ui/FavoriteStops.tsx              sección plegable «Favoritas» (nuevo)
      ui/BusStopList.tsx                + sección encima de «Paradas cercanas»
      ui/BusStopRows.tsx                + sección de la fila en el DOM
  pages/map/model/useStopListFocusReturn.ts   recuerda sección y número
```

Los nombres son orientativos; los fija el plan.

## Code Style

El de [web-bus](SPEC-web-bus.md#code-style). Las favoritas salen de la lista completa con el `pickFavorites` de hoy, sin lógica nueva:

```ts
// widgets/bus-stop-list/model/useFavoriteStops.ts
import { type BusStop, useAllStops } from '@/entities/bus-stop';
import { pickFavorites, useFavorites } from '@/features/toggle-favorite';

const NO_STOPS: readonly BusStop[] = [];

// From the full list, not the nearby one: favorites show wherever they are. The full list has
// no distances; the plan adds them from the nearby stops (assumption 5).
export function useFavoriteStops(): readonly BusStop[] {
  const { favorites } = useFavorites('bus');
  const { data } = useAllStops();
  return data ? pickFavorites(data.stops, favorites) : NO_STOPS;
}
```

## Testing Strategy

- Vitest, Testing Library y MSW, como web-bus. Consultas por rol y nombre accesible.
- `useFavorites` con la clave de bus: marcar, desmarcar, persistir, valor corrupto, `setItem` que lanza. Las favoritas de BiciMAD y las de bus no se mezclan con el mismo número.
- `FavoriteButton`: `aria-pressed` y tooltip en los dos estados, con cada servicio.
- Ficha de escritorio y sheet de móvil: la estrella con la parada cargada; sin estrella mientras carga, con error y con «Parada no encontrada».
- `pickFavorites`: sus tests de hoy se mueven con él, sin cambios.
- Sección «Favoritas»: no aparece sin favoritas; aparece arriba con las filas; abrir desde una fila escribe `?stop`; se pliega y el plegado persiste; sin datos de la lista completa (cargando, error, sin conexión) no aparece; con datos y un refresco fallido, las filas se quedan.
- Foco: abrir desde «Favoritas» y cerrar devuelve el foco a esa fila, no a la de «Paradas cercanas»; sin fila de origen, va a «Favoritas»; en escritorio y en móvil.
- BiciMAD: sus tests de favoritas pasan sin cambios de comportamiento.
- `vitest-axe` sobre la lista con favoritas y sobre la ficha y el sheet con la estrella. Cobertura ≥ 80 % por capa; `depcruise` sin violaciones.

## Boundaries

- **Siempre:** textos en español; la estrella con nombre accesible y `aria-pressed`, no solo el icono; BiciMAD igual que antes, incluidas sus claves de `localStorage`.
- **Preguntar antes:** añadir dependencias; cambiar las claves de BiciMAD; cambiar piezas de `shared/ui`.
- **Nunca:** guardar en `localStorage` algo que no sean favoritas o su plegado; mezclar favoritas de paradas y de estaciones en la misma clave; llegadas en las filas de la lista; importar un widget desde otro.

## Success Criteria

1. SC1: la estrella de la ficha (escritorio) y del sheet (móvil) marca y desmarca una parada, y dice su estado a un lector de pantalla.
2. SC2: con favoritas, «Favoritas» sale arriba de «Paradas cercanas» con esas paradas, aunque estén fuera de los 500 m.
3. SC3: tocar una favorita abre su parada; al cerrarla, el foco vuelve a esa fila.
4. SC4: las favoritas y el plegado de la sección siguen al recargar; un valor corrupto no rompe la app.
5. SC5: una parada «72» favorita no marca la estación «72» de BiciMAD, ni al revés.
6. SC6: las favoritas de BiciMAD siguen como antes.
7. SC7: `pnpm check:task` pasa.

## Open Questions

Ninguna.

## Changelog

- 2026-12-02: borrador a partir de la estrella de los tableros de parada abierta de bus, de los favoritos de BiciMAD y del código actual.
- 2026-12-02: revisión con el skill de spec. Se concretan los estados de la sección (sin datos no aparece; sin conexión no hay favoritas de bus), el foco sin fila de origen (primer encabezado, «Favoritas») y se reutiliza `pickFavorites`, que se mueve a `features/toggle-favorite`, en lugar de escribir uno nuevo. Pasa a in review.
- 2026-12-02: decisión 1 del usuario: claves `mad-transit:bus-favorites` y `mad-transit:bus-favorites-open`. Cierra la pregunta abierta.
- 2026-12-02: aprobada por el usuario. Plan: PLAN-web-bus-favorites.md.
- 2026-12-02: tras la revisión del PR #148: el supuesto 6 aclara que, sin conexión, la sección sigue si la lista completa ya se cargó en la sesión. El plegado pasa a `useFavoritesOpen(service)` en `features/toggle-favorite`, con las claves de las dos listas en un solo sitio.
- 2026-12-02: implemented tras el merge del PR #148.
