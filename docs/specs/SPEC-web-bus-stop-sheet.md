# Spec: web-bus-stop-sheet

- Created: 2026-11-28
- Status: **implemented** (2026-11-28)
- Plan: [PLAN-web-bus-stop-sheet.md](../plans/PLAN-web-bus-stop-sheet.md)

Módulo `web-bus-stop-sheet` del [Capability Map](CAPABILITY-MAP.md). En móvil (< 768 px), la parada abierta se muestra en el bottom sheet como la estación de BiciMAD: sin popup en el mapa, con la cabecera fija y el cuerpo con scroll. Aplica el tablero «Bus · móvil — parada abierta (patrón BiciMAD)» del lienzo «Mad Transit · rediseño», que es privado. Es la parte móvil que [web-bus-stop-card](SPEC-web-bus-stop-card.md) dejó fuera. No cambia el API, el cliente, el escritorio ni BiciMAD.

## Objective

Que en móvil Bus funcione igual que BiciMAD: al abrir una parada, el detalle se lee en el bottom sheet, una sola vez y sin nada que tape el mapa.

Hoy, al abrir una parada en móvil pasan dos cosas a la vez: el sheet cambia la lista por el detalle y sobre el icono del mapa sale un popup de resumen. El popup repite datos del sheet y tapa el mapa justo encima de él. Además, el detalle de bus se comporta distinto del de BiciMAD: todo el sheet hace scroll (también el título y «Volver a la lista»), `Escape` no lo cierra, la franja del sheet oculto no dice qué parada hay y el foco no vuelve a la fila al cerrar.

- Como usuario, al tocar una parada en la lista, el mapa o el buscador, el detalle sale en el sheet y en el mapa solo veo el icono marcado.
- Como usuario, al hacer scroll en el detalle, el nombre de la parada y «Volver a la lista» siguen a la vista.
- Como usuario, leo las líneas con su destino, horario y frecuencia en una fila cada una, como en el tablero.
- Como usuario, vuelvo a la lista con «Volver a la lista», con `Escape` o con el botón atrás, y el sheet recupera la altura que tenía la lista.
- Como usuario de teclado o lector de pantalla, al abrir la parada el foco va a su nombre y al cerrarla vuelve a la fila de la que salí, como en BiciMAD.

**Fuera de alcance:** favoritos de paradas (decisión 1); el escritorio, ya hecho en web-bus-stop-card; el arrastre del sheet (`web-sheet-drag`); la atribución flotante «EMT de Madrid» sobre el mapa, que el tablero dibuja también en la lista y es otro cambio; cambios en el API, en el cliente o en BiciMAD.

## Decisiones

1. **Sin estrella de favorita** (2026-11-28, del usuario, en web-bus-stop-card). El tablero dibuja una estrella en la cabecera del detalle, pero los favoritos de paradas van en un módulo aparte, con la estrella, la sección de favoritas y su clave de `localStorage`.
2. **Se borra el `popup` de `BaseMap`** (2026-11-28, del usuario). Tras quitar el popup de bus, nadie usa el `popup` genérico de `BaseMap` en `shared/ui`. Se borra en este módulo: la prop `popup`, el tipo `MapPopup` (y su exportación en `shared/ui`), `PopupCard`, `useMapPopup` y sus tests. Si un día hace falta, se recupera del historial.
3. **El detalle a la altura de BiciMAD** (2026-11-28, del usuario). El tablero dibuja el detalle a 288 px; se queda a 430 px (`half`), como la estación de BiciMAD en móvil.

## Assumptions

Salen de comparar el tablero con «Bus · móvil — interactivo» (el diseño de web-bus) y con el código actual. Se confirman al aprobar el spec.

1. **Solo móvil.** Cambian `BusMobilePage` y el detalle de móvil (`BusStopDetail`). `BusDesktopPage` y `BusStopCard` quedan igual.
2. **Sin popup en móvil.** El tablero solo cambia esto frente al diseño anterior (`hasPopup: false`) y añade la estrella (decisión 1). `BusMobilePage` pasa `showPopup={false}` a `BusStopsMap`. El icono seleccionado sigue más grande y con borde, y `focusPadding` sigue dejándolo por encima del sheet.
3. **Se retira el popup de bus.** Sin popup en ninguna de las dos pantallas, `StopPopup` y la opción `showPopup` de `BusStopsMap` quedan sin uso y se borran, con sus tests. El `popup` genérico de `BaseMap` también se borra (decisión 2).
4. **Cabecera fija y cuerpo con scroll, como BiciMAD.** El detalle se parte en dos piezas, como `StationSheetHeader` y `StationSheetBody`: la cabecera va en el slot `header` del `BottomSheet` y el resto en su cuerpo, que es lo único que se desplaza. Viven en el widget `bus-stop-detail` (por ejemplo, `StopSheetHeader` y `StopSheetBody`) y sustituyen a `BusStopDetail`.
5. **Cabecera.** Un `Card` plano (`elevation="flat"`) con `Card.Header`, igual que `StationSheetHeader`:
   - Acción delante: `IconButton` «Volver a la lista» con icono `chevron-left`, que quita `?stop`.
   - Meta: «Parada 48 · a 45 m». Sin distancia si la parada está fuera de los 500 m o no hay centro, como hoy.
   - Título: el nombre de la parada; mientras carga o si falla, «Parada 48».
   - La dirección va al principio del cuerpo, como en la ficha de escritorio.
6. **Cuerpo, en este orden.** El mismo que la ficha de escritorio, con el estilo de móvil:
   - La dirección.
   - `StaleNotice` (`layout="mobile"`) si los datos de la parada son antiguos, como hoy.
   - «Próximas llegadas» (`h3`), con «Actualizado hace X» también mientras son frescas (`showUpdated`), como la ficha. Hoy el móvil dice «Llegadas» (`h4`) y solo muestra la hora cuando son antiguas. Las filas, «Ver en el mapa» y los estados de error de web-bus (sin llegadas, con o sin «Reintentar», cupo agotado, «No hay autobuses previstos») no cambian.
   - «Líneas de esta parada · horario de hoy» (`h3`) y la lista de líneas (supuesto 7).
7. **Lista de líneas como en el tablero.** Una fila por línea con `ListItem` de `shared/ui`, sin seleccionar (`density="sm"`):
   - Delante, el `Tag` de la línea; las nocturnas con anillo y variante `inverse`, como en la tabla de escritorio. Hoy el móvil pinta todas igual.
   - Título: «Hacia SAN AMARO».
   - Debajo: «07:00–23:30 · cada 8–15 min».
   - Detrás, solo en las nocturnas: «Nocturno» en texto (`trailingCaption` en tono `muted`). La etiqueta sigue en texto, no solo en color.
   - Nombre accesible de la lista: «Líneas de la parada», como hoy.
   La decisión 9 de web-bus (lista en móvil, tabla en escritorio) se mantiene; cambia solo el aspecto de la fila. La nota «cada X» reutiliza `scheduleNote` si encaja; si no, el plan decide.
8. **Parada no encontrada.** Con `isNotFound` (`404` de nuestro API, comprobado en el supuesto 10 de web-bus-stop-card), el sheet muestra el `EmptyState` del tablero: icono `pin`, «Parada no encontrada», «No hay ninguna parada de la EMT con el número 99999. Revisa el número que aparece en el poste.» y «Volver a la lista», que quita `?stop`. Es el mismo texto que la ficha de escritorio; hoy el móvil dice «Puede que el enlace sea antiguo o que la parada ya no exista.». La cabecera muestra «Parada 99999» con «Volver a la lista».
9. **Error al cargar la parada.** Dentro del cuerpo, `StopLoadError` («No se pudo cargar la parada» con «Reintentar»), como hoy.
10. **El sheet nombra lo que tiene.** Como `MobileSheet` en BiciMAD:
    - Nombre del sheet: «Detalle de la parada» con una parada abierta; «Paradas» con la lista, como hoy.
    - Asa: «Ocultar detalle» u «Ocultar lista», con `useSheetSnap(...).hideLabel`. Hoy dice siempre «Ocultar lista».
    - Franja del sheet oculto: «Mostrar detalle · Puerta del Sol» (con «Parada 48» mientras carga y «Parada no encontrada» con un `404`); con la lista, «Mostrar paradas cercanas», como hoy.
11. **Altura.** El sheet usa las dos alturas de hoy (`hidden` y `half`, 430 px), también con el detalle (decisión 3). `useSheetSnap` ya abre el detalle a `half` y recupera al cerrar la altura que tenía la lista.
12. **Cierre y foco, como BiciMAD.**
    - Se cierra con «Volver a la lista», con `Escape` dentro del sheet (`Card onEscape` en la cabecera y `useCloseOnEscape` en el cuerpo) y con el botón atrás (`?stop` ya va con `push`).
    - Al abrir la parada, el foco va a su nombre (`titleRef`), porque la fila de la que salió desaparece con la lista.
    - Al cerrarla, el foco vuelve a la fila de la que se abrió o, si se abrió desde el mapa, el buscador o un enlace, al primer encabezado de la lista. Si el sheet está oculto, va al asa. Es lo que hace `useListFocusReturn` con `detailHeading` y `listFallback` en BiciMAD. `useStopListFocusReturn` (de web-bus-stop-card) hoy solo cubre el escritorio: se amplía con esos dos destinos o se escribe un equivalente; lo decide el plan.
13. **Mismas consultas.** La cabecera y el cuerpo usan `useStopDetail` y `useFreshArrivals`, con las mismas claves y el mismo sondeo de 30 s. Quitar el popup quita lecturas de caché, no peticiones.

## Tech Stack

El de [web-bus](SPEC-web-bus.md#tech-stack), sin dependencias nuevas. Piezas de `shared/ui`: `BottomSheet`, `Card`, `IconButton`, `ListItem`, `Tag`, `EmptyState`, `StaleNotice` y `StatusText`. De `shared/lib`: `useCloseOnEscape`.

## Commands

```bash
pnpm --filter web dev:mock
pnpm --filter web test
pnpm --filter web test:coverage
pnpm --filter web depcruise
pnpm --filter web build
pnpm check:task
```

Manual en `dev:mock` a 390 px: abrir `/?service=bus&stop=72`, comprobar que no hay popup y que el icono está marcado; hacer scroll en el detalle con la cabecera fija; «Ver en el mapa» con la parada y el autobús encima del sheet; ocultar el sheet y leer la franja; cerrar con «Volver a la lista», con `Escape` y con atrás, y ver dónde queda el foco; abrir `/?service=bus&stop=99999`. A 1440 px, comprobar que el escritorio no ha cambiado.

## Project Structure

```
web/src/
  pages/map/
    ui/BusMobilePage.tsx            sin popup; sheet con cabecera y cuerpo; foco al abrir y cerrar
    ui/BusPanel.tsx                 solo la lista (el detalle de móvil pasa al sheet)
    ui/SheetStripLabel.tsx          + franja de la parada (o un archivo propio de bus)
    model/useStopListFocusReturn.ts (o su equivalente) + destinos del sheet
  widgets/
    bus-stop-detail/
      index.ts                      exporta StopSheetHeader y StopSheetBody en lugar de BusStopDetail
      ui/StopSheet.tsx              cabecera y cuerpo del sheet (nuevo; sustituye a BusStopDetail.tsx)
      ui/SheetLines.tsx             lista de líneas con ListItem (nuevo)
    bus-stops-map/
      ui/BusStopsMap.tsx            sin popup ni showPopup
      ui/StopPopup.tsx              se borra
  shared/ui/
    base-map/BaseMap.tsx            sin popup, MapPopup ni PopupCard
    base-map/useMapPopup.ts         se borra
    base-map/index.ts, index.ts     sin la exportación de MapPopup
```

Los nombres son orientativos; los fija el plan. La cabecera y el cuerpo comparten con la ficha de escritorio `Arrivals`, `StopLoadError`, `toLineRows` y `scheduleNote` dentro del mismo widget. Si el aviso de parada no encontrada se comparte, sale a su propio archivo del widget.

## Code Style

El de [web-bus](SPEC-web-bus.md#code-style). La fila de línea es un mapeo puro de `LineRow` a las props de `ListItem`:

```tsx
// widgets/bus-stop-detail/ui/SheetLines.tsx
function LineItem({ row }: { row: LineRow }) {
  return (
    <ListItem
      density="sm"
      leading={<Tag label={row.label} variant={row.isNight ? 'inverse' : 'default'} ring={row.isNight} />}
      title={`Hacia ${row.towards}`}
      subtitle={`${row.schedule} · cada ${row.frequency}`}
      trailingCaption={row.isNight ? { text: 'Nocturno', tone: 'muted' } : undefined}
    />
  );
}
```

## Testing Strategy

- Vitest, Testing Library y MSW, como web-bus. Consultas por rol y nombre accesible.
- Página de móvil: con `?stop`, el sheet se llama «Detalle de la parada», muestra la parada y no hay popup en el mapa; sin `?stop`, la lista como hoy.
- Cabecera: meta con y sin distancia; título mientras carga; «Volver a la lista» quita `?stop`.
- Cuerpo: dirección; «Próximas llegadas» con «Actualizado hace X» frescas; cada estado de la tabla de errores de web-bus; `StaleNotice` con datos antiguos.
- Líneas: una fila por línea con «Hacia …», «horario · cada …» y «Nocturno» solo en las nocturnas, con su `Tag` `inverse`.
- Parada no encontrada con el `404` problem+json: el aviso con el texto del tablero y «Volver a la lista»; no se piden llegadas. Un `502` o `503` muestra «No se pudo cargar la parada».
- Sheet: el asa dice «Ocultar detalle» con una parada; la franja dice «Mostrar detalle · <nombre>».
- Cierre y foco: «Volver a la lista», `Escape` y atrás quitan `?stop` y devuelven la altura de la lista; al abrir, el foco va al nombre; al cerrar, a la fila, al primer encabezado o al asa con el sheet oculto.
- Mapa: `focusPadding` sigue la altura del sheet. Los tests del popup de `BaseMap`, `BusStopsMap` y `BusDesktopPage` se borran con él; el resto de tests de `BaseMap` pasa sin cambios.
- Escritorio: los tests de `BusDesktopPage` y `BusStopCard` pasan sin cambios.
- `vitest-axe` sobre el sheet con una parada abierta. Cobertura ≥ 80 % por capa; `depcruise` sin violaciones.

## Boundaries

- **Siempre:** textos en español; color nunca solo; el escritorio y BiciMAD igual que antes.
- **Preguntar antes:** añadir dependencias; cambiar `BottomSheet`, `Card`, `ListItem` u otra pieza de `shared/ui` más allá de borrar el popup de `BaseMap`; cambiar el comportamiento de BiciMAD, incluido `useListFocusReturn`.
- **Nunca:** `maplibre-gl` fuera de `base-map`; importar un widget desde otro; favoritos de paradas en este módulo.

## Success Criteria

1. SC1: en móvil, con una parada abierta, no hay popup en el mapa y el icono de la parada sigue marcado.
2. SC2: el nombre de la parada y «Volver a la lista» quedan fijos al hacer scroll en el detalle.
3. SC3: el detalle muestra número, distancia, nombre, dirección, «Próximas llegadas» con su hora, que se renuevan cada 30 s, y una fila por línea con destino, horario, frecuencia y «Nocturno» en las nocturnas.
4. SC4: «Volver a la lista», `Escape` y atrás cierran el detalle, el sheet recupera la altura de la lista y el foco vuelve a la fila, al primer encabezado o al asa.
5. SC5: oculto, el sheet dice «Mostrar detalle · <nombre>».
6. SC6: `?service=bus&stop=99999` muestra «Parada no encontrada» con el texto del tablero.
7. SC7: `StopPopup`, `showPopup` y el `popup` de `BaseMap` ya no existen, y el escritorio no cambia.
8. SC8: `pnpm check:task` pasa.

## Open Questions

Ninguna.

## Changelog

- 2026-11-28: borrador a partir del tablero «Bus · móvil — parada abierta (patrón BiciMAD)», comparado con «Bus · móvil — interactivo», con el detalle de estación de BiciMAD en móvil y con el código actual. Decisión 1 heredada de web-bus-stop-card: sin estrella de favorita.
- 2026-11-28: decisiones 2 (se borra el `popup` de `BaseMap`) y 3 (el detalle a 430 px, como BiciMAD), del usuario. Cierran las dos preguntas abiertas.
- 2026-11-28: aprobada por el usuario. Plan: PLAN-web-bus-stop-sheet.md.
- 2026-11-28: implemented tras el merge del PR #144.
