# Plan: floor-guard-moved-assertions

- Created: 2026-11-28
- Status: **approved** (2026-11-28)
- Spec: — (cambio en la herramienta del repo, sin módulo en el capability map; plan aprobado por el usuario el 2026-11-28)

## Overview

El floor guard (`scripts/floor-guard.mjs`) da falsos positivos cuando una feature aprobada cambia comportamiento: en web-bus (E1 a E3) y en web-bus-stop-card (E2, PR #141) obligó a parchear el guard temporalmente o a dejar `pnpm check:task` en rojo hasta el merge. Este plan hace dos cambios que no bajan el listón: reconocer una aserción movida y respetar de forma permanente las excepciones aprobadas y sin caducar. Además quita E2, que ya no justifica nada tras el merge de #141, y cierra los docs de web-bus-stop-card, como hizo #135 con web-bus.

## Decisiones

- **Orden (del usuario, 2026-11-28):** #141 primero; este PR después, desde `main`.
- **Una rama, `chore/floor-guard-moved-assertions`, y un PR `chore(repo)`**, con un commit por tarea y los casos en `scripts/floor-guard.test.mjs` escritos antes del cambio.
- **Aserción movida:** la misma línea, sin la indentación, quitada y añadida en el mismo archivo. Cada copia añadida compensa una quitada. Un inicio suelto como `expect(` nunca cuenta como movido, porque no dice qué comprueba.
- **Excepción aprobada:** una fila E con las seis celdas rellenas y una fecha de «Caduca» que no ha pasado. Acepta la propia fila nueva y una aserción quitada cuyo texto cite «Regla» y cuyo archivo incluya «Ruta». Una fila caducada no acepta nada.

## Task List

- [x] **T1: aserciones movidas** (S). Casos: el `it.each` de #141 que pasa a un solo test queda limpio; una aserción quitada junto a otra movida, una movida a otro archivo, una que queda una vez donde estaba dos y un `expect(` suelto siguen avisando. Sobre el diff de #141 (`--base c1b3587`) los avisos bajan de 15 a 10.
- [x] **T2: excepciones aprobadas y sin caducar** (S). Casos: fila nueva válida limpia; aserción citada en una fila válida limpia; fila caducada, con una celda vacía, con otra ruta o sin citar el texto, avisa.
- [x] **T3: quitar E2 y cerrar web-bus-stop-card** (XS). E2 sale de `CONSTRAINTS.md`; la spec, el plan y el capability map pasan a `implemented`.
- [x] **T4: docs del Floor** (XS). El apartado Floor de `CONSTRAINTS.md` explica las dos reglas nuevas.

### Checkpoint final

- [x] `pnpm test:scripts` y `pnpm check:task` en verde.
- [ ] Permiso del usuario para push, PR y merge.

## Changelog

- 2026-11-28: plan aprobado por el usuario.
- 2026-11-28: T1 hecha. Cinco casos nuevos con un arnés que crea archivos de test (`guardTree`). El caso del `expect(` suelto se rehízo: en el primero la línea no cambiaba y git no la mostraba en el diff. Se comprobó que falla sin la regla del inicio suelto. `node --test scripts/floor-guard.test.mjs`: 18 en verde.
- 2026-11-28: T2 hecha. Siete casos nuevos, dos en rojo antes del cambio (fila nueva válida y aserción citada); los cinco que deben avisar ya avisaban y quedan como guarda. Las filas se leen del `CONSTRAINTS.md` de la rama; la fecha de hoy es la UTC. Una aserción con `|` no se puede citar en una celda de la tabla: queda anotado en T4. `node --test scripts/floor-guard.test.mjs`: 25 en verde.
- 2026-11-28: T3 hecha. E2 sale de `CONSTRAINTS.md` (el guard no marca quitar una excepción). web-bus-stop-card pasa a `implemented` en la spec, el plan y el capability map. E1, de web-bus, sigue en la tabla: no es de este plan. `node scripts/floor-guard.mjs`: clean.
- 2026-11-28: T4 hecha. El Floor de `CONSTRAINTS.md` explica la aserción movida (en la viñeta de tests, tras sus dos puntos, para no cambiar la clave de la regla) y añade la viñeta «Excepciones aprobadas». La viñeta «Este archivo no se relaja…» no se toca: no tiene dos puntos, así que cualquier cambio el guard lo leería como regla quitada; la nueva viñeta aclara que una fila W, o una E incompleta o caducada, sigue avisando. `pnpm check:task` en verde: floor guard clean, 25 tests del guard, 2531 de web y 1 `skip` que ya existía.
