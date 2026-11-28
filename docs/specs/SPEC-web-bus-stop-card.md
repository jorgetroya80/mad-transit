# Spec: web-bus-stop-card

- Created: 2026-11-28
- Status: **implemented** (2026-11-28)
- Plan: [PLAN-web-bus-stop-card.md](../plans/PLAN-web-bus-stop-card.md)

Módulo `web-bus-stop-card` del [Capability Map](CAPABILITY-MAP.md). En escritorio (≥ 768 px), la parada abierta deja de sustituir a la lista del panel y pasa a una ficha flotante sobre el mapa, como la estación de BiciMAD. Aplica el tablero «Bus · escritorio — parada abierta (patrón BiciMAD)» del lienzo «Mad Transit · rediseño», que es privado. Parte de lo que dejó [web-bus](SPEC-web-bus.md) y no cambia el API ni el cliente.

## Objective

Que en escritorio Bus funcione igual que BiciMAD: abrir una parada no esconde la lista, y el detalle se lee en una sola ficha junto al mapa.

Hoy, al abrir una parada en escritorio pasan dos cosas a la vez: el panel cambia la lista por el detalle (con «Volver a la lista») y sobre el icono del mapa sale un popup de resumen. El usuario pierde la lista y ve los mismos datos dos veces.

- Como usuario, al tocar una parada en la lista o en el mapa, la lista sigue a la izquierda con esa fila marcada, y el detalle sale en una ficha arriba a la derecha del mapa.
- Como usuario, paso de una parada a otra desde la lista sin volver atrás.
- Como usuario, cierro la ficha con su botón, con `Escape` o con el botón atrás del navegador, y vuelvo a la lista donde estaba.
- Como usuario de teclado o lector de pantalla, al cerrar la ficha el foco vuelve a la fila de la parada, como en BiciMAD.

**Fuera de alcance:** favoritos de paradas (decisión 1); el móvil, que tiene su propio tablero («Bus · móvil — parada abierta») y irá en otro spec; el mapa sin conexión; cambios en el API, en el cliente o en BiciMAD.

## Decisiones (2026-11-28, del usuario)

1. **Sin estrella de favorita.** El tablero dibuja una estrella en la ficha, pero los favoritos de paradas siguen fuera, como en la decisión 4 de web-bus. Irán en un módulo aparte, con la estrella, la sección de favoritas y su clave de `localStorage`. La ficha de este módulo no lleva estrella.

## Assumptions

Salen del tablero y del código actual. Se confirman al aprobar el spec.

1. **Solo escritorio.** Cambian `BusDesktopPage`, `BusStopsMap` y el detalle. `BusMobilePage` queda igual: en móvil el detalle sigue en el bottom sheet y el popup se mantiene hasta su spec.
2. **El panel siempre muestra la lista.** En escritorio, `BusPanel` deja de cambiar la lista por el detalle. La fila de `?stop` se marca como seleccionada, como ya hace `BusStopRows` con `selectedNumber`. Tocar otra fila cambia `?stop` y la ficha; tocar la misma no hace nada.
3. **Ficha flotante.** Un `Card` con `elevation="float"`, en `absolute top-4 right-4`, de 380 px de ancho (`max-w-[calc(100%-2rem)]`), con un alto máximo de `calc(100% - 196px)` y scroll propio para que no tape los controles del mapa ni la atribución. Como `SelectedStationCard`, se monta con `key={number}` y abrirla no mueve el foco. Vive en el widget `bus-stop-detail` como `BusStopCard`, junto a `BusStopDetail`, que queda para móvil. No hay widget nuevo: la ficha reutiliza las piezas internas del detalle (`Arrivals`, `LoadError`, `NotFound`, `toLineRows`, `useStopDetail`) sin moverlas a `entities`.
4. **Cabecera de la ficha.** `Card.Header` con:
   - Meta: «Parada 48 · a 45 m». Sin distancia si la parada está fuera de los 500 m o no hay centro, como hoy.
   - Título: el nombre de la parada; mientras carga, «Parada 48».
   - Subtítulo: la dirección.
   - Esquina: `IconButton` «Cerrar la ficha de la parada» con icono `close`, que quita `?stop`.
   - Sin «Volver a la lista»: la lista no se ha ido. La cabecera del detalle en móvil (`StopHeader`, con «Volver a la lista») no cambia; la ficha usa `Card.Header` con los mismos datos.
5. **Cuerpo de la ficha, en este orden.**
   - `StaleNotice` si los datos de la parada son antiguos, como hoy.
   - «Próximas llegadas», con «Actualizado hace X» a la derecha (`StatusText` en tono `success`) mientras las llegadas son frescas. Debajo, las filas de `Arrivals` con su botón «Ver en el mapa» (icono `pin`), y los estados de la tabla de errores de web-bus: «Llegadas no disponibles» con o sin «Reintentar», el aviso del cupo y «No hay autobuses previstos». Los textos no cambian.
   - «Líneas de esta parada · horario de hoy», con la `Table` de `shared/ui`.
6. **Tabla de líneas de 3 columnas.** «Línea» (60 px, `Tag`; con anillo y variante `inverse` si es nocturna), «Hacia» (el resto, en negrita) y «Horario» (116 px). Bajo el horario va una nota: «cada 8–15 min», y «cada 20–35 min · Nocturno» en las nocturnas. La etiqueta «Nocturno» sigue en texto, no solo en color. Esto cambia la decisión 9 de web-bus en escritorio: la columna «Cada» pasa a ser la nota del horario porque la ficha mide 380 px y no la anchura del panel. El nombre accesible de la tabla es «Líneas de la parada y horario de hoy».
7. **Sin popup en escritorio.** La ficha muestra todo lo del popup y más, así que `BusStopsMap` recibe una opción para no pintarlo (por ejemplo, `showPopup={false}`). El icono seleccionado sigue más grande y con borde.
8. **El mapa deja sitio a la ficha.** `BusStopsMap` recibe `focusPadding` con 396 px a la derecha (380 + 16), como `CARD_COVERED_MAP` en BiciMAD. Así la parada centrada y el encuadre de «Ver en el mapa» (`fitPoints`) quedan a la vista.
9. **Cierre y foco.** La ficha se cierra con su botón, con `Escape` (`Card onEscape`) y con el botón atrás (`?stop` ya va con `push`). Al cerrarse, el foco vuelve a la fila de la que se abrió o, si se abrió desde el mapa, el buscador o un enlace, al primer encabezado de la lista. Es lo que hace `useListFocusReturn` en BiciMAD: hoy reconoce solo las filas de estaciones (`rowOriginOf`), así que se generaliza para las de paradas sin cambiar BiciMAD, o se escribe un equivalente en la página de bus. Lo decide el plan.
10. **Parada no encontrada.** Se decide con lo que responde nuestro API, no la EMT. Comprobado en el código (2026-11-28):
    - `GET /v1/bus/stops/{number}` responde `404` con `application/problem+json` cuando el número no está en la lista de paradas en caché (`GetStop` lanza `BusStopNotFound`). No llama a la EMT, así que un número inventado no gasta cupo. `GET /v1/bus/stops/{number}/arrivals` responde igual.
    - Un número que no son solo dígitos sería un `400`, pero no llega al API: `parseStop` en `mapSearch` lo quita de la URL.
    - Si la lista de paradas no se puede cargar, el API responde `502` o `503` (error de la EMT), no `404`. Eso es «No se pudo cargar la parada» (supuesto 11), nunca «Parada no encontrada».
    - La web ya lo distingue: `useStopDetail` da `isNotFound` solo con un `BusRequestError` de estado `404`, y un 4xx no se reintenta. Las llegadas solo se piden cuando la parada ha cargado, así que con un `404` no se piden.

    Con `isNotFound`, la ficha muestra dentro, como en BiciMAD: «No hay ninguna parada de la EMT con el número 99999. Revisa el número que aparece en el poste.» con «Volver a la lista», que quita `?stop`. La lista sigue visible. Ver la pregunta abierta 1.
11. **Error al cargar la parada.** Dentro de la ficha, el `Banner` «No se pudo cargar la parada» con «Reintentar», como hoy en el panel.
12. **Cabecera de la app sin cambios.** El tablero importa `AppHeader` con `logo="bike"`; se mantiene el logo de bus de `BusAppHeader` (decisión 11 de web-bus).
13. **Mismas consultas.** La ficha usa `useStopDetail` y `useFreshArrivals`, con las mismas claves y el mismo sondeo de 30 s. Quitar el popup quita lecturas de caché, no peticiones.

## Tech Stack

El de [web-bus](SPEC-web-bus.md#tech-stack), sin dependencias nuevas. Piezas de `shared/ui`: `Card`, `IconButton`, `Table`, `StatusText`, `StaleNotice`, `Banner`, `ListItem` y `Tag`.

## Commands

```bash
pnpm --filter web dev:mock
pnpm --filter web test
pnpm --filter web test:coverage
pnpm --filter web depcruise
pnpm --filter web build
pnpm check:task
```

Manual en `dev:mock` a 1440 px: abrir `/?service=bus&stop=72`, comprobar la lista con la fila marcada y la ficha arriba a la derecha, sin popup; cambiar de parada desde la lista; «Ver en el mapa» con la parada y el autobús fuera de la ficha; cerrar con el botón, con `Escape` y con atrás, y ver dónde queda el foco. A 390 px, comprobar que el móvil no ha cambiado.

## Project Structure

```
web/src/
  pages/map/
    ui/BusDesktopPage.tsx         lista siempre en el panel + BusStopCard sobre el mapa; focusPadding
    ui/BusPanel.tsx               el detalle solo en móvil
    model/useListFocusReturn.ts   (o su equivalente de bus) foco de vuelta a la fila de la parada
  widgets/
    bus-stop-detail/
      index.ts                    + exporta BusStopCard
      ui/BusStopCard.tsx          lee ?stop y monta SelectedStopCard con key (nuevo)
      ui/SelectedStopCard.tsx     Card + Card.Header + cuerpo, con las piezas del detalle (nuevo)
      ui/BusStopDetail.tsx        sin cambios de comportamiento: el detalle de móvil
      lib/scheduleNote.ts         nota «cada X · Nocturno» (nuevo)
    bus-stops-map/ui/BusStopsMap.tsx   + opción para no pintar el popup
```

La ficha y el detalle de móvil están en el mismo widget, así que comparten `Arrivals`, `LoadError`, `NotFound` y `toLineRows` sin exportarlos ni moverlos a `entities`, y sin romper la regla de `depcruise` de que un widget no importa otro. Si para compartirlas hay que sacar `LoadError` o `NotFound` de `BusStopDetail.tsx` a su propio archivo, es un cambio interno del widget.

## Code Style

El de [web-bus](SPEC-web-bus.md#code-style). La nota del horario es lógica pura, en `toLineRows` o junto a ella:

```ts
// widgets/bus-stop-detail/lib/scheduleNote.ts
import type { LineRow } from './toLineRows';

export function scheduleNote({ frequency, isNight }: LineRow): string {
  return isNight ? `cada ${frequency} · Nocturno` : `cada ${frequency}`;
}
```

## Testing Strategy

- Vitest, Testing Library y MSW, como web-bus. Consultas por rol y nombre accesible.
- Página de escritorio: con `?stop`, la lista sigue visible con la fila marcada y la ficha muestra la parada; tocar otra fila cambia la ficha; no hay popup en el mapa.
- Ficha: cabecera con y sin distancia; llegadas y cada fila de la tabla de errores de web-bus; tabla de 3 columnas con la nota «cada …» y «Nocturno»; error con «Reintentar».
- Parada no encontrada, con MSW sirviendo el `404` problem+json del API: la ficha muestra el aviso con «Volver a la lista», no se piden llegadas y no se reintenta. Un `502` o `503` en la misma petición muestra «No se pudo cargar la parada», no el aviso de no encontrada.
- Cierre: el botón, `Escape` y atrás quitan `?stop`; el foco vuelve a la fila o al primer encabezado.
- Mapa: `focusPadding` llega a `BaseMap`; sin popup con la opción; con el popup de siempre en móvil.
- Móvil: los tests actuales de `BusMobilePage` pasan sin cambios.
- `vitest-axe` sobre la ficha. Cobertura ≥ 80 % por capa; `depcruise` sin violaciones.

## Boundaries

- **Siempre:** textos en español; color nunca solo; el móvil y BiciMAD igual que antes.
- **Preguntar antes:** añadir dependencias; cambiar el comportamiento de BiciMAD, incluido `useListFocusReturn`.
- **Nunca:** `maplibre-gl` fuera de `base-map`; importar un widget desde otro; favoritos de paradas en este módulo.

## Success Criteria

1. SC1: en escritorio, con una parada abierta, la lista sigue visible con su fila marcada y el detalle está en una ficha arriba a la derecha del mapa.
2. SC2: no hay popup sobre el icono en escritorio; en móvil, sí, como hoy.
3. SC3: la ficha muestra número, distancia, nombre, dirección, llegadas que se renuevan cada 30 s y la tabla de líneas de 3 columnas con la frecuencia y «Nocturno» bajo el horario.
4. SC4: el botón de cerrar, `Escape` y atrás cierran la ficha, y el foco vuelve a la fila o al primer encabezado de la lista.
5. SC5: «Ver en el mapa» encuadra la parada y el autobús fuera de la ficha.
6. SC6: `?service=bus&stop=99999` muestra «Parada no encontrada» en la ficha con la lista visible.
7. SC7: `pnpm check:task` pasa.

## Open Questions

1. **Parada no encontrada.** El tablero «Bus escritorio · parada no encontrada» es del diseño anterior: cambia la lista por el aviso. Este spec la pone en la ficha, como BiciMAD, para que la lista no desaparezca. ¿Se mantiene así o se sigue ese tablero?

## Changelog

- 2026-11-28: borrador a partir del tablero «Bus · escritorio — parada abierta (patrón BiciMAD)» y del código actual. Decisión 1 del usuario: sin estrella de favorita.
- 2026-11-28: la ficha va en el widget `bus-stop-detail` como `BusStopCard`, no en un widget `bus-stop-card` nuevo, para reutilizar sus piezas sin moverlas a `entities` (decisión del usuario). Ningún componente nuevo en `shared/ui`.
- 2026-11-28: supuesto 10 comprobado contra nuestro API, no contra la EMT: `404` problem+json desde la lista en caché, sin llamar a la EMT; `502`/`503` si la lista no carga. Tests del `404` frente al `5xx`.
- 2026-11-28: aprobada por el usuario. Plan: PLAN-web-bus-stop-card.md.
- 2026-11-28: supuesto 3 corregido tras la prueba manual (decisión del usuario): solo se desplaza el cuerpo de la ficha; la cabecera con el título y «Cerrar» queda fija. El tablero desplaza la ficha entera. `Card` gana `fitHeight` y `Card.Body` gana `scrollable` (T6 del plan).
- 2026-11-28: implemented tras el merge del PR #141.
