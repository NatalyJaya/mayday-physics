// Modelo del movimiento circular uniforme (MCU). Funciones puras, sin
// dependencias: las usan las simulaciones, las figuras de los ejercicios y
// los tests que verifican las soluciones del contenido.
//
// Convenio: ángulos en radianes, sentido positivo antihorario, ángulo 0 en
// el semieje X positivo (como en trigonometría). Unidades del SI.

export const TAU = 2 * Math.PI;

// ─── Conversiones ─────────────────────────────────────────────────────────

/** rpm (vueltas por minuto) → rad/s. Una vuelta son 2π rad y un minuto, 60 s. */
export const rpmToRad = (rpm: number) => (rpm * TAU) / 60;

/** rad/s → rpm. */
export const radToRpm = (w: number) => (w * 60) / TAU;

export const degToRad = (deg: number) => (deg * Math.PI) / 180;
export const radToDeg = (rad: number) => (rad * 180) / Math.PI;

/** Vueltas → radianes. */
export const turnsToRad = (n: number) => n * TAU;

/** Radianes → vueltas. */
export const radToTurns = (phi: number) => phi / TAU;

/** km/h → m/s. */
export const kmhToMs = (v: number) => v / 3.6;

// ─── Periodo, frecuencia y velocidad angular ─────────────────────────────

/** Periodo a partir de la velocidad angular: T = 2π/ω. */
export const periodFromOmega = (w: number) => TAU / w;

/** Velocidad angular a partir del periodo: ω = 2π/T. */
export const omegaFromPeriod = (T: number) => TAU / T;

/** Frecuencia a partir de la velocidad angular: f = ω/2π. */
export const freqFromOmega = (w: number) => w / TAU;

/** Velocidad angular a partir de la frecuencia: ω = 2πf. */
export const omegaFromFreq = (f: number) => TAU * f;

// ─── Relación entre lo angular y lo lineal ────────────────────────────────

/** Arco recorrido: s = φ·R (φ en radianes). */
export const arcLength = (phi: number, R: number) => phi * R;

/** Velocidad lineal (rapidez sobre la circunferencia): v = ω·R. */
export const linearSpeed = (w: number, R: number) => w * R;

/** Aceleración normal (centrípeta) a partir de ω: aₙ = ω²·R. */
export const normalAccel = (w: number, R: number) => w * w * R;

/** Aceleración normal a partir de la velocidad lineal: aₙ = v²/R. */
export const normalAccelFromV = (v: number, R: number) => (v * v) / R;

// ─── Ecuación del movimiento ──────────────────────────────────────────────

/** Posición angular en el instante t: φ = φ₀ + ω·t. */
export const angleAt = (phi0: number, w: number, t: number) => phi0 + w * t;

/** Posición cartesiana de un punto de la circunferencia (centro en el origen). */
export function positionAt(R: number, phi: number) {
	return { x: R * Math.cos(phi), y: R * Math.sin(phi) };
}

/** Vector velocidad: tangente a la circunferencia, de módulo ω·R. */
export function velocityAt(R: number, w: number, phi: number) {
	return { vx: -w * R * Math.sin(phi), vy: w * R * Math.cos(phi) };
}

/** Vector aceleración: apunta al centro, de módulo ω²·R. */
export function accelAt(R: number, w: number, phi: number) {
	return { ax: -w * w * R * Math.cos(phi), ay: -w * w * R * Math.sin(phi) };
}

/**
 * Cambio del vector velocidad entre dos posiciones separadas Δφ:
 * los dos vectores miden v, así que |Δv| = 2·v·sen(Δφ/2).
 * Dividido entre Δt = Δφ/ω tiende a v²/R cuando Δt → 0.
 */
export const deltaVMagnitude = (v: number, dphi: number) => 2 * v * Math.sin(Math.abs(dphi) / 2);

/** Aceleración media entre dos instantes separados Δt: |Δv|/Δt. */
export function meanAccel(w: number, R: number, dt: number) {
	const v = linearSpeed(w, R);
	return deltaVMagnitude(v, w * dt) / dt;
}

// ─── Encuentros ───────────────────────────────────────────────────────────

/**
 * Instante del k-ésimo encuentro (k = 1, 2…) de dos móviles en la misma
 * circunferencia. φ₁ = φ₀₁ + ω₁t y φ₂ = φ₀₂ + ω₂t; ω con signo (antihorario +).
 * Se encuentran cuando la diferencia de ángulos es un múltiplo de 2π.
 */
export function meetingTime(w1: number, phi01: number, w2: number, phi02: number, k = 1) {
	const rel = w1 - w2;
	if (Math.abs(rel) < 1e-12) return Number.POSITIVE_INFINITY;
	// Ventaja que el más rápido (en sentido relativo) tiene que recuperar, entre 0 y 2π.
	const gap = (((rel > 0 ? phi02 - phi01 : phi01 - phi02) % TAU) + TAU) % TAU;
	const first = gap < 1e-12 ? TAU : gap;
	return (first + (k - 1) * TAU) / Math.abs(rel);
}

// ─── Transmisión ──────────────────────────────────────────────────────────

/**
 * Correa, cadena o engranajes: los puntos del borde llevan la misma
 * velocidad lineal, ω₁R₁ = ω₂R₂. Devuelve ω₂.
 * (Con engranajes vale igual usando el número de dientes en lugar del radio.)
 */
export const linkedOmega = (w1: number, R1: number, R2: number) => (w1 * R1) / R2;

/** Ruedas en el mismo eje: misma ω; la velocidad lineal es proporcional al radio. */
export const sameAxleSpeed = (w: number, R: number) => w * R;

// ─── Movimiento circular uniformemente acelerado (MCUA) ──────────────────
// La aceleración angular α es constante. Las ecuaciones son las del MRUA
// con magnitudes angulares: ω = ω₀ + αt, φ = φ₀ + ω₀t + ½αt²,
// ω² = ω₀² + 2αΔφ. α < 0 con ω₀ > 0 significa que el giro se frena.

/** Velocidad angular en el instante t: ω = ω₀ + α·t. */
export const omegaAtAccel = (w0: number, alpha: number, t: number) => w0 + alpha * t;

/** Posición angular en el instante t: φ = φ₀ + ω₀·t + ½·α·t². */
export const angleAtAccel = (phi0: number, w0: number, alpha: number, t: number) => phi0 + w0 * t + 0.5 * alpha * t * t;

/** Aceleración angular a partir de dos velocidades angulares y el tiempo: α = Δω/Δt. */
export const alphaFromOmegas = (w0: number, w: number, t: number) => (w - w0) / t;

/** Aceleración angular sin el tiempo: ω² = ω₀² + 2αΔφ → α = (ω² − ω₀²)/(2Δφ). */
export const alphaFromAngle = (w0: number, w: number, dphi: number) => (w * w - w0 * w0) / (2 * dphi);

/** Velocidad angular después de girar Δφ: ω = √(ω₀² + 2αΔφ). */
export const omegaAfterAngle = (w0: number, alpha: number, dphi: number) => Math.sqrt(w0 * w0 + 2 * alpha * dphi);

/** Ángulo girado con la velocidad angular media: Δφ = (ω₀ + ω)/2 · t (área bajo la gráfica ω–t). */
export const angleFromMeanOmega = (w0: number, w: number, t: number) => ((w0 + w) / 2) * t;

/** Tiempo que tarda en pararse un giro que frena (α < 0): t = −ω₀/α. */
export const stopTime = (w0: number, alpha: number) => -w0 / alpha;

/** Ángulo girado hasta pararse (α < 0): Δφ = −ω₀²/(2α). */
export const stopAngle = (w0: number, alpha: number) => (-w0 * w0) / (2 * alpha);

/** Aceleración tangencial: a_t = α·R. Cambia el módulo de la velocidad. */
export const tangentialAccel = (alpha: number, R: number) => alpha * R;

/** Módulo de la aceleración total: a = √(a_t² + aₙ²). */
export const totalAccel = (at: number, an: number) => Math.hypot(at, an);

/** Ángulo (en grados) entre la aceleración total y el radio (la dirección de aₙ): tg θ = |a_t|/aₙ. */
export const accelAngleToRadiusDeg = (at: number, an: number) => (Math.atan2(Math.abs(at), an) * 180) / Math.PI;

/** Menor raíz positiva de a·t² + b·t + c = 0 (Infinity si no hay ninguna). */
export function firstPositiveRoot(a: number, b: number, c: number) {
	if (Math.abs(a) < 1e-14) {
		const t = -c / b;
		return t > 1e-12 ? t : Number.POSITIVE_INFINITY;
	}
	const d = b * b - 4 * a * c;
	if (d < 0) return Number.POSITIVE_INFINITY;
	const r = [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)].filter((t) => t > 1e-12).sort((x, y) => x - y);
	return r[0] ?? Number.POSITIVE_INFINITY;
}

/** Instante en que el móvil ha girado Δφ (con ω₀ y α): ½αt² + ω₀t − Δφ = 0. */
export const timeToSweep = (w0: number, alpha: number, dphi: number) => firstPositiveRoot(0.5 * alpha, w0, -dphi);

/**
 * Encuentro de dos móviles en la misma circunferencia, con ω y α con signo
 * (antihorario +). Instante (t > 0) en que el primero ha girado exactamente
 * `gap` rad más que el segundo: (φ₀₁ − φ₀₂) + Δω₀·t + ½Δα·t² = gap.
 * Para «se juntan» usa gap = 2πk (k voltes de diferència) o 0 si salen separados.
 */
export function meetingTimeAccel(
	m1: { phi0?: number; w0: number; alpha?: number },
	m2: { phi0?: number; w0: number; alpha?: number },
	gap: number,
) {
	const a = 0.5 * ((m1.alpha ?? 0) - (m2.alpha ?? 0));
	const b = m1.w0 - m2.w0;
	const c = (m1.phi0 ?? 0) - (m2.phi0 ?? 0) - gap;
	return firstPositiveRoot(a, b, c);
}
