// Esquemas del contenido educativo. Viven fuera de content.config.ts para
// que los tests puedan validar los archivos YAML con las mismas reglas que
// usa Astro al compilar.
import { z } from 'astro/zod';
import { DIFFICULTY_IDS, LESSON_STAGE_IDS, ORIGIN_IDS, SKILL_IDS } from './taxonomy';

// ─── Temario ──────────────────────────────────────────────────────────────

export const blockSchema = z.object({
	titulo: z.string(),
	lema: z.string(),
	descripcion: z.string(),
	/** nucleo: contenido de 1.º en el currículo vigente; ampliacion: según el centro. */
	nivel: z.enum(['nucleo', 'ampliacion']),
	orden: z.number(),
	icono: z.string(),
	curriculo: z.string(),
});

export const topicBaseSchema = z.object({
	bloque: z.string(),
	titulo: z.string(),
	sigla: z.string().optional(),
	estado: z.enum(['disponible', 'proximamente']),
	orden: z.number(),
	resumen: z.string(),
	/** La idea central del tema en una frase (portada del tema). */
	esencia: z.string().optional(),
	aprenderas: z.array(z.string()).min(1),
	requisitos: z.array(z.string()).default([]),
	/** Portada del tema: frase que introduce los requisitos («Este tema junta…»). */
	antes: z.string().optional(),
	/** Portada del tema: ancla del repaso exprés dentro de la etapa «variables». */
	repaso: z.string().optional(),
	/** Portada del tema: esquema animado que la acompaña. */
	esquema: z.enum(['descomposicion', 'circular', 'acelerado']).optional(),
	/** Portada del tema: mapa rápido «si te preguntan… → condición → te da…». La condición va en LaTeX. */
	mapa: z.array(z.object({ pregunta: z.string(), condicion: z.string(), da: z.string() })).default([]),
});

// ─── Lecciones ────────────────────────────────────────────────────────────

export const lessonBaseSchema = z.object({
	tema: z.string(),
	etapa: z.enum(LESSON_STAGE_IDS),
	titulo: z.string(),
	descripcion: z.string(),
	minutos: z.number().int().positive(),
});

// ─── Fuentes ──────────────────────────────────────────────────────────────

export const sourceSchema = z.object({
	/** alumno: material del alumno · externo: se adapta contenido · referencia: solo se analizan tipologías · curriculo: normativa */
	tipo: z.enum(['alumno', 'externo', 'referencia', 'curriculo']),
	titulo: z.string(),
	autor: z.string(),
	url: z.url().optional(),
	licencia: z.string(),
	licencia_url: z.url().optional(),
	consultado: z.string().optional(),
	uso: z.string(),
});

// ─── Ejercicios ───────────────────────────────────────────────────────────

/** Paso de una resolución. En los ejemplos guiados, `piensa` se muestra antes que el desarrollo. */
const stepSchema = z.object({
	titulo: z.string(),
	piensa: z.string().optional(),
	desarrollo: z.string(),
	porque: z.string().optional(),
});

const trapSchema = z.object({
	valor: z.number(),
	tolerancia: z.number().positive().optional(),
	explicacion: z.string(),
});

const numericFieldSchema = z.object({
	/** Símbolo en LaTeX, p. ej. "t_{vuelo}". */
	simbolo: z.string(),
	etiqueta: z.string(),
	/** Unidad en texto plano, p. ej. "m/s". Vacía si es adimensional. */
	unidad: z.string(),
	valor: z.number(),
	/** Tolerancia relativa (0,02 = 2 %) para aceptar redondeos razonables. */
	tolerancia: z.number().positive().default(0.02),
	/** Tolerancia absoluta mínima: útil cuando el valor correcto es 0 o muy pequeño. */
	tolerancia_abs: z.number().positive().default(0.01),
	/** Respuestas erróneas típicas con una explicación específica. */
	trampas: z.array(trapSchema).default([]),
});

const answerSchema = z.discriminatedUnion('tipo', [
	z.object({ tipo: z.literal('numerica'), campos: z.array(numericFieldSchema).min(1) }),
	z.object({
		tipo: z.literal('opciones'),
		opciones: z
			.array(z.object({ texto: z.string(), correcta: z.boolean().default(false), explicacion: z.string() }))
			.min(2)
			.refine((ops) => ops.filter((o) => o.correcta).length === 1, 'Debe haber exactamente una opción correcta.'),
	}),
	/** Respuesta abierta (ecuaciones, explicaciones): el alumno se autocorrige con la solución. */
	z.object({ tipo: z.literal('abierta'), criterio: z.string().optional() }),
]);

const partSchema = z.object({
	id: z.string(),
	enunciado: z.string(),
	respuesta: answerSchema,
	pistas: z.array(z.string()).default([]),
	pasos: z.array(stepSchema).min(1),
	resultado: z.string(),
});

const markSchema = z.object({
	tipo: z.enum(['muro', 'porteria', 'punto', 'diana', 'persona', 'canasta', 'rampa', 'arbol', 'edificio']),
	x: z.number(),
	altura: z.number().default(0),
	etiqueta: z.string().optional(),
});

/** Dibujo de la situación, generado a partir de los datos (siempre a escala). */
const launchFigureSchema = z.object({
	tipo: z.literal('lanzamiento'),
	v0: z.number(),
	angulo: z.number(),
	h0: z.number().default(0),
	g: z.number().default(9.8),
	/** Altura a la que termina la trayectoria (p. ej., una rampa de llegada). Por defecto, el suelo. */
	llegada: z.number().default(0),
	soporte: z.enum(['ninguno', 'mesa', 'edificio', 'acantilado', 'avion', 'rampa']).default('ninguno'),
	trayectoria: z.boolean().default(true),
	/** Texto de las etiquetas. Si falta, se usa el dato; "" la oculta; "?" para incógnitas. */
	etiquetas: z
		.object({
			v0: z.string().optional(),
			angulo: z.string().optional(),
			h0: z.string().optional(),
			alcance: z.string().optional(),
		})
		.default({}),
	marcas: z.array(markSchema).default([]),
	/** Puntos clave de la trayectoria (en el instante t) con una etiqueta, p. ej. «vᵧ = 0 → altura máxima». */
	claves: z.array(z.object({ t: z.number(), etiqueta: z.string() })).default([]),
	/** Dibuja las componentes v₀ₓ y v₀ᵧ en el punto de salida. */
	componentes: z.boolean().default(false),
	/** Hasta qué x se dibuja la escena (por defecto, un poco más allá del alcance). */
	ancho: z.number().optional(),
	/** Dibuja los ejes X e Y con marcas en metros, con el origen al pie del punto de lanzamiento. */
	ejes: z.boolean().default(false),
});

const graphFigureSchema = z.object({
	tipo: z.literal('grafica'),
	titulo: z.string(),
	x: z.object({ simbolo: z.string(), unidad: z.string(), min: z.number().default(0), max: z.number() }),
	y: z.object({ simbolo: z.string(), unidad: z.string(), min: z.number(), max: z.number() }),
	series: z
		.array(
			z.object({
				etiqueta: z.string(),
				/** Color semántico: x (horizontal), y (vertical), g (aceleración). */
				eje: z.enum(['x', 'y', 'g']),
				puntos: z.array(z.tuple([z.number(), z.number()])).min(2),
			}),
		)
		.min(1),
});

/** Triángulo de velocidades: la velocidad es la hipotenusa y sus componentes, los catetos. */
const triangleFigureSchema = z.object({
	tipo: z.literal('triangulo'),
	titulo: z.string().optional(),
	/** Componentes (m/s) para dibujar a escala; vy negativa = hacia abajo. */
	vx: z.number().positive(),
	vy: z.number(),
	/** Etiquetas; "?" marca una incógnita. */
	etiquetas: z.object({ vx: z.string(), vy: z.string(), v: z.string(), angulo: z.string().optional() }),
});

/**
 * Esquema del método: pasos encadenados, cada uno asociado a un eje (o al tiempo, que los une).
 * En movimiento circular: w (magnitud angular), l (magnitud lineal) y a (aceleración).
 */
const flowFigureSchema = z.object({
	tipo: z.literal('flujo'),
	titulo: z.string().optional(),
	pasos: z
		.array(z.object({ eje: z.enum(['x', 'y', 't', 'v', 'c', 'w', 'l', 'a']), titulo: z.string(), texto: z.string() }))
		.min(2),
});

/** Movimiento circular: una circunferencia con puntos, vectores y el arco recorrido. */
const circularFigureSchema = z.object({
	tipo: z.literal('circular'),
	titulo: z.string().optional(),
	/** Aspecto: disco (macizo), rueda (con radios), pista (anillo), orbita (cuerpo central), reloj (esfera con horas). */
	estilo: z.enum(['disco', 'rueda', 'pista', 'orbita', 'reloj']).default('disco'),
	/** Sentido de giro que se dibuja con una flecha curva. */
	sentido: z.enum(['antihorario', 'horario']).default('antihorario'),
	/** Etiqueta del radio (se dibuja hacia el primer punto); "" lo oculta. */
	radio: z.string().default('R'),
	/** Texto en el centro (p. ej., «Tierra» en una órbita). */
	centro: z.string().optional(),
	/** Texto junto a la flecha de giro (p. ej., «ω = 30 rpm»). */
	giro: z.string().optional(),
	puntos: z
		.array(
			z.object({
				/** Posición angular en grados (0° a la derecha, 90° arriba). */
				angulo: z.number(),
				/** Distancia al centro como fracción del radio dibujado (1 = en el borde). */
				r: z.number().min(0).max(1.2).default(1),
				etiqueta: z.string().optional(),
				/** Dibuja el vector velocidad (tangente) y su etiqueta. */
				v: z.string().optional(),
				/** Dibuja la aceleración normal (hacia el centro) y su etiqueta. */
				a: z.string().optional(),
				/** MCUA: dibuja la aceleración tangencial (en el sentido de v, o al revés si `frena`) y su etiqueta. */
				at: z.string().optional(),
				/** MCUA: el giro se frena, así que a_t apunta en contra de la velocidad. */
				frena: z.boolean().default(false),
				/** MCUA: dibuja la aceleración total (suma de a_t y aₙ) y su etiqueta. */
				atotal: z.string().optional(),
				/** Dibuja el segmento desde el centro (una aguja de reloj, un radio). */
				aguja: z.boolean().default(false),
			}),
		)
		.default([]),
	/** Arco recorrido entre dos ángulos (en grados), con el ángulo y el arco señalados. */
	arco: z.object({ desde: z.number(), hasta: z.number(), angulo: z.string().optional(), longitud: z.string().optional() }).optional(),
});

/** Encuentro de dos móviles en una circunferencia: salidas, ángulos barridos y punto de encuentro. */
const moverSchema = z.object({
	nombre: z.string(),
	/** Velocidad angular con signo (antihorario +); solo importan las proporciones. */
	omega: z.number(),
	/** Posición inicial en grados (0° a la derecha, 90° arriba). */
	phi0: z.number().default(0),
});
const encounterFigureSchema = z.object({
	tipo: z.literal('encuentro'),
	titulo: z.string().optional(),
	a: moverSchema,
	b: moverSchema,
	/** Instante del encuentro, como texto (p. ej. «t = 7,5 s»). */
	tiempo: z.string().optional(),
	/** Condición de encuentro (Markdown/LaTeX). */
	nota: z.string().optional(),
});

/** Transmisión del movimiento: ruedas unidas por correa o cadena, engranajes o un mismo eje. */
const transmissionFigureSchema = z.object({
	tipo: z.literal('transmision'),
	titulo: z.string().optional(),
	ruedas: z
		.array(
			z.object({
				/** Radio (en cualquier unidad, solo importan las proporciones). */
				r: z.number().positive(),
				etiqueta: z.string(),
				/** Texto debajo (p. ej., «ω₂ = ?»). */
				nota: z.string().optional(),
				/** Cómo se une a la rueda anterior (la primera lo ignora). */
				union: z.enum(['correa', 'engranaje', 'eje']).default('correa'),
			}),
		)
		.min(2)
		.max(3),
});

export const figureSchema = z.discriminatedUnion('tipo', [
	launchFigureSchema,
	graphFigureSchema,
	triangleFigureSchema,
	flowFigureSchema,
	circularFigureSchema,
	transmissionFigureSchema,
	encounterFigureSchema,
]);

export const exerciseBaseSchema = z
	.object({
		titulo: z.string(),
		tema: z.string(),
		/** ejemplo: se resuelve en la etapa «Aplica» · practica: aparece en «Practica». */
		rol: z.enum(['ejemplo', 'practica']).default('practica'),
		orden: z.number(),
		procedencia: z.enum(ORIGIN_IDS),
		fuente: z.string().optional(),
		nota_fuente: z.string().optional(),
		/** Fuentes cuyas tipologías inspiraron un ejercicio original (sin copiar su texto). */
		inspirado_en: z.array(z.string()).default([]),
		dificultad: z.enum(DIFFICULTY_IDS),
		habilidades: z.array(z.enum(SKILL_IDS)).min(1),
		resumen: z.string(),
		enunciado: z.string(),
		figura: figureSchema.optional(),
		datos: z.array(z.object({ simbolo: z.string(), valor: z.string(), significado: z.string() })).default([]),
		incognitas: z.array(z.string()).default([]),
		interpretacion: z.string().optional(),
		conceptos: z.array(z.string()).default([]),
		apartados: z.array(partSchema).min(1),
		errores: z.array(z.object({ error: z.string(), explicacion: z.string() })).default([]),
		alternativas: z.array(z.object({ titulo: z.string(), desarrollo: z.string() })).default([]),
		/** Colección (hoja de clase, examen…) a la que pertenece, para encontrarlo fácilmente. */
		coleccion: z.string().optional(),
		/** Si es una variante de otro ejercicio: el nombre de archivo del original. */
		variante_de: z.string().optional(),
		/** Explicación visual del problema: viñetas con dibujo y texto. */
		visual: z
			.array(z.object({ titulo: z.string(), texto: z.string().optional(), figura: figureSchema.optional() }))
			.default([]),
		/** Representación gráfica en un desplegable (para ejercicios cuyo enunciado original no trae dibujo). */
		representacion: z
			.object({ titulo: z.string().default('Representació gràfica del moviment'), texto: z.string().optional(), figura: figureSchema })
			.optional(),
		/**
		 * Parámetros para abrir la situación en el laboratorio del tema:
		 * lanzamientos (v0, angulo, h0, g), movimiento circular (radio en m, omega en rad/s)
		 * o MCUA (además, alfa en rad/s²; omega es la velocidad angular inicial).
		 */
		laboratorio: z
			.union([
				z.object({ radio: z.number().positive(), omega: z.number(), alfa: z.number() }),
				z.object({ v0: z.number(), angulo: z.number(), h0: z.number().default(0), g: z.number().default(9.8) }),
				z.object({ radio: z.number().positive(), omega: z.number() }),
			])
			.optional(),
	})
	.superRefine((ex, ctx) => {
		if (ex.procedencia !== 'original' && !ex.fuente) {
			ctx.addIssue({ code: 'custom', path: ['fuente'], message: 'Los ejercicios del alumno o externos deben indicar su fuente.' });
		}
		const ids = ex.apartados.map((p) => p.id);
		if (new Set(ids).size !== ids.length) {
			ctx.addIssue({ code: 'custom', path: ['apartados'], message: 'Los identificadores de los apartados deben ser únicos.' });
		}
	});

export type Exercise = z.infer<typeof exerciseBaseSchema>;
export type ExercisePart = Exercise['apartados'][number];
export type Answer = ExercisePart['respuesta'];
export type NumericField = Extract<Answer, { tipo: 'numerica' }>['campos'][number];
export type Figure = z.infer<typeof figureSchema>;
export type LaunchFigure = Extract<Figure, { tipo: 'lanzamiento' }>;
export type GraphFigure = Extract<Figure, { tipo: 'grafica' }>;
export type TriangleFigure = Extract<Figure, { tipo: 'triangulo' }>;
export type FlowFigure = Extract<Figure, { tipo: 'flujo' }>;
export type CircularFigure = Extract<Figure, { tipo: 'circular' }>;
export type TransmissionFigure = Extract<Figure, { tipo: 'transmision' }>;
export type LabParams = NonNullable<Exercise['laboratorio']>;

export const collectionSchema = z.object({
	/** clase: hoja de clase con variantes · examen: examen de práctica · repaso: hoja de ejercicios «Review» (tal cual, con sus resultados). */
	tipo: z.enum(['clase', 'examen', 'repaso']).default('clase'),
	titulo: z.string(),
	/** Nombre corto para la etiqueta. */
	corto: z.string(),
	tema: z.string(),
	fecha: z.string(),
	descripcion: z.string(),
	fuente: z.string().optional(),
	/** Ejercicios principales de la colección, en orden (nombres de archivo). Sus variantes se agrupan debajo. */
	principales: z.array(z.string()).min(1),
	/** Exámenes: duración orientativa en minutos. */
	minutos: z.number().int().positive().optional(),
	/** Exámenes: colección de la que parten (p. ej., la hoja de clase cuyos problemas amplían). */
	basada_en: z.string().optional(),
	/** Exámenes: instrucciones que se muestran antes de empezar. */
	instrucciones: z.array(z.string()).default([]),
});
