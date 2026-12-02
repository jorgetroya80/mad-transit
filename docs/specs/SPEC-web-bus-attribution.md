# Spec: web-bus-attribution

- Created: 2026-12-02
- Status: **implemented** (2026-12-02)
- Plan: [PLAN-web-bus-attribution.md](../plans/PLAN-web-bus-attribution.md)

Módulo `web-bus-attribution` del [Capability Map](CAPABILITY-MAP.md). Añade a Bus la atribución de datos «Powered by EMT de Madrid», que hoy solo sale en BiciMAD. Reutiliza `DataAttribution` de `shared/ui` sin cambios y la pone en los mismos sitios que BiciMAD: al pie de la lista de paradas, en escritorio y en móvil, y al pie de la parada abierta en el sheet de móvil. No cambia el API, el cliente ni BiciMAD.

## Objective

Cumplir las condiciones de uso de MobilityLabs también en Bus, que hoy no muestra la atribución en ninguna pantalla. Las condiciones exigen el texto «Powered by EMT de Madrid» con enlace a la web de la EMT ([web-deploy](SPEC-deploy.md)).

- Como usuario de Bus, veo «Powered by EMT de Madrid», con enlace a `https://www.emtmadrid.es`, al pie de la lista de paradas, en escritorio y en móvil.
- Como usuario de Bus en el móvil, también veo la atribución con una parada abierta en el sheet, porque ahí la lista no está montada.
- Como usuario de lector de pantalla, el enlace se llama «EMT de Madrid» y tiene foco visible.

**Fuera de alcance:**

- El botón ⓘ flotante de los tableros «Bus · móvil» del lienzo «Mad Transit · rediseño», que es privado. Ese botón junta la atribución del mapa y «Datos: EMT de Madrid» y sube con el sheet. Lo mismo para su franja de escritorio. Ver la decisión 1.
- Mover o cambiar la atribución del mapa de MapLibre.
- Cambiar `DataAttribution` o su texto.
- Cambios en BiciMAD, en el API o en el cliente.

## Decisiones

1. **Igual que BiciMAD** (2026-12-02, del usuario). Se reutiliza `DataAttribution` al pie, no el ⓘ flotante del lienzo. Hay tres razones:
   - El componente ya es genérico: no sabe nada de BiciMAD.
   - Las dos pantallas quedan iguales.
   - El texto del lienzo («Datos: EMT de Madrid») no es el que piden las condiciones de MobilityLabs.

## Assumptions

Salen de BiciMAD (`MobilePanel`, `DesktopPanel` y `StationSheetBody`) y del código actual. Se confirman al aprobar el spec.

1. **Sin cambios en `DataAttribution`.** Mantiene el mismo texto, el mismo enlace (con `target="_blank"` y `rel="noopener noreferrer"`) y el mismo estilo (`text-meta text-fg-muted`, `focus-ring`).
2. **Al pie de la lista de paradas.** Va en un `<footer>` con `mt-auto` debajo de `BusStopList`, para que quede abajo cuando la lista es corta, como en `MobilePanel` y `DesktopPanel`.
   - Se monta una sola vez en `BusPanel`, que comparten escritorio y móvil. Así ninguna de las dos páginas la repite.
   - El contenedor ocupa todo el alto disponible (`min-h-full` o `flex-1`), como en BiciMAD.
   - Sale en todos los estados de la lista: cargando, error, sin conexión, sin paradas cerca y con favoritas.
3. **Al pie de la parada abierta solo en móvil.** En móvil, el sheet cambia la lista por la parada y la atribución de la lista se desmonta. Por eso `StopSheetBody` la pone en su propio `<footer>` con `mt-auto`, como `StationSheetBody`.
   - Sale en todos los estados de la parada: cargando, error, no encontrada y con datos.
   - En escritorio, la ficha de la parada no la lleva: la lista, con su pie, sigue visible al lado, como en BiciMAD.
4. **Una sola atribución a la vez.** Con la lista y la parada abierta nunca se ven dos «Powered by EMT de Madrid» en la misma pantalla.
5. **El sheet en `hidden`.** Con el sheet escondido, la atribución no se ve, igual que en BiciMAD. Se ve al subir el sheet.

## Tech Stack

El de [web-bus](SPEC-web-bus.md#tech-stack), sin dependencias nuevas. De `shared/ui` usa solo `DataAttribution`.

## Commands

```bash
pnpm --filter web dev:mock
pnpm --filter web test
pnpm --filter web test:coverage
pnpm --filter web depcruise
pnpm check:task
```

Prueba manual en `dev:mock`:

- A 1440 px, abrir `/?service=bus`: el pie del panel muestra la atribución. Abrir una parada: la lista y su pie siguen al lado.
- A 390 px, el sheet en `half` muestra la atribución al final de la lista.
- A 390 px, abrir `/?service=bus&stop=72`: la atribución sale al final de la parada.
- Comprobar que el enlace abre la web de la EMT en otra pestaña.
- Comprobar que BiciMAD sigue igual.

## Project Structure

```
web/src/
  pages/map/ui/BusPanel.tsx                  + pie con DataAttribution (escritorio y móvil)
  widgets/bus-stop-detail/ui/StopSheet.tsx   + pie con DataAttribution en StopSheetBody
```

Los nombres son orientativos; los fija el plan.

## Code Style

El de [web-bus](SPEC-web-bus.md#code-style). El pie copia el de `MobilePanel`:

```tsx
// pages/map/ui/BusPanel.tsx
export function BusPanel({ location, layout }: BusPanelProps) {
  return (
    <div className="flex min-h-full flex-col gap-4">
      <BusStopList /* … */ />
      <footer className="mt-auto">
        <DataAttribution />
      </footer>
    </div>
  );
}
```

## Testing Strategy

Se usan Vitest, Testing Library y MSW, como en web-bus. Las consultas van por rol y nombre accesible, por ejemplo `getByRole('link', { name: 'EMT de Madrid' })`. Casos:

- **Escritorio** (`BusDesktopPage`): el panel muestra el enlace. Con una parada abierta hay un solo enlace en la pantalla.
- **Móvil, lista** (`BusMobilePage`): el sheet muestra el enlace al pie.
- **Móvil, parada abierta** (`StopSheet`): `StopSheetBody` muestra el enlace con la parada cargada, mientras carga, con error y con «Parada no encontrada». Hay un solo enlace en la pantalla.
- **Accesibilidad:** los tests de `vitest-axe` que ya existen sobre la lista y el sheet siguen pasando con el pie.
- **Sin regresiones:** los tests de BiciMAD y de `DataAttribution` pasan sin cambios.
- **Calidad:** cobertura ≥ 80 % por capa y `depcruise` sin violaciones.

## Boundaries

- **Siempre:**
  - El texto exacto «Powered by EMT de Madrid», con enlace a `https://www.emtmadrid.es`.
  - BiciMAD sigue igual que antes.
- **Preguntar antes:**
  - Cambiar `DataAttribution`.
  - Mover la atribución de MapLibre.
  - Añadir dependencias.
- **Nunca:**
  - Otro componente de atribución para Bus.
  - Dos atribuciones de la EMT en la misma pantalla.
  - Quitar la de BiciMAD.

## Success Criteria

1. SC1: en escritorio, con Bus elegido, el panel muestra «Powered by EMT de Madrid» con enlace a la web de la EMT, con o sin parada abierta.
2. SC2: en móvil, la lista de paradas del sheet acaba con la atribución.
3. SC3: en móvil, la parada abierta en el sheet acaba con la atribución en todos sus estados.
4. SC4: nunca hay dos atribuciones de la EMT en la misma pantalla.
5. SC5: BiciMAD sigue igual.
6. SC6: `pnpm check:task` pasa.

## Open Questions

Ninguna.

## Changelog

- 2026-12-02: borrador. Bus no mostraba la atribución de la EMT en ninguna pantalla. El usuario elige reutilizar `DataAttribution` como en BiciMAD, en lugar del ⓘ flotante del lienzo (decisión 1).
- 2026-12-02: aprobada por el usuario.
- 2026-12-02: implemented tras el merge del PR #151.
