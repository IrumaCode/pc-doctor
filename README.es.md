# PC Doctor

**Repara un computador como lo haría un técnico.** Simulador web 3D de mantenimiento preventivo y correctivo de computadores: abre el gabinete, sigue el procedimiento del taller, diagnostica la falla y recibe una orden de servicio con lo que hiciste bien y mal.

[Read in English](README.md)

![El banco: un PC de escritorio sobre el tapete antiestático, con los pasos, la bandeja de herramientas y la ficha de la pieza](docs/img/banco.jpg)

## Qué se puede hacer

- **Mantenimiento preventivo**: nueve pasos, desde registrar las temperaturas de partida hasta la prueba de carga final. El polvo se ve en filtros, ventiladores y aletas, y desaparece al soplarlo.
- **Seis fallas reales**: fuente dañada, pitidos sin imagen, recalentamiento bajo carga, disco que falla, artefactos en pantalla y ventilador del procesador frenado. Cada una pide pruebas antes del diagnóstico.
- **Consecuencias**: trabajar con el cable conectado, tocar piezas sin pulsera antiestática, soplar un ventilador sin sujetar las aspas, saltarse pasos o cambiar una pieza sana cuesta puntos. Abrir la fuente de poder, simplemente, no se permite.
- **Termografía** para comparar las temperaturas de antes y después.
- **Orden de servicio en papel químico rosado** al final, para compartir o imprimir.

En español por defecto, con inglés. El progreso y el servicio en curso se guardan en el navegador.

<img src="docs/img/orden.png" alt="Orden de servicio rosada con el trabajo realizado, observaciones, tiempo, puntaje y el sello ENTREGADO" width="306">

## Dirección de diseño: el banco del técnico

Lo habitual en un proyecto 3D de portafolio es un fondo casi negro, un acento neón y bloom. Este proyecto toma su paleta y sus objetos del oficio:

| Objeto | Papel |
| --- | --- |
| Tapete ESD azul con cuadrícula impresa | El escenario y el color de la marca |
| Diagrama explosionado del manual de servicio | El momento audaz: cada pieza sale por su eje real de extracción |
| Orden de servicio en papel químico rosado | El informe final |

El amarillo es el de las etiquetas ESD y solo marca advertencias. El gradiente de termografía solo aparece para representar temperatura. La tipografía es Barlow, de la rotulación industrial, más Courier Prime para los valores que llenaría un instrumento o una máquina de escribir.

![Diagrama explosionado con el nombre de cada pieza](docs/img/explosionada.jpg)

## Arquitectura

```
src/
  engine/      Simulación en TypeScript puro. Sin React, sin three, sin DOM.
  scene/       react-three-fiber: modelos procedurales, rigs y efectos.
  ui/          Paneles, bandeja de herramientas, diálogos.
  state/       Stores de Zustand alrededor del motor, persistencia.
  i18n/        Mensajes tipados, español e inglés.
```

**El motor es una función pura**: `simulate(estado, acción) → { estado, eventos }`. Nunca modifica su entrada ni lee el reloj, así que la misma secuencia de acciones da siempre el mismo resultado. La escena y la interfaz solo envían acciones y reproducen los eventos que vuelven; nunca deciden si una acción vale.

Dentro del motor:

- **Cadena de responsabilidad** para validar. Cada regla deja pasar, penaliza o bloquea: acciones prohibidas, objetivo, herramienta, acceso físico, energía, ESD, tornillos (apriete en cruz y longitud), orden del procedimiento y diagnóstico. Un bloqueo descarta las penalizaciones acumuladas, porque la acción no ocurrió.
- **Estrategia** para los 31 verbos (desatornillar, reasentar, medir, aplicar pasta...).
- **Fábrica** de escenarios, que son solo datos: un equipo base, la falla sembrada, la causa con las pruebas que la sostienen y condiciones de éxito declarativas. Agregar un escenario no toca el motor.

El portátil llega en la v1.1 con el mismo motor. Las reglas de batería, RAM soldada y longitud de tornillos ya salen de los datos y se prueban sobre un portátil mínimo; no hay ramas por tipo de equipo.

## Cómo se prueba

- 264 pruebas, con 98 % de sentencias y 96 % de ramas cubiertas en el motor, y un umbral del 90 % que hace fallar el build.
- Cada escenario tiene una prueba del camino correcto y pruebas de sus errores graves.
- Cada escenario también se juega de principio a fin **usando solo las acciones que ofrece la interfaz**: si una acción necesaria desaparece de la interfaz, una prueba falla.
- ESLint prohíbe importar React, three o el DOM dentro de `src/engine/`.
- Una prueba de la escena verifica que el motor y el catálogo 3D nombren las mismas piezas y coincidan en qué tapa a qué.

![Termografía tras registrar las temperaturas de partida](docs/img/termografia.jpg)

## Lo simplificado, a propósito

Es un simulador didáctico, no una herramienta de certificación.

- **Modelo térmico**: `temperatura = ambiente + carga × calor base × resistencia`, donde la resistencia sube con el polvo, la pasta seca y los ventiladores lentos o detenidos. Estrangula desde 95 °C y se apaga para protegerse desde 105 °C. Solo se miden el procesador y la tarjeta gráfica; el resto de piezas en la termografía es una estimación.
- **Códigos de pitidos** de un BIOS ficticio con su propia tabla, visible en pantalla, porque cada fabricante usa los suyos.
- **Modelos 3D** procedurales, en estilo de maqueta técnica. Sin fotorrealismo y sin modelos de terceros.

## Correrlo

```bash
pnpm install
pnpm dev
```

`pnpm test` corre las pruebas con cobertura, `pnpm lint` corre ESLint y `pnpm build` revisa tipos y construye.

Stack: Vite, React 19, TypeScript estricto, three, @react-three/fiber, @react-three/drei, Zustand, Vitest y CSS Modules.

## Licencias

- Código: todavía no hay archivo de licencia, así que por defecto todos los derechos quedan reservados al autor.
- Fuentes: Barlow, Barlow Semi Condensed y Courier Prime, bajo la SIL Open Font License, servidas desde `@fontsource`.
- Sin modelos 3D, texturas ni imágenes de terceros: todos los modelos y texturas se generan en código.
