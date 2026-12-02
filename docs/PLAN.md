# PC Doctor: plan de la fase 1

Simulador web 3D de mantenimiento preventivo y correctivo de computadores
(escritorio y portátil). Pieza de portafolio para sneyderla.dev.

Estado: fase 1 aprobada el 16 de noviembre de 2026. Decisiones: v1.0 solo
con escritorio (portátil en v1.1), dirección "banco del técnico" y nombre
PC Doctor.

Nota sobre skills: `impeccable` y `ui-ux-pro-max` están instalados en
`.claude/skills/`. La sección 1 se escribió antes de instalarlos, así que
debe pasar por su revisión antes de escribir UI.

---

## 1. Dirección visual

### Concepto: el banco del técnico

El simulador no ocurre en un vacío oscuro con luces de neón. Ocurre sobre un
tapete antiestático azul, bajo una lámpara de banco, como en un taller real.
Tres objetos del oficio definen todo el lenguaje visual:

- **El tapete ESD**: azul, con cuadrícula impresa. Es el escenario 3D y el
  color dominante de la marca.
- **El diagrama explosionado del manual de servicio**: piezas separadas sobre
  su eje real de extracción, con líneas guía y nombres. Es el momento
  memorable del proyecto y la única pieza "atrevida".
- **La orden de servicio en papel químico**: el talonario rosado que entrega
  cualquier taller. Es el formato del informe final.

Todo lo demás (paneles, botones, textos) se mantiene sobrio para que la
escena 3D sea la protagonista.

### Por qué no es una plantilla genérica

El lenguaje por defecto de "proyecto 3D de portafolio" es fondo casi negro,
un acento neón, bloom y estética gamer RGB. Aquí cada decisión sale del
oficio: el azul es el del tapete, el amarillo es el de las etiquetas ESD
reales, el verde es el del sustrato FR4 de las placas, el cobre es el de los
heat pipes. Un reclutador que haya abierto un computador reconoce el entorno
en un segundo, y uno que no, entiende que es un taller y no un videojuego.

### Paleta

| Nombre         | Hex       | Uso                                             |
|----------------|-----------|-------------------------------------------------|
| Azul tapete    | `#24577A` | Escenario 3D, barra principal, color de marca   |
| Lámina         | `#E6EBEF` | Fondo de la interfaz y paneles                  |
| Tinta          | `#16232E` | Texto                                           |
| Verde FR4      | `#1E6B4A` | Placas de circuito, estados correctos           |
| Cobre          | `#C77B3A` | Contactos, heat pipes, elemento seleccionado    |
| Amarillo ESD   | `#F2C230` | Advertencias y riesgos (solo eso)               |
| Rosa orden     | `#F6D5D8` | Papel del informe final                         |

Regla: el gradiente de termografía (azul, verde, amarillo, rojo) se reserva
exclusivamente para representar temperatura. Ningún otro elemento lo usa.
El rojo solo aparece como temperatura crítica o error grave de seguridad.

### Tipografía

- **Barlow** (Semi Condensed para títulos y nombres de pieza, regular para
  texto). Viene de la rotulación industrial y de señalética: se lee como
  etiqueta de equipo, no como landing de SaaS.
- **Courier Prime** solo en dos lugares: los valores diligenciados de la
  orden de servicio y las lecturas del multímetro. En ambos casos el objeto
  real usa una fuente así.

Escala modular 1.25, texto base 16 px, líneas de máximo 70 caracteres en el
panel educativo. Etiquetas en minúscula normal, sin mayúsculas sostenidas.

### Materiales e iluminación 3D

- Estilo "maqueta técnica": geometría procedural limpia con biseles, PBR sin
  fotos como textura. No se busca fotorrealismo, se busca claridad.
- Placas en verde FR4 con pistas generadas por shader o textura de canvas.
  Aluminio cepillado en disipadores, plástico negro mate en ventiladores y
  conectores, cobre en heat pipes, acero en chasis.
- Polvo: capa gris que sube la rugosidad y aclara el color del material,
  más pelusa instanciada en aletas y aspas. Se ve antes de leerse.
- Luz: una fuente principal amplia y suave desde arriba a la izquierda (la
  lámpara del banco), relleno tenue y sombras de contacto sobre el tapete.
  Sin bloom, sin RGB.

### Tono de las animaciones

Mecánico y con peso, sin rebotes. Cada pieza sale por su eje real: el
tornillo gira y sube, la RAM sale vertical después de abrir las pestañas, la
GPU sale después de soltar seguro y tornillos. Acciones entre 250 y 450 ms,
desplazamientos de cámara entre 600 y 800 ms.

Un solo momento orquestado sin intervención del usuario: al cargar, el
equipo se abre en diagrama explosionado con sus nombres y se vuelve a
armar. Con `prefers-reduced-motion` se muestra el estado final sin animar y
los cambios de cámara son cortes directos.

---

## 2. Arquitectura

### Stack

Vite, React, TypeScript estricto, three, @react-three/fiber, @react-three/drei,
Zustand, Vitest, pnpm. CSS Modules con variables CSS para los tokens (la
interfaz es pequeña y muy propia; Tailwind aportaría poco). i18n con
archivos de mensajes tipados, español por defecto e inglés preparado.
Fijar las últimas versiones estables de cada paquete al iniciar la fase 2.

### Principio central

El motor de simulación es TypeScript puro: no importa React ni three. La
escena y la interfaz solo envían acciones y reproducen los eventos que el
motor devuelve. Así el motor se prueba completo sin navegador y un mismo
motor sirve para escritorio y portátil; entre ambos solo cambian los datos
y los modelos 3D.

### Carpetas

```
src/
  engine/              lógica pura, sin React ni three
    model/             tipos: equipo, componente, herramienta, sesión
    rules/             validadores encadenados (seguridad, acceso, orden)
    procedures/        una estrategia por acción (limpiar, reasentar...)
    thermal/           modelo térmico simplificado
    scenarios/
      desktop/         datos declarativos de cada escenario
      laptop/
    scoring/           puntaje, penalizaciones, informe
    simulation.ts      (estado, acción) => { estado, eventos }
  scene/               react-three-fiber
    parts/desktop/     un componente 3D por pieza
    parts/laptop/
    rigs/              cámara, vista explosionada, selección
    effects/           polvo, termografía, resaltado
    materials/
  ui/                  paneles, herramientas, checklist, informe
  state/               store de Zustand que envuelve al motor
  content/             textos educativos (es, en)
  i18n/
docs/PLAN.md
CLAUDE.md
```

### Modelo de estado

```ts
type MachineType = 'desktop' | 'laptop'

interface ComponentState {
  id: string
  kind: 'cpu' | 'cooler' | 'ram' | 'gpu' | 'psu' | 'storage'
      | 'fan' | 'board' | 'battery' | 'display' | 'keyboard' | 'cable'
  installed: boolean
  seated: boolean          // bien asentado en su ranura
  connected: boolean       // cable o conector puesto
  dust: number             // 0 a 1
  health: number           // 0 a 1
  tempC: number
  thermalPaste?: { quality: number }   // 0 seca, 1 nueva
  soldered: boolean        // no reemplazable (portátil)
  blockedBy: string[]      // piezas que hay que retirar antes
}

interface MachineState {
  type: MachineType
  power: {
    mainsConnected: boolean
    psuSwitchOn: boolean        // solo escritorio
    batteryConnected: boolean   // solo portátil
    residualCharge: boolean     // se descarga pulsando encendido
  }
  panelsOpen: string[]
  screws: Record<string, { removed: boolean; lengthMm: number }>
  components: Record<string, ComponentState>
}

interface SessionState {
  mode: 'preventive' | 'corrective'
  esdStrapOn: boolean
  toolInHand: ToolId | null
  log: StepEntry[]        // base del informe final
  score: number
  elapsedMs: number
}
```

### Flujo de una acción

1. La interfaz envía una acción: `{ tool, target, verb }`.
2. Pasa por una cadena de reglas (Chain of Responsibility). Cada una puede
   bloquear, penalizar o dejar pasar:
   energía, ESD, acceso físico, herramienta correcta, orden del procedimiento.
3. Si pasa, se ejecuta la estrategia del verbo (Strategy): limpiar, reasentar,
   reemplazar, medir, aplicar pasta, atornillar.
4. El motor devuelve el nuevo estado y una lista de eventos
   (`dust-cleared`, `penalty`, `reading`, `step-done`).
5. La escena anima los eventos; la interfaz actualiza checklist y puntaje.

Los escenarios son datos (estado inicial con la falla sembrada, síntomas,
condición de éxito), creados por una fábrica según el tipo de equipo.
Agregar un escenario no toca el motor.

### Modelo térmico

`temp = ambiente + carga × resistencia`, donde la resistencia sube con el
polvo, con la pasta seca y con ventiladores lentos o detenidos. Con 95 °C o
más hay throttling; por encima del límite, apagado de protección. Es un
modelo didáctico, no una simulación física, y así se declara en el README.

---

## 3. Alcance

### Componentes 3D procedurales

**Escritorio (ATX)**: chasis con panel lateral, placa base, CPU y zócalo,
disipador de torre con ventilador, 2 módulos RAM DIMM, GPU con 2
ventiladores, fuente, SSD M.2, HDD de 3.5", 2 ventiladores de gabinete,
filtros de polvo, cables principales (24 pines, EPS, PCIe, SATA) como tubos
sobre curvas fijas.

**Portátil**: carcasa inferior con tornillos de 3 longitudes, batería
interna con conector, placa, disipador con heat pipe y un ventilador,
1 ranura SODIMM (más RAM soldada visible), SSD M.2, bahía de 2.5", teclado
con cinta ZIF, bisagras, cable de video y pantalla.

**Herramientas**: destornilladores, pulsera ESD, aire comprimido, brocha,
alcohol isopropílico y paño, pasta térmica, multímetro, probador de fuente,
púa plástica, tapete magnético para tornillos.

### Flujo preventivo: escritorio

| # | Paso                                              | Herramienta          |
|---|---------------------------------------------------|----------------------|
| 1 | Registrar temperaturas y estado SMART de partida  | Software             |
| 2 | Apagar, interruptor de la fuente en O, desconectar el cable y pulsar encendido unos segundos para descargar | Ninguna |
| 3 | Ponerse la pulsera ESD, sujeta a metal sin pintura del chasis | Pulsera ESD |
| 4 | Retirar panel lateral e inspeccionar (condensadores, cables, polvo) | Destornillador |
| 5 | Soplar polvo en ráfagas cortas, con la lata vertical y sujetando las aspas de cada ventilador. Limpiar filtros. La fuente se sopla desde afuera | Aire, brocha |
| 6 | Retirar disipador, limpiar la pasta vieja, aplicar pasta nueva, reinstalar apretando en cruz y reconectar el ventilador | Isopropílico, paño, pasta |
| 7 | Reasentar RAM y GPU                               | Ninguna              |
| 8 | Revisar conexiones y ordenar cables               | Amarras              |
| 9 | Cerrar, conectar, encender y comparar temperaturas con las del paso 1 | Software |

### Flujo preventivo: portátil

| # | Paso                                              | Herramienta          |
|---|---------------------------------------------------|----------------------|
| 1 | Registrar temperaturas, salud de batería y SMART  | Software             |
| 2 | Apagar por completo (no suspender), desconectar cargador y periféricos | Ninguna |
| 3 | Pulsera ESD                                       | Pulsera ESD          |
| 4 | Retirar tornillos de la tapa ubicándolos en el tapete según su posición; soltar clips | Destornillador, púa |
| 5 | Desconectar la batería de la placa antes de tocar cualquier otra cosa; pulsar encendido | Púa plástica |
| 6 | Inspeccionar; si la batería está hinchada, se detiene el servicio y se pasa a reemplazo | Ninguna |
| 7 | Limpiar ventilador (sujetando aspas) y aletas del disipador | Aire, brocha |
| 8 | Retirar disipador en el orden inverso al numerado, cambiar pasta, revisar almohadillas térmicas, apretar en el orden numerado | Isopropílico, pasta |
| 9 | Reasentar SODIMM y M.2                            | Destornillador       |
| 10| Reconectar batería, cerrar con cada tornillo en su lugar | Destornillador |
| 11| Encender; verificar temperaturas, carga y teclado | Software             |

### Reglas de seguridad comunes (penalizan en ambos modos)

| Error                                              | Consecuencia              |
|----------------------------------------------------|---------------------------|
| Tocar componentes sin pulsera ESD                  | Penalización leve acumulable, con riesgo de daño |
| Trabajar con el cable o la batería conectados      | Penalización grave        |
| Intentar abrir la fuente de poder                  | Acción bloqueada con explicación |
| Soplar un ventilador sin sujetar las aspas         | Penalización leve         |
| Tornillo largo en un alojamiento corto (portátil)  | Daño a la placa, penalización grave |
| Presionar o perforar una batería hinchada          | Servicio fallido          |
| Reemplazar una pieza sin haber diagnosticado       | Penalización por costo al cliente |

### Escenarios correctivos: escritorio

| # | Síntoma del cliente | Causa raíz | Diagnóstico | Reparación | Verificación |
|---|---------------------|------------|-------------|------------|--------------|
| E1 | No enciende, ni luces ni ventiladores | Fuente dañada | Descartar toma y cable; probador de fuente o multímetro (12 V, 5 V y 3.3 V dentro de ±5 %) | Reemplazar la fuente completa | Enciende y pasa POST |
| E2 | Enciende, ventiladores giran, sin imagen, pitidos | RAM mal asentada | Leer el código de pitidos en la tabla del simulador; revisar pestañas | Reasentar; probar módulo por módulo | POST e imagen |
| E3 | Se apaga o se pone lento al exigirlo | Pasta seca y disipador tapado de polvo | Temperatura cerca de 100 °C bajo carga | Limpieza y pasta nueva | Prueba de carga con temperatura normal |
| E4 | Muy lento, archivos dañados, clics | HDD con sectores reasignados | Leer SMART | Respaldar primero, clonar a SSD, reemplazar | SMART sano, arranque rápido |
| E5 | Rayas y cuadros de colores en pantalla | GPU sobrecalentada por ventiladores obstruidos | Descartar cable y monitor; ver temperatura de GPU | Limpiar, reasentar, revisar alimentación PCIe | Prueba gráfica sin artefactos |
| E6 | Ruido y aviso de error de ventilador de CPU | Ventilador bloqueado por un cable, rodamiento dañado | Inspección visual, RPM en 0 | Reubicar cable, reemplazar ventilador en su conector correcto | RPM normales, sin aviso |

Los códigos de pitidos cambian según el fabricante del BIOS. El simulador
usa un BIOS ficticio con su propia tabla visible, y lo aclara en pantalla.

### Escenarios correctivos: portátil

| # | Síntoma del cliente | Causa raíz | Diagnóstico | Reparación | Verificación |
|---|---------------------|------------|-------------|------------|--------------|
| P1 | No carga | Cargador sin salida | Medir el cargador con multímetro contra el voltaje de su etiqueta; descartar puerto y batería | Reemplazar cargador por uno de igual voltaje y potencia | Indicador de carga activo |
| P2 | Touchpad levantado, base abombada | Batería hinchada | Inspección visual sin presionar | Desconectar, retirar sin herramientas metálicas ni fuerza, reemplazar, llevar la vieja a punto de recolección | Carcasa cierra plana, carga normal |
| P3 | Quema al tacto, ventilador al máximo, se apaga | Aletas tapadas y pasta seca | Temperaturas; inspección de la salida de aire | Limpieza, pasta, almohadillas | Temperatura normal bajo carga |
| P4 | Enciende pero la pantalla queda negra | Cable de video flojo | Probar monitor externo: si hay imagen, el problema es cable o panel | Con batería desconectada, reasentar el cable | Imagen en pantalla interna |
| P5 | Tarda minutos en arrancar | HDD mecánico lento, RAM justa | Disco al 100 %, SMART sano | Clonar a SSD; ampliar RAM solo en la ranura libre (la soldada no se cambia) | Arranque rápido |
| P6 | Algunas teclas no responden | Cinta del teclado suelta en el conector ZIF | Teclado externo funciona; inspección del conector | Abrir la pestaña ZIF, reasentar la cinta, cerrar | Prueba de teclado completa |

Reserva para después: derrame de líquido, bisagra rota, SSD M.2 no detectado.

### Fuera de alcance

Soldadura y reparación a nivel de componente, apertura de fuentes, overclock,
refrigeración líquida, multijugador, backend o cuentas de usuario.

---

## 4. Plan de fases

| Fase | Entrega | Criterios de aceptación |
|------|---------|-------------------------|
| 1 | Este plan | Aprobado por Sneyder |
| 2 | Escena base de escritorio | Órbita, zoom, resaltado, selección, vista explosionada con nombres, cámara al componente. 60 fps en portátil de gama media. Canvas con carga diferida. Usable con teclado |
| 3 | Motor de simulación | Sin imports de React ni three en `engine/`. Cada escenario tiene prueba de camino correcto y de errores graves. Cobertura de 90 % o más en el motor |
| 4 | Preventivo de escritorio | Checklist completa de principio a fin, polvo visible que se limpia, termografía antes y después, penalizaciones activas |
| 5 | Correctivo de escritorio | Los 6 escenarios se resuelven; un diagnóstico equivocado tiene consecuencia; puntaje y tiempo |
| 6 | Pulido y publicación (v1.0) | Onboarding de 30 segundos, orden de servicio final, progreso en localStorage, movimiento reducido, contraste AA, inglés, README como caso de estudio, desplegado y embebido en el portafolio |
| 7 | Portátil: modelo y preventivo | Selector de equipo, tornillos por longitud, batería, mismo motor sin bifurcaciones por tipo |
| 8 | Portátil: correctivos (v1.1) | Los 6 escenarios de portátil resueltos y probados |

Cada fase termina con build, lint y pruebas en verde, un commit propio y
revisión manual en navegador antes de continuar.

### Riesgos

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Arte 3D procedural se ve como "cajas" | Alto: es lo primero que ve el reclutador | Estilo de maqueta técnica como decisión declarada; invertir en biseles, materiales y luz; revisar capturas en la fase 2 antes de seguir |
| Rendimiento en móvil | Medio | DPR adaptativo, instancing en tornillos y aletas, sombras de contacto en vez de mapas de sombra, calidad reducida automática |
| Interacción táctil precisa (tornillos, conectores) | Medio | Zonas de toque ampliadas, cámara que acerca al elemento, modo guiado con "siguiente paso" |
| Cables flexibles | Medio | Cables como curvas fijas; se anima el conector, no la física del cable |
| Portátil duplica el trabajo de modelado | Alto | Va después de v1.0; el motor lo soporta desde el día uno |
| Doce escenarios diluyen el pulido | Medio | Prioridad: E1, E2, E3 impecables antes de E4 a E6 |
| Verificación visual automática de WebGL poco fiable | Bajo | Capturas cuando el entorno lo permita; revisión humana obligatoria por fase |
| Exactitud técnica cuestionada | Medio | Procedimientos conservadores y estándar; aclaraciones donde hay variación por fabricante |

---

## 5. Wireframes

### Onboarding con selector de equipo

```
+--------------------------------------+
| PC Doctor                    ES | EN |
+--------------------------------------+
|                                      |
|   [ equipo 3D abriéndose en          |
|     diagrama explosionado ]          |
|                                      |
| Repara un computador como lo         |
| haría un técnico.                    |
|                                      |
| ¿Qué llega hoy al taller?            |
| +----------------+ +---------------+ |
| | PC de          | | Portátil      | |
| | escritorio     | | (próximamente | |
| |                | |  en v1.1)     | |
| +----------------+ +---------------+ |
|                                      |
| ( ) Mantenimiento preventivo         |
| ( ) Reparar una falla                |
|                                      |
| [ Empezar servicio ]                 |
| Ver cómo funciona (30 s)             |
+--------------------------------------+
```

### Vista 3D de trabajo (escritorio primero)

```
+------------------------------------------------------+
| Orden 0042  Sin imagen, pitidos   12:40   Puntaje 85 |
+----------+-----------------------------+-------------+
| Pasos    |                             | Memoria RAM |
| v Apagar |                             | Qué es      |
| v ESD    |     [ ESCENA 3D ]           | Por qué se  |
| > Abrir  |   equipo sobre el tapete    | reasienta   |
|   Limpiar|                             |             |
|   Pasta  |                             | Estado      |
|   ...    |                             | Polvo  40 % |
|          |                             | Temp   38 C |
+----------+-----------------------------+-------------+
| Herramientas: [ESD] [Destorn.] [Aire] [Pasta] [Mult.]|
| Vista: [Normal] [Explosionada] [Termografía]         |
+------------------------------------------------------+
```

En móvil: la escena ocupa la pantalla; pasos y ficha del componente son
hojas inferiores deslizables; las herramientas quedan en una fila fija abajo.

### Informe final: orden de servicio

```
+--------------------------------------+
|  ORDEN DE SERVICIO  No. 0042         |
|  (papel rosado, copia cliente)       |
|                                      |
|  Equipo:    PC de escritorio         |
|  Motivo:    Sin imagen, pitidos      |
|  Diagnóstico: RAM mal asentada       |
|                                      |
|  Trabajo realizado                   |
|  - Reasentado módulo RAM, ranura A2  |
|  - Limpieza general                  |
|                                      |
|  Observaciones                       |
|  - Tocó la placa sin pulsera (-10)   |
|                                      |
|  Tiempo 04:12      Puntaje 85 / 100  |
|  Temp. antes 92 C  después 61 C      |
|                                      |
|            [ sello: ENTREGADO ]      |
|                                      |
|  [ Otro servicio ]  [ Compartir ]    |
+--------------------------------------+
```

---

## 6. Lo inviable o riesgoso, sin adornos

1. **Lanzar los dos equipos a la vez no conviene.** El portátil exige
   mecánicas propias (tornillos por longitud, ZIF, batería, bisagras) y un
   modelo 3D nuevo completo. Recomendación: v1.0 solo escritorio, pulido;
   portátil en v1.1. Un equipo excelente impresiona más que dos a medias, y
   "próximamente: portátil" en el selector muestra hoja de ruta.
2. **No será fotorrealista.** Sin modelos GLB hechos por un artista, la
   geometría procedural tiene un techo. Por eso el estilo de maqueta técnica
   es una decisión de diseño y no una limitación disimulada. Si más adelante
   consigues modelos con licencia libre, la arquitectura permite cambiarlos
   pieza por pieza.
3. **Móvil será usable, no ideal.** Manipular tornillos en una pantalla de
   6 pulgadas siempre será más torpe que con ratón. El objetivo es que un
   reclutador pueda recorrer el onboarding y un escenario desde el celular.
4. **La calidad visual no se puede garantizar sin mirar.** El código puede
   compilar y pasar pruebas y aun así verse mal. Cada fase visual necesita
   tu revisión en un navegador real; no la des por buena solo por el reporte.
5. **Es un simulador didáctico.** El modelo térmico y los códigos de pitidos
   están simplificados. Debe decirlo el README para que nadie lo tome por
   una herramienta de certificación.
6. **Tamaño real del trabajo.** v1.0 son cinco fases de construcción, cada
   una con revisión. No es un proyecto de una sola sesión.
