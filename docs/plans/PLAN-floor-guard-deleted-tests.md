# Plan: floor-guard-deleted-tests

- Created: 2026-11-28
- Status: **implemented** (2026-11-28)
- Spec: — (cambio en la herramienta del repo, sin módulo en el capability map; plan aprobado por el usuario el 2026-11-28)

## Overview

El floor guard (`scripts/floor-guard.mjs`) acepta las aserciones quitadas que cita una excepción aprobada, pero un archivo de test borrado (`test-deleted`) avisa siempre: ninguna fila lo puede cubrir. En web-bus-stop-sheet (PR #144), la spec aprobada borra `StopPopup` y con él `StopPopup.test.tsx`, así que `pnpm check:task` queda en rojo hasta el merge. Este plan deja que una fila E aprobada y sin caducar cubra también un archivo de test borrado que nombre en «Ruta». No baja el listón: cada borrado sigue pidiendo una fila con fecha que aprueba el usuario.

## Decisiones

- **Orden (del usuario, 2026-11-28):** este PR antes que #144, que después se rebasa sobre `main` y añade `StopPopup.test.tsx` a la «Ruta» de su E2.
- **Una rama, `chore/floor-guard-deleted-tests`, y un PR `chore(repo)`**, con los casos en `scripts/floor-guard.test.mjs` escritos antes del cambio.
- **Archivo borrado cubierto:** una fila E con las seis celdas rellenas y una «Caduca» que no ha pasado, cuya «Ruta» incluye la ruta completa del archivo borrado. Una fila caducada, incompleta o que nombra otro archivo no cubre nada.

## Task List

- [x] **T1: archivo de test borrado bajo una excepción aprobada** (S). Casos: un borrado que nombra una fila válida queda limpio; sin fila, con una fila caducada o con una que nombra otro archivo, avisa. El Floor de `CONSTRAINTS.md` lo explica en la viñeta «Excepciones aprobadas».

### Checkpoint final

- [x] `pnpm test:scripts` y `pnpm check:task` en verde.
- [x] Permiso del usuario para push, PR y merge.

## Changelog

- 2026-11-28: plan aprobado por el usuario.
- 2026-11-28: T1 hecha. `isAccepted` acepta un `test-deleted` cuando una fila E válida y sin caducar incluye en «Ruta» la ruta del archivo. Cuatro casos nuevos; el de un borrado cubierto, en rojo antes del cambio; los tres que deben avisar (sin fila, fila caducada, otra ruta) ya avisaban y quedan como guarda. La viñeta «Excepciones aprobadas» de `CONSTRAINTS.md` lo explica tras sus dos puntos, así que el guard no la lee como regla cambiada. `pnpm check:task` en verde: floor guard clean, 29 tests del guard, 2531 de web y 1 `skip` que ya existía.
- 2026-11-28: mergeado en `main` con el PR #145. El PR #144 lo usó para cubrir el borrado de `StopPopup.test.tsx` con su E2.
