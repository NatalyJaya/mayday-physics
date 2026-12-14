# Mayday Física

Plataforma interactiva de Física de 1.º de Bachillerato. El objetivo no es memorizar fórmulas, sino entender por qué funciona la física:

> **Primero, la física. Después, las matemáticas. Por último, los problemas.**

Cada tema sigue las mismas seis etapas: **1. Fenómeno · 2. Variables · 3. Ecuaciones · 4. Laboratorio · 5. Ejemplos guiados · 6. Práctica**.

## Estado actual (primer hito)

- **Portada** con el temario de 1.º, organizado según el currículo vigente (RD 243/2022 y, en Cataluña, Decret 171/2022): Cinemática, Dinámica y Trabajo y energía. Debajo, los bloques de ampliación que algunos centros adelantan (Gravitación, Oscilaciones y ondas, Electricidad).
- **Cinemática** con cinco temas: MRU y MRUA (marcados como «Próximamente»), y **Movimiento parabólico**, **Movimiento circular uniforme** y **Movimiento circular uniformemente acelerado**, que están completos.
- **Movimiento parabólico**:
  - 5 lecciones (una por etapa) con explicaciones, deducciones paso a paso, preguntas de «predice antes de mirar» y recuadros de «cuándo NO sirve».
  - 5 simulaciones: el laboratorio completo (v₀, ángulo, altura, gravedad, vectores, gráficas sincronizadas, comparación de trayectorias), la independencia de movimientos, la descomposición de vectores, los ángulos complementarios y el diagrama de «sombras».
  - 3 ejemplos guiados y 27 ejercicios en 4 niveles, con pistas, corrección automática (detecta errores de signo, calculadora en radianes, unidades…) y solución explicada paso a paso.
- **Movimiento circular uniforme (MCU)**:
  - 5 lecciones: del repaso de ángulos y radianes a la deducción de v = ωR y aₙ = v²/R, encuentros y transmisiones, con «predice antes de mirar» y un apartado de errores frecuentes y «¿qué fórmula uso?».
  - 6 simulaciones: el laboratorio (R, ω, vectores, arco, estroboscopio, dos móviles, sentido de giro), el explorador de radianes, el cambio de velocidad (de dónde sale la aceleración normal), las transmisiones por correa o eje, «soltar la cuerda» y el diagrama de la cabecera.
  - Figuras nuevas para los ejercicios: circunferencias (disco, rueda, pista, órbita, reloj) con vectores y arcos, y transmisiones.
  - 3 ejemplos guiados y 26 ejercicios en 4 niveles, incluidos dos exámenes de práctica con preguntas competenciales y de teoría.
- **Movimiento circular uniformemente acelerado (MCUA)**:
  - 5 lecciones: repaso exprés «del MRUA a los ángulos», α y sus signos, deducción de ω = ω₀ + αt, del ángulo como área bajo la gráfica ω–t y de ω² = ω₀² + 2αΔφ, frenadas hasta parar, aₜ = αR, aceleración total y su ángulo con el radio, encuentros MCU–MCUA, método en 6 pasos, 11 errores frecuentes y guía rápida «¿qué ecuación uso?».
  - 4 simulaciones: el laboratorio (R, ω₀ y α, vectores v, aₜ, aₙ y a, estroboscopio, gráficas ω–t y φ–t con el MCU de referencia, presets de arrancar y frenar), el diagrama animado de la cabecera, la comparación «se acelera / MCU / se frena» y la gráfica ω–t con el área.
  - Las figuras circulares de los ejercicios dibujan también aₜ (hacia delante o hacia atrás si frena) y la aceleración total.
  - 3 ejemplos guiados y 25 ejercicios en 4 niveles (9 básicos, 6 intermedios, 6 avanzados y un examen de práctica de 4 preguntas), incluidos los ejercicios 1-3 de la hoja del INS Joan Oró tal cual, cada uno con una variante fácil y una difícil.
- **Hoja cooperativa del 28/10**: los 3 problemas de clase con explicación en dibujos (escena, triángulo de velocidades y esquema del método) y las correcciones del profesor, más 9 variantes agrupadas bajo cada problema. Tienen su propia página y una etiqueta para encontrarlos.
- **Fuentes y licencias**: cada ejercicio indica si viene del cuaderno del alumno, si es original o si se ha adaptado de una fuente externa.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala las dependencias |
| `npx astro dev --background` | Arranca el servidor de desarrollo en `localhost:4321` (ver `AGENTS.md`) |
| `npm run build` | Genera la web estática en `dist/` |
| `npm test` | Tests: modelo físico, corrección de respuestas y **verificación de todas las soluciones numéricas** |
| `npm run check` | Comprobación de tipos (TypeScript y Astro) |

## Documentación

- [`docs/CONTENIDO.md`](docs/CONTENIDO.md): cómo añadir temas, lecciones, ejercicios y simulaciones.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): cómo está organizado el código y por qué.
- [`docs/INVESTIGACION.md`](docs/INVESTIGACION.md): currículo, fuentes consultadas, licencias y tipos de problema de examen.
