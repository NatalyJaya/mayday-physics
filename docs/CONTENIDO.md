# Cómo añadir contenido

Todo el contenido educativo está en `src/content/` y no tiene código de presentación. Para añadir material casi nunca hace falta tocar componentes.

```
src/content/
├── temario/
│   ├── bloques.yaml        Bloques (Cinemática, Dinámica…)
│   └── temas.yaml          Temas de cada bloque y su estado
├── lecciones/<tema>/       Una lección MDX por etapa (fenomeno, variables, ecuaciones, visualiza, aplica)
├── ejercicios/<tema>/      Un archivo YAML por ejercicio o ejemplo guiado
├── colecciones.yaml        Hojas de clase y otras colecciones de ejercicios
└── fuentes.yaml            Procedencia y licencia de todo el material
```

Después de cualquier cambio, ejecuta `npm test` y `npm run build`. Si algo no cumple el esquema, la compilación dice exactamente qué campo falla.

## Desbloquear un tema nuevo (por ejemplo, MRU)

1. En `temario/temas.yaml`, cambia `estado: proximamente` por `estado: disponible`.
2. Crea `lecciones/mru/` con cinco archivos: `fenomeno.mdx`, `variables.mdx`, `ecuaciones.mdx`, `visualiza.mdx` y `aplica.mdx`. Cada uno empieza así:

   ```yaml
   ---
   tema: mru
   etapa: fenomeno        # fenomeno | variables | ecuaciones | visualiza | aplica
   titulo: …
   descripcion: …
   minutos: 10
   ---
   ```

3. Añade ejercicios en `ejercicios/mru/`. La etapa 6 (Práctica) se genera sola a partir de ellos.

Las rutas, la barra de etapas, la portada del tema y el estado «Disponible» de las tarjetas se actualizan automáticamente.

Campos opcionales de la portada del tema (en `temas.yaml`):

| Campo | Para qué |
| --- | --- |
| `antes` | Texto de «Antes de empezar» (por defecto, «Para este tema te conviene repasar:») |
| `repaso` | Ancla de la sección de repaso dentro de la lección de variables; si falta, no se muestra el enlace |
| `esquema` | Dibujo de la cabecera: `descomposicion` (parabólico), `circular` (MCU) o `acelerado` (MCUA) |
| `mapa` | «¿Qué fórmula uso?»: lista de `{ pregunta, condicion, da }`, con `condicion` en LaTeX |

## Escribir lecciones (MDX)

MDX es Markdown con componentes. Las fórmulas se escriben en LaTeX entre `$…$` (en línea) o `$$…$$` (en bloque), y se convierten a HTML al compilar.

- **Coma decimal**: escribe `$g = 9,8$` sin más; se compone correctamente. Para separar coordenadas, pon la coma seguida de espacio: `$(3,\ 4)$`.
- **Colores físicos**: `\cx{…}` horizontal (azul), `\cy{…}` vertical (naranja), `\cg{…}` gravedad (verde). Úsalos con moderación, en las magnitudes clave.
- **Colores del MCU**: `\cang{…}` magnitudes angulares φ, ω (azul), `\clin{…}` magnitudes lineales s, v (naranja) y `\cg{…}` aceleración normal (verde). Son los mismos colores que las flechas de las simulaciones.
- `\un{m/s}` escribe una unidad en redonda con un pequeño espacio delante.

Componentes disponibles sin importar nada (están registrados en `src/lib/mdx-components.ts`):

| Componente | Para qué |
| --- | --- |
| `<Callout tipo="idea \| ojo \| analogia \| porque \| repaso \| limite">` | Recuadros didácticos |
| `<Predict pregunta="…" opciones={[…]} />` | «Predice antes de mirar», con explicación para cada opción |
| `<VariableGrid>` + `<Variable simbolo nombre unidad mide cambia relacion eje />` | Fichas de magnitudes |
| `<Derivation>` + `<Paso titulo porque>` | Deducciones paso a paso |
| `<Formula titulo usala nousar>` | Fórmula clave con sus condiciones de uso |
| `<Reveal titulo>` | Contenido plegable |
| `<GuidedExample id="tema/archivo" n={1} />` | Muestra un ejercicio como ejemplo guiado |
| `<ProjectileLab />`, `<IndependenceDemo />`, `<VectorDecomposition />`, `<AngleExplorer />`, `<DecompositionDiagram />` | Simulaciones del movimiento parabólico |
| `<CircularLab id="laboratorio" leerUrl radio={3} omega={1} />` | Laboratorio del MCU (R, ω, vectores, arco, estroboscopio, segundo móvil, sentido) |
| `<AcceleratedLab id="laboratorio" leerUrl radio={3} omega={0} alfa={0.25} />` | Laboratorio del MCUA (R, ω₀, α, vectores v, aₜ, aₙ y a, estroboscopio, gráficas ω–t y φ–t, presets) |
| `<AccelDiagram animate modo="arranca \| frena" />`, `<AccelCases />`, `<OmegaAreaGraph w0 w t titulo />` | Diagrama del MCUA (cabecera), comparación acelera/MCU/frena y área bajo la gráfica ω–t |
| `<RadianExplorer />`, `<VelocityChange />`, `<BeltTransmission />`, `<ReleaseDemo />`, `<CircleDiagram />` | Radianes, cambio de velocidad (de dónde sale aₙ), transmisiones, soltar la cuerda y el diagrama de la cabecera |

## Escribir ejercicios (YAML)

Copia uno existente como plantilla: `ejercicios/movimiento-parabolico/canica-mesa.yaml` es sencillo y `tiro-libre.yaml` es completo. Cada ejercicio cubre los diez elementos de la metodología:

| Campo | Contenido |
| --- | --- |
| `enunciado`, `figura` | Enunciado y dibujo. La figura se genera **a escala** a partir de los datos. |
| `datos`, `incognitas` | Datos con su signo y lo que se pide |
| `interpretacion` | Qué está pasando físicamente |
| `conceptos` | Conceptos y ecuaciones que intervienen |
| `apartados[].pasos` | Resolución: `titulo`, `desarrollo` y `porque` (por qué es necesario el paso). `piensa` es la pregunta que se muestra antes del paso en los ejemplos guiados. |
| `apartados[].resultado` | Resultado final con unidades |
| `apartados[].pistas` | Pistas progresivas |
| `errores` | Errores frecuentes y su explicación |
| `alternativas` | Otros razonamientos o métodos |

Tipos de respuesta:

- `numerica`: uno o varios campos con `valor`, `unidad` y tolerancia (por defecto, 2 %). Las `trampas` son respuestas erróneas típicas con una explicación específica (por ejemplo, el resultado de usar la calculadora en radianes). Los cambios de signo se detectan solos.
- `opciones`: preguntas de concepto. Cada opción lleva su `explicacion`, también las incorrectas.
- `abierta`: el alumno se autocorrige con la solución (útil para «escribe las ecuaciones»).

**Explicación visual** (`visual`): viñetas con `titulo`, `texto` y `figura` que se muestran como «El problema en dibujos». Figuras disponibles:

- `lanzamiento`: escena a escala. Admite `soporte: rampa`, marcas `rampa`, `claves` (puntos de la trayectoria con etiqueta), `componentes` y `llegada` (altura donde termina la trayectoria).
- `triangulo`: triángulo de velocidades (`vx`, `vy` y etiquetas; `?` marca una incógnita).
- `flujo`: el método en pasos encadenados, cada uno con su eje (`x`, `y`, `t`, `v` o `c` para un cálculo; en MCU, `w` angular, `l` lineal y `a` aceleración).
- `grafica`: gráfica magnitud–tiempo.
- `circular`: circunferencia con `estilo` (`disco`, `rueda`, `pista`, `orbita`, `reloj`), `sentido`, etiquetas de `radio`, `centro` y `giro`, `puntos` (ángulo en grados, `r` como fracción del radio, vectores `v` y `a`, en MCUA `at` (con `frena: true` apunta hacia atrás) y `atotal`, `aguja`) y un `arco` recorrido con su ángulo y su longitud.
- `encuentro`: dos móviles en una circunferencia (`a` y `b`, cada uno con `nombre`, `omega` con signo y `phi0` en grados), con `tiempo` y `nota` opcionales. Dibuja la salida, el ángulo que barre cada uno y el punto de encuentro, calculados con el modelo. En las lecciones: `<MeetingDiagram casos={[…]} />`.
- `transmision`: de 2 a 3 ruedas (`r` en cualquier unidad, solo importan las proporciones) unidas a la anterior por `correa`, `engranaje` o `eje`, con una `nota` debajo de cada una.

**Laboratorio** (`laboratorio`): abre el ejercicio en el simulador del tema. Lanzamientos: `{ v0, angulo, h0 }`. MCU: `{ radio, omega }`, en m y rad/s, dentro del rango del simulador (R de 0,5 a 5 m y ω de 0,2 a 3 rad/s). MCUA: `{ radio, omega, alfa }` (R de 0,5 a 5 m, ω₀ de 0 a 2 rad/s y α de −1 a 1 rad/s²). Si los datos reales quedan fuera, no lo pongas.

**Colecciones y variantes**: `coleccion: <id>` (definida en `colecciones.yaml`) añade la etiqueta y lo incluye en la página de la colección. `variante_de: <archivo>` lo agrupa bajo su problema principal y crea los enlaces entre ambos. Ejemplo completo: `moto-rampas.yaml`.

**Procedencia** (obligatoria): `alumno` (con `fuente: cuaderno-alumno`), `original` (con `inspirado_en` si sigue un tipo de problema de una referencia) o `externo` (con `fuente` y licencia que lo permita). Ver `docs/INVESTIGACION.md`.

**Verificación**: cada ejercicio con respuestas numéricas debe tener su entrada en `tests/content.test.ts`, que recalcula las soluciones con el modelo físico. Si un número del YAML no coincide con el modelo, `npm test` falla.

Cuidado con YAML: si un texto contiene `: ` o empieza por `*`, `[`, `{` o `'`, ponlo entre comillas simples, o usa un bloque `|` para textos largos.

## Añadir una simulación

1. Si hace falta física nueva, añádela como funciones puras en `src/lib/physics/` y escribe sus tests.
2. Crea la lógica en `src/sims/<nombre>.ts` como elemento personalizado (`customElements.define`). Reutiliza `src/sims/core/svg.ts` (SVG, flechas, reloj de animación) y `src/sims/core/plot.ts` (gráficas magnitud–tiempo).
3. Crea `src/components/sims/<Nombre>.astro` con el HTML de los controles (en español, accesible) y un `<script>` que importe la lógica.
4. Regístrala en `src/lib/mdx-components.ts` para poder usarla en las lecciones.

Usa siempre el código de colores (`--q-x`, `--q-y`, `--q-g`) y que cada interacción tenga un propósito didáctico claro.
