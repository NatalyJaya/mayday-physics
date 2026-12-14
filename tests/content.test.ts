// Comprueba el contenido educativo:
//  1. Todos los archivos cumplen el esquema y sus referencias existen.
//  2. Cada respuesta numérica coincide con lo que calcula el modelo físico
//     (src/lib/physics/projectile.ts y circular.ts), de forma independiente al YAML.
//  3. Ninguna «trampa» coincide con la respuesta correcta.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { exerciseBaseSchema, sourceSchema, type Exercise } from '../src/lib/schemas';
import * as P from '../src/lib/physics/projectile';
import * as C from '../src/lib/physics/circular';

const ROOT = join(import.meta.dirname, '..', 'src', 'content');
const read = (p: string) => parse(readFileSync(join(ROOT, p), 'utf8'));

const sources = read('fuentes.yaml') as { id: string; tipo: string }[];
const collections = read('colecciones.yaml') as { id: string; principales: string[] }[];
const topics = read('temario/temas.yaml') as { id: string }[];
const sourceIds = new Set(sources.map((s) => s.id));
const topicIds = new Set(topics.map((t) => t.id));

const exercises: { slug: string; ex: Exercise }[] = [];
for (const topic of readdirSync(join(ROOT, 'ejercicios'))) {
	for (const file of readdirSync(join(ROOT, 'ejercicios', topic)).filter((f) => f.endsWith('.yaml'))) {
		const raw = read(join('ejercicios', topic, file));
		const res = exerciseBaseSchema.safeParse(raw);
		if (!res.success) throw new Error(`${topic}/${file}: ${res.error.message}`);
		exercises.push({ slug: `${topic}/${file.replace(/\.yaml$/, '')}`, ex: res.data });
	}
}

// ─── Respuestas esperadas, calculadas con el modelo ───────────────────────
// Para cada ejercicio, los valores de todos los campos numéricos en orden
// (apartado por apartado). Si cambias un enunciado, actualiza su entrada.
const deg = (r: number) => (r * 180) / Math.PI;
const mp = 'movimiento-parabolico';
const mc = 'movimiento-circular';
const mca = 'movimiento-circular-acelerado';
const expected: Record<string, number[]> = {
	[`${mp}/ventana-20m`]: (() => {
		const l = { v0: 15, angleDeg: 0, h0: 20 };
		const i = P.impact(l);
		return [P.flightTime(l), P.range(l), i.vy, i.speed, i.angleBelowDeg];
	})(),
	[`${mp}/problema-1-oblicuo`]: (() => {
		const l = { v0: 8.5, angleDeg: 40 };
		const v = P.velocityAt(l, 0.75);
		return [P.flightTime(l), P.range(l), P.maxHeight(l), P.positionAt(l, 0.75).y, v.vx, v.vy, v.speed];
	})(),
	[`${mp}/chorro-ventana`]: (() => {
		const l = { v0: 20, angleDeg: 40, h0: 15 };
		const i = P.impact(l);
		return [P.flightTime(l), P.range(l), i.vx, i.vy, i.speed];
	})(),
	[`${mp}/ejercicio-11-componentes`]: [Math.sqrt(32 ** 2 - 20 ** 2), deg(Math.acos(20 / 32))],
	[`${mp}/canica-mesa`]: (() => {
		const l = { v0: 1.5, angleDeg: 0, h0: 0.8 };
		return [P.flightTime(l), P.range(l)];
	})(),
	[`${mp}/descomposicion-chut`]: [P.components(18, 35).vx, P.components(18, 35).vy],
	[`${mp}/paquete-avion`]: (() => {
		const v = 360 / 3.6;
		const l = { v0: v, angleDeg: 0, h0: 500 };
		const i = P.impact(l);
		return [v, P.flightTime(l), P.range(l), i.vy, i.speed, i.angleBelowDeg];
	})(),
	[`${mp}/angulos-complementarios`]: [30, 60]
		.map((a) => P.range({ v0: 20, angleDeg: a }))
		.concat([30, 60].map((a) => P.flightTime({ v0: 20, angleDeg: a }))),
	[`${mp}/grafica-velocidades`]: (() => {
		const vx = 8,
			vy = 14.7;
		const l = { v0: Math.hypot(vx, vy), angleDeg: deg(Math.atan2(vy, vx)) };
		return [vx, vy, P.apex(l).t, P.flightTime(l), l.v0, l.angleDeg, P.maxHeight(l), P.range(l)];
	})(),
	[`${mp}/tierra-luna`]: [P.range({ v0: 10, angleDeg: 45 }), P.range({ v0: 10, angleDeg: 45, g: 1.62 })],
	[`${mp}/posicion-instante`]: (() => {
		const l = { v0: 25, angleDeg: 53 };
		return [1, 3].flatMap((t) => [P.positionAt(l, t).x, P.positionAt(l, t).y, P.velocityAt(l, t).vy]);
	})(),
	[`${mp}/acantilado`]: (() => {
		const l = { v0: 20, angleDeg: 30, h0: 45 };
		const i = P.impact(l);
		return [P.maxHeight(l), P.flightTime(l), P.range(l), i.vy, i.speed, i.angleBelowDeg];
	})(),
	[`${mp}/arquero-angulo`]: (() => {
		const [a1, a2] = P.anglesForLevelRange(40, 70);
		return [a1, a2, P.flightTime({ v0: 40, angleDeg: a1 }), P.flightTime({ v0: 40, angleDeg: a2 })];
	})(),
	[`${mp}/tiro-libre`]: (() => {
		const l = { v0: 22, angleDeg: 17 };
		const vx = P.components(22, 17).vx;
		return [9.15 / vx, P.heightAtX(l, 9.15), 20 / vx, P.heightAtX(l, 20), P.velocityAt(l, 20 / vx).vy];
	})(),
	[`${mp}/canasta`]: (() => {
		const v0 = P.speedToReach(52, 4.2, 3.05 - 2.1)!;
		const l = { v0, angleDeg: 52, h0: 2.1 };
		const t = 4.2 / P.components(v0, 52).vx;
		return [v0, t, P.velocityAt(l, t).vy, P.maxHeight(l)];
	})(),
	// ─── Hoja cooperativa del 28/10 ───
	[`${mp}/saltador-longitud`]: (() => {
		const l = { v0: 9.5, angleDeg: 20 };
		return [P.flightTime(l), P.range(l), P.maxHeight(l)];
	})(),
	[`${mp}/saltador-v1-marca`]: (() => {
		const l = { v0: 10, angleDeg: 22 };
		return [P.flightTime(l), P.range(l), P.maxHeight(l)];
	})(),
	[`${mp}/saltador-v2-45-grados`]: [P.range({ v0: 9.5, angleDeg: 45 }), P.maxHeight({ v0: 9.5, angleDeg: 45 })],
	[`${mp}/saltador-v3-velocidad`]: (() => {
		const v0 = Math.sqrt((7.2 * 9.8) / Math.sin((40 * Math.PI) / 180));
		return [P.flightTime({ v0, angleDeg: 20 }), v0];
	})(),
	[`${mp}/bola-mesa`]: (() => {
		const vy = -Math.sqrt(4.2 ** 2 - 1.8 ** 2);
		const t = -vy / 9.8;
		const h = 4.9 * t * t;
		const l = { v0: 1.8, angleDeg: 0, h0: h };
		return [P.impact(l).vy, P.impact(l).angleBelowDeg, P.flightTime(l), h, P.range(l)];
	})(),
	[`${mp}/mesa-v4-canica`]: (() => {
		const l = { v0: 2.5, angleDeg: 0, h0: 0.9 };
		const i = P.impact(l);
		return [P.flightTime(l), P.range(l), i.vy, i.speed, i.angleBelowDeg];
	})(),
	[`${mp}/mesa-v5-velocidad-final`]: (() => {
		const vy = -Math.sqrt(5 ** 2 - 2 ** 2);
		const h = 4.9 * (vy / 9.8) ** 2;
		const l = { v0: 2, angleDeg: 0, h0: h };
		return [P.impact(l).vy, P.impact(l).angleBelowDeg, h, P.range(l)];
	})(),
	[`${mp}/mesa-v6-acantilado`]: (() => {
		const t = P.flightTime({ v0: 0, angleDeg: 0, h0: 45 });
		return [t, 30 / t];
	})(),
	[`${mp}/moto-rampas`]: (() => {
		const v0 = Math.sqrt((36 * 9.8) / Math.sin((42 * Math.PI) / 180));
		const l = { v0, angleDeg: 21, h0: 3.75 };
		const t = P.timesAtHeight(l, 3.75).at(-1)!;
		expect(P.positionAt(l, t).x).toBeCloseTo(36, 6);
		return [t, v0, v0 * 3.6, P.maxHeight(l)];
	})(),
	[`${mp}/moto-v7-rampas`]: (() => {
		const v0 = Math.sqrt((30 * 9.8) / Math.sin((50 * Math.PI) / 180));
		const l = { v0, angleDeg: 25, h0: 4 };
		const t = P.timesAtHeight(l, 4).at(-1)!;
		expect(P.positionAt(l, t).x).toBeCloseTo(30, 6);
		return [t, v0, v0 * 3.6, P.maxHeight(l)];
	})(),
	[`${mp}/moto-v8-distancia`]: (() => {
		const l = { v0: 90 / 3.6, angleDeg: 18, h0: 3 };
		const t = P.timesAtHeight(l, 3).at(-1)!;
		return [90 / 3.6, t, P.positionAt(l, t).x, P.maxHeight(l)];
	})(),
	[`${mp}/moto-v9-alturas-distintas`]: (() => {
		const l = { v0: 20, angleDeg: 20, h0: 3 };
		return [P.flightTime(l), P.range(l), P.maxHeight(l)];
	})(),
	// ─── Exámenes de práctica (basados en la hoja del 28/10) ───
	[`${mp}/examen-a1-mesa-angulo`]: (() => {
		const t = Math.sqrt((1.2 * Math.tan(P.toRad(60))) / 9.8);
		const l = { v0: 1.2 / t, angleDeg: 0, h0: 4.9 * t * t };
		const i = P.impact(l);
		expect(P.flightTime(l)).toBeCloseTo(t, 9);
		expect(P.range(l)).toBeCloseTo(1.2, 9);
		expect(i.angleBelowDeg).toBeCloseTo(60, 9);
		return [t, l.v0, l.h0, i.speed];
	})(),
	[`${mp}/examen-a2-moto-desnivel`]: (() => {
		const a = P.toRad(20);
		const t = Math.sqrt((5 - 2 + 40 * Math.tan(a)) / 4.9);
		const l = { v0: 40 / (Math.cos(a) * t), angleDeg: 20, h0: 5 };
		expect(P.timesAtHeight(l, 2).at(-1)!).toBeCloseTo(t, 9);
		const v = P.velocityAt(l, t);
		return [t, l.v0, l.v0 * 3.6, P.maxHeight(l), v.vy, v.speed, deg(Math.atan(-v.vy / v.vx))];
	})(),
	[`${mp}/examen-a3-mesa-caja`]: (() => {
		const t = P.timesAtHeight({ v0: 1, angleDeg: 0, h0: 1 }, 0.35).at(-1)!;
		const l = { v0: 1.5, angleDeg: 0, h0: 1 };
		return [t, 0.6 / t, 1.0 / t, 0.6 / 1.5, P.heightAtX(l, 0.6)];
	})(),
	[`${mp}/examen-b1-mesa-ultimo-tramo`]: (() => {
		const t = (0.45 + 4.9 * 0.01) / (4.9 * 0.2);
		const l = { v0: 2, angleDeg: 0, h0: 4.9 * t * t };
		expect(P.positionAt(l, t - 0.1).y).toBeCloseTo(0.45, 9);
		const i = P.impact(l);
		return [t, l.h0, P.range(l), i.vy, i.speed, i.angleBelowDeg];
	})(),
	[`${mp}/examen-b2-moto-margen`]: (() => {
		const l = { v0: 20, angleDeg: 30, h0: 2.5 };
		const t = P.timesAtHeight(l, 2.5).at(-1)!;
		const vmin = P.speedToReach(30, 30, 0)!;
		const vmax = P.speedToReach(30, 38, 0)!;
		return [20, t, P.positionAt(l, t).x, vmin, vmin * 3.6, vmax, vmax * 3.6, P.maxHeight(l)];
	})(),
	[`${mp}/examen-b3-moto-dos-angulos`]: (() => {
		const [a1, a2] = P.anglesForLevelRange(25, 50);
		const l1 = { v0: 25, angleDeg: a1, h0: 3 },
			l2 = { v0: 25, angleDeg: a2, h0: 3 };
		const T = (l: P.Launch) => P.timesAtHeight(l, 3).at(-1)!;
		expect(P.positionAt(l1, T(l1)).x).toBeCloseTo(50, 9);
		expect(P.positionAt(l2, T(l2)).x).toBeCloseTo(50, 9);
		return [a1, a2, T(l1), T(l2), P.maxHeight(l1), P.maxHeight(l2)];
	})(),
	[`${mp}/examen-c1-mesa-45-grados`]: (() => {
		const t1 = Math.sqrt(0.2 / 4.9);
		const l = { v0: 9.8 * t1, angleDeg: 0, h0: 1.25 };
		const v1 = P.velocityAt(l, t1);
		expect(-v1.vy / v1.vx).toBeCloseTo(1, 9);
		const i = P.impact(l);
		return [t1, l.v0, P.flightTime(l), P.range(l), i.vy, i.speed, i.angleBelowDeg];
	})(),
	[`${mp}/examen-c2-moto-cartel`]: (() => {
		const a = P.toRad(30);
		const t = Math.sqrt((4 - 5.5 + 25 * Math.tan(a)) / 4.9);
		const l = { v0: 25 / (Math.cos(a) * t), angleDeg: 30, h0: 4 };
		expect(P.timesAtHeight(l, 5.5).at(-1)!).toBeCloseTo(t, 9);
		const tc = 12.5 / P.components(l.v0, 30).vx;
		return [t, l.v0, l.v0 * 3.6, tc, P.heightAtX(l, 12.5), P.velocityAt(l, t).vy];
	})(),
	[`${mp}/examen-c3-mesa-doble-velocidad`]: (() => {
		const t = P.flightTime({ v0: 0, angleDeg: 0, h0: 0.9 });
		const v0 = (9.8 * t) / Math.sqrt(3);
		const l = { v0, angleDeg: 0, h0: 0.9 };
		const i = P.impact(l);
		expect(i.speed).toBeCloseTo(2 * v0, 9);
		return [t, i.vy, v0, i.speed, P.range(l), i.angleBelowDeg];
	})(),
	// ─── Review: hoja del INS Joan Oró (g = 10 m/s², salvo el ejercicio 6) ───
	[`${mp}/review-1-avion-coche`]: (() => {
		const t = P.flightTime({ v0: 720 / 3.6, angleDeg: 0, h0: 200, g: 10 });
		return [t, (200 - 108 / 3.6) * t, (200 + 108 / 3.6) * t];
	})(),
	[`${mp}/review-2-cingle`]: (() => {
		const l = { v0: 40, angleDeg: 0, h0: 300, g: 10 };
		return [P.flightTime(l), P.range(l)];
	})(),
	[`${mp}/review-3-proyectil-60`]: (() => {
		const l = { v0: 100, angleDeg: 60, g: 10 };
		const p = P.positionAt(l, 2),
			v = P.velocityAt(l, 2);
		return [P.range(l), P.maxHeight(l), p.x, p.y, v.vx, v.vy, -10];
	})(),
	[`${mp}/review-4-pelota-arbol`]: (() => {
		const l = { v0: 16, angleDeg: 60, g: 10 };
		const t = 20 / P.components(16, 60).vx;
		expect(P.heightAtX(l, 20)).toBeLessThan(4);
		expect(P.velocityAt(l, t).vy).toBeLessThan(0);
		return [t, P.heightAtX(l, 20)];
	})(),
	[`${mp}/review-5-edificio-terrado`]: (() => {
		const l = { v0: 20, angleDeg: 45, g: 10 };
		const t = P.timesAtHeight(l, 8).at(-1)!;
		return [22 / P.components(20, 45).vx, P.heightAtX(l, 22), t, P.positionAt(l, t).x];
	})(),
	[`${mp}/review-6-rampa`]: (() => {
		const v = Math.sqrt(8 ** 2 - 2 * 6 * 4);
		const a = deg(Math.asin(2 / 4));
		const l = { v0: v, angleDeg: a, h0: 2 };
		return [v, a, P.maxHeight(l), P.flightTime(l), P.range(l)];
	})(),
	[`${mp}/review-7-pau-penya-segat`]: (() => {
		const l = { v0: 100, angleDeg: 30, h0: 120, g: 10 };
		return [P.components(100, 30).vx, P.timesAtHeight(l, 80).at(-1)!];
	})(),
	[`${mp}/pase-carrera`]: (() => {
		const l = { v0: 15, angleDeg: 45 };
		const T = P.flightTime(l),
			R = P.range(l);
		const v = (35 - R) / T;
		return [T, R, v, v * 3.6, (35 - R) / (T - 0.5)];
	})(),
	// ─── Movimiento circular uniforme ───
	[`${mc}/aerogenerador`]: (() => {
		const w = C.rpmToRad(15);
		return [w, C.periodFromOmega(w), C.freqFromOmega(w), C.linearSpeed(w, 45), C.linearSpeed(w, 45) * 3.6, C.normalAccel(w, 45), C.normalAccel(w, 45) / 9.8];
	})(),
	[`${mc}/bicicleta-marchas`]: (() => {
		const wp = C.rpmToRad(60);
		const wr = (z: number) => (wp * 44) / z; // cadena: ω·z se conserva; la rueda comparte eje con el piñón
		return [wp, wr(11), C.linearSpeed(wr(11), 0.34), C.linearSpeed(wr(11), 0.34) * 3.6, C.linearSpeed(wr(22), 0.34) * 3.6];
	})(),
	[`${mc}/agujas-reloj`]: (() => {
		const wm = C.omegaFromPeriod(3600),
			wh = C.omegaFromPeriod(43200);
		return [wm, wh, C.meetingTime(wm, 0, wh, 0) / 60];
	})(),
	// Práctica · básico
	[`${mc}/ventilador`]: (() => {
		const w = C.rpmToRad(1200);
		return [w, C.freqFromOmega(w), C.periodFromOmega(w), C.linearSpeed(w, 0.25)];
	})(),
	[`${mc}/radianes-conversion`]: [C.degToRad(270), C.turnsToRad(5), C.radToDeg(2.5), C.arcLength(2.5, 0.4), C.arcLength(2.5, 0.8)],
	[`${mc}/noria-periodo`]: (() => {
		const T = 360 / 3,
			w = C.omegaFromPeriod(T);
		return [T, 1 / T, w, C.linearSpeed(w, 20)];
	})(),
	[`${mc}/tiovivo-caballos`]: (() => {
		const w = C.omegaFromPeriod(8);
		return [w, C.linearSpeed(w, 4), C.linearSpeed(w, 2)];
	})(),
	[`${mc}/tierra-rotacion`]: (() => {
		const w = C.omegaFromPeriod(86400);
		return [w, C.linearSpeed(w, 6.37e6), C.linearSpeed(w, 6.37e6) * 3.6];
	})(),
	[`${mc}/pista-atletismo`]: (() => {
		const w = 5 / 50,
			phi = C.angleAt(0, w, 20);
		return [w, C.periodFromOmega(w), phi, C.radToDeg(phi), C.arcLength(phi, 50)];
	})(),
	// Práctica · intermedio
	[`${mc}/lavadora-centrifugado`]: (() => {
		const w = C.rpmToRad(1200);
		return [w, C.linearSpeed(w, 0.25), C.normalAccel(w, 0.25), C.normalAccel(w, 0.25) / 9.8];
	})(),
	[`${mc}/coche-rotonda`]: (() => {
		const v = C.kmhToMs(54),
			w = v / 25;
		return [v, w, C.periodFromOmega(w), C.normalAccelFromV(v, 25)];
	})(),
	[`${mc}/rueda-coche`]: (() => {
		const w = C.kmhToMs(90) / 0.32;
		return [w, C.radToRpm(w), C.radToTurns(1000 / 0.32)];
	})(),
	[`${mc}/dos-puntos-disco`]: (() => {
		const w = 4.5 / 0.3;
		return [w, C.radToRpm(w), C.linearSpeed(w, 0.1), C.normalAccel(w, 0.3), C.normalAccel(w, 0.1)];
	})(),
	[`${mc}/estacion-espacial`]: (() => {
		const r = (6370 + 420) * 1e3,
			w = C.omegaFromPeriod(92.7 * 60),
			v = C.linearSpeed(w, r);
		return [r, v, C.normalAccelFromV(v, r), C.normalAccelFromV(v, r) / 9.8];
	})(),
	[`${mc}/grafica-angulo`]: (() => {
		const w = (6 - 1) / 10;
		return [w, 1, C.periodFromOmega(w), C.linearSpeed(w, 0.8), C.normalAccel(w, 0.8)];
	})(),
	[`${mc}/polea-correa`]: (() => {
		const w1 = C.rpmToRad(1500),
			w2 = C.linkedOmega(w1, 0.04, 0.12);
		return [w1, C.linearSpeed(w1, 0.04), w2, C.radToRpm(w2)];
	})(),
	// Práctica · avanzado
	[`${mc}/ciclistas-pista`]: (() => {
		const R = 400 / C.TAU,
			wA = C.kmhToMs(36) / R,
			wB = C.kmhToMs(30) / R,
			t = C.meetingTime(wA, 0, wB, 0);
		return [R, wA, wB, t, C.kmhToMs(36) * t, C.meetingTime(wA, 0, -wB, 0)];
	})(),
	[`${mc}/bicicleta-cadencia`]: (() => {
		const wr = C.kmhToMs(36) / 0.35,
			plato = (zp: number) => (wr * zp) / 48;
		return [wr, plato(16), C.radToRpm(plato(16)), C.radToRpm(plato(12))];
	})(),
	[`${mc}/correa-tambor`]: (() => {
		const w1 = C.rpmToRad(1440),
			w2 = C.linkedOmega(w1, 0.05, 0.18);
		return [w1, C.linearSpeed(w1, 0.05), w2, C.radToRpm(w2), C.linearSpeed(w2, 0.3)];
	})(),
	[`${mc}/tierra-latitud`]: (() => {
		const w = C.omegaFromPeriod(86400),
			r = 6.37e6 * Math.cos(C.degToRad(41.4));
		return [r, C.linearSpeed(w, r), C.linearSpeed(w, r) * 3.6, C.normalAccel(w, r), C.normalAccel(w, 6.37e6)];
	})(),
	[`${mc}/luna-orbita`]: (() => {
		const T = 27.3 * 86400,
			r = 3.84e8,
			v = C.linearSpeed(C.omegaFromPeriod(T), r);
		return [T, v, C.normalAccelFromV(v, r), 9.8 / C.normalAccelFromV(v, r)];
	})(),
	[`${mc}/media-vuelta-velocidad-media`]: (() => {
		const w = C.omegaFromPeriod(20),
			v = C.linearSpeed(w, 10);
		return [C.arcLength(Math.PI, 10), C.arcLength(Math.PI, 10) / 10, 20, 20 / 10, C.deltaVMagnitude(v, Math.PI), C.meanAccel(w, 10, 10), C.normalAccel(w, 10)];
	})(),
	// Exámenes de práctica de MCU
	[`${mc}/examen-1-disco-duro`]: (() => {
		const w = C.rpmToRad(7200),
			ve = C.linearSpeed(w, 0.045);
		return [w, C.periodFromOmega(w), ve, C.linearSpeed(w, 0.015), C.normalAccel(w, 0.045), C.normalAccel(w, 0.045) / 9.8, 1000 / ve];
	})(),
	[`${mc}/examen-2-centrifugadora`]: (() => {
		const w = Math.sqrt((2000 * 9.8) / 0.1);
		return [w, C.radToRpm(w), C.linearSpeed(w, 0.1), C.radToTurns(w * 300), C.normalAccel(w, 0.15) / 9.8];
	})(),
	[`${mc}/examen-3-trenes-maqueta`]: (() => {
		const wA = C.omegaFromPeriod(12),
			wB = C.omegaFromPeriod(20),
			t = C.meetingTime(wA, 0, wB, Math.PI / 2),
			phi = C.angleAt(0, wA, t);
		return [wA, wB, C.linearSpeed(wA, 1.5), C.linearSpeed(wB, 1.5), t, phi, C.radToDeg(phi), C.arcLength(phi, 1.5), C.meetingTime(wA, 0, -wB, Math.PI / 2)];
	})(),
	[`${mc}/examen-4-geoestacionario`]: (() => {
		const w = C.omegaFromPeriod(86164),
			r = 42164e3;
		return [w, 42164 - 6370, C.linearSpeed(w, r) / 1000, C.normalAccel(w, r)];
	})(),
	[`${mc}/review-4-moviles-sentidos-opuestos`]: (() => {
		const w1 = C.omegaFromPeriod(2 * 3600 + 4 * 60),
			w2 = 0.1134 / 60,
			t = C.meetingTime(w1, 0, -w2, 0);
		return [w1, w2, t, w1 * t, w2 * t];
	})(),
	[`${mc}/review-4-v1-encuentro-facil`]: (() => {
		const wA = C.omegaFromPeriod(20),
			wB = C.omegaFromPeriod(30),
			t = C.meetingTime(wA, 0, -wB, 0);
		return [wA, wB, t, wA * t, wB * t];
	})(),
	[`${mc}/review-4-v2-encuentro-dificil`]: (() => {
		const wA = C.omegaFromPeriod(180),
			wB = 2 / 30,
			phiA0 = C.angleAt(0, wA, 30),
			// Desde que sale B (t = 30 s): A en φ = π/3 y B en 0, en sentido contrario.
			t1 = 30 + C.meetingTime(wA, phiA0, -wB, 0),
			t2 = 30 + C.meetingTime(wA, phiA0, -wB, 0, 2);
		return [wA, wB, phiA0, t1, wA * t1, C.arcLength(wA * t1, 30), t2];
	})(),
	[`${mc}/examen-5-rotonda-diseno`]: (() => {
		const v = Math.sqrt(4.9 * 30);
		return [v, v * 3.6, C.periodFromOmega(v / 30), C.kmhToMs(72) ** 2 / 4.9];
	})(),
	// ─── MCUA ───
	[`${mca}/ventilador-arrenca`]: (() => {
		const w = C.rpmToRad(1200),
			al = C.alphaFromOmegas(0, w, 4),
			R = 0.2,
			an = C.normalAccel(w, R),
			at = C.tangentialAccel(al, R);
		// aₜ = aₙ ⇒ α = (αt)² ⇒ t = 1/√α
		return [al, C.radToTurns(C.angleFromMeanOmega(0, w, 4)), C.linearSpeed(w, R), at, an, C.totalAccel(at, an), 1 / Math.sqrt(al)];
	})(),
	[`${mca}/rentadora-frena`]: (() => {
		const w0 = C.rpmToRad(1200),
			al = C.alphaFromAngle(w0, 0, C.turnsToRad(50)),
			w2 = C.omegaAtAccel(w0, al, 2),
			at = C.tangentialAccel(al, 0.25),
			an = C.normalAccel(w2, 0.25);
		return [al, C.stopTime(w0, al), w2, at, an, C.totalAccel(at, an)];
	})(),
	[`${mca}/sinia-arrenca`]: (() => {
		const R = 20,
			w = 3 / R,
			al = C.alphaFromOmegas(0, w, 30),
			at = C.tangentialAccel(al, R),
			an = C.normalAccel(C.omegaAtAccel(0, al, 10), R),
			phi30 = C.angleAtAccel(0, 0, al, 30);
		return [w, al, at, an, C.totalAccel(at, an), C.accelAngleToRadiusDeg(at, an), 30 + (C.TAU - phi30) / w];
	})(),
	[`${mca}/motor-canvi-regim`]: (() => {
		const w0 = C.rpmToRad(600),
			w = C.rpmToRad(1800);
		return [w0, w, C.alphaFromOmegas(w0, w, 8), C.radToTurns(C.angleFromMeanOmega(w0, w, 8))];
	})(),
	[`${mca}/roda-bici-frena`]: (() => {
		const al = C.alphaFromOmegas(20, 0, 10),
			dphi = C.angleFromMeanOmega(20, 0, 10);
		return [al, C.radToTurns(dphi), C.arcLength(dphi, 0.35), C.omegaAtAccel(20, al, 4)];
	})(),
	[`${mca}/equacio-moviment`]: (() => {
		const w5 = C.omegaAtAccel(4, 3, 5),
			dphi = C.angleAtAccel(0, 4, 3, 5);
		return [2, 4, 3, w5, dphi, C.radToTurns(dphi), C.tangentialAccel(3, 0.5), C.normalAccel(w5, 0.5)];
	})(),
	[`${mca}/tocadiscs`]: (() => {
		const w = C.rpmToRad(45),
			al = C.alphaFromOmegas(0, w, 2);
		return [w, al, C.radToTurns(C.angleFromMeanOmega(0, w, 2)), C.tangentialAccel(al, 0.15), C.linearSpeed(w, 0.15)];
	})(),
	[`${mca}/grafica-omega-fases`]: (() => {
		const dphi = C.angleFromMeanOmega(2, 10, 4) + 10 * 4 + C.angleFromMeanOmega(10, 0, 2);
		return [C.alphaFromOmegas(2, 10, 4), C.alphaFromOmegas(10, 0, 2), dphi, C.radToTurns(dphi)];
	})(),
	[`${mca}/helice-frena-voltes`]: (() => {
		const w0 = C.rpmToRad(600),
			al = C.alphaFromAngle(w0, 0, C.turnsToRad(150)),
			at = C.tangentialAccel(al, 0.4),
			an = C.normalAccel(C.omegaAtAccel(w0, al, 10), 0.4);
		return [al, C.stopTime(w0, al), at, an, C.totalAccel(at, an)];
	})(),
	[`${mca}/disc-instant-an`]: (() => {
		const t = 60 / 4;
		return [t, C.radToTurns(C.angleAtAccel(0, 0, 4, t)), Math.sqrt(800 / 0.5) / 4];
	})(),
	[`${mca}/politja-galleda`]: (() => {
		const al = 2 / 0.1,
			w = C.omegaAtAccel(0, al, 3);
		return [al, C.linearSpeed(w, 0.1), w, 0.5 * 2 * 9, C.radToTurns(C.angleAtAccel(0, 0, al, 3))];
	})(),
	[`${mca}/motor-tres-fases`]: (() => {
		const w = C.rpmToRad(3000),
			p1 = C.angleFromMeanOmega(0, w, 10),
			p2 = w * 20,
			p3 = C.angleFromMeanOmega(w, 0, 5);
		return [C.alphaFromOmegas(0, w, 10), C.alphaFromOmegas(w, 0, 5), C.radToTurns(p1), C.radToTurns(p2), C.radToTurns(p3), C.radToTurns(p1 + p2 + p3), C.radToRpm((p1 + p2 + p3) / 35)];
	})(),
	[`${mca}/atraccio-fira`]: (() => {
		const R = 4,
			al = 0.25,
			at = C.tangentialAccel(al, R),
			t1 = Math.sqrt(at / R) / al,
			w3 = Math.sqrt(Math.sqrt(9 - at ** 2) / R),
			t3 = w3 / al;
		return [at, t1, C.totalAccel(at, at), C.accelAngleToRadiusDeg(at, at), t3, C.linearSpeed(w3, R)];
	})(),
	[`${mca}/cotxe-rotonda-accelera`]: (() => {
		const R = 25,
			v0 = C.kmhToMs(18),
			an0 = C.normalAccelFromV(v0, R),
			v = Math.sqrt(Math.sqrt(36 - 1) * R),
			s = (v ** 2 - v0 ** 2) / 2;
		return [an0, C.totalAccel(1, an0), v, v * 3.6, v - v0, s, C.radToDeg(s / R)];
	})(),
	[`${mca}/examen-1-trepant`]: (() => {
		const w = C.rpmToRad(2400),
			al = C.alphaFromOmegas(0, w, 0.5),
			R = 0.004,
			at = C.tangentialAccel(al, R),
			an = C.normalAccel(C.omegaAtAccel(0, al, 0.25), R);
		return [al, C.radToTurns(C.angleFromMeanOmega(0, w, 0.5)), at, an, C.totalAccel(at, an)];
	})(),
	[`${mca}/examen-2-centrifugadora-protocol`]: (() => {
		const an = 3000 * 9.8,
			R = 0.12,
			w = Math.sqrt(an / R),
			af = C.alphaFromAngle(w, 0, C.turnsToRad(60)),
			at = C.tangentialAccel(-af, R);
		return [w, C.radToRpm(w), w / 20, -af, C.stopTime(w, af), at, an / at];
	})(),
	[`${mca}/examen-3-persecucio`]: (() => {
		const A = { w0: 0, alpha: 0.4 },
			B = { phi0: Math.PI / 2, w0: 0.8 },
			tm = 0.8 / 0.4,
			gapMax = C.angleAt(Math.PI / 2, 0.8, tm) - C.angleAtAccel(0, 0, 0.4, tm),
			t = C.meetingTimeAccel(A, B, 0),
			phiA = C.angleAtAccel(0, 0, 0.4, t),
			wA = C.omegaAtAccel(0, 0.4, t);
		return [tm, gapMax, t, phiA, C.radToTurns(phiA), C.linearSpeed(wA, 2), C.linearSpeed(0.8, 2), C.totalAccel(C.tangentialAccel(0.4, 2), C.normalAccel(wA, 2))];
	})(),
	[`${mca}/review-1-cd-frena`]: (() => {
		const w0 = C.rpmToRad(2500),
			al = C.alphaFromOmegas(w0, 0, 15);
		return [-al, C.radToTurns(C.angleFromMeanOmega(w0, 0, 15)), C.omegaAtAccel(w0, al, 10)];
	})(),
	[`${mca}/review-1-v1-ventilador-frena`]: (() => {
		const w0 = C.rpmToRad(1200),
			al = C.alphaFromOmegas(w0, 0, 10);
		return [w0, al, C.radToTurns(C.angleFromMeanOmega(w0, 0, 10)), C.omegaAtAccel(w0, al, 4)];
	})(),
	[`${mca}/review-1-v2-disc-dur-voltes`]: (() => {
		const w0 = C.rpmToRad(7200),
			al = C.alphaFromAngle(w0, 0, C.turnsToRad(600)),
			tp = C.stopTime(w0, al),
			at = C.tangentialAccel(al, 0.045),
			an = C.normalAccel(C.omegaAtAccel(w0, al, tp / 2), 0.045);
		return [al, tp, at, an, C.totalAccel(at, an), 0];
	})(),
	[`${mca}/review-2-cotxe-rodes`]: (() => {
		const v = C.kmhToMs(100),
			at = v / 5,
			al = at / 0.3;
		return [at, al, C.radToTurns(C.angleAtAccel(0, 0, al, 5)), C.omegaAtAccel(0, al, 3), C.normalAccel(C.omegaAtAccel(0, al, 5), 0.3)];
	})(),
	[`${mca}/review-2-v1-bici-arrenca`]: (() => {
		const at = C.kmhToMs(18) / 10,
			al = at / 0.35;
		return [at, al, C.radToTurns(C.angleAtAccel(0, 0, al, 10)), C.omegaAtAccel(0, al, 10)];
	})(),
	[`${mca}/review-2-v2-moto-accelera-frena`]: (() => {
		const R = 0.32,
			v = C.kmhToMs(72),
			at = v / 8,
			al = at / R,
			an = C.normalAccel(C.omegaAtAccel(0, al, 1), R),
			al2 = C.alphaFromAngle(v / R, 0, 40 / R);
		return [at, al, C.radToTurns(C.angleAtAccel(0, 0, al, 8)), an, C.totalAccel(at, an), al2, C.stopTime(v / R, al2)];
	})(),
	[`${mca}/review-3-mcu-mcua-trobada`]: (() => {
		const t = C.meetingTimeAccel({ w0: 0, alpha: 1 }, { w0: 2 }, 0);
		return [t, 2 * t, C.linearSpeed(2, 2), C.linearSpeed(C.omegaAtAccel(0, 1, t), 2)];
	})(),
	[`${mca}/review-3-v1-trobada-facil`]: (() => {
		const t = C.meetingTimeAccel({ w0: 0, alpha: 0.5 }, { w0: 1 }, 0);
		return [t, t, C.linearSpeed(1, 3), C.linearSpeed(C.omegaAtAccel(0, 0.5, t), 3)];
	})(),
	[`${mca}/review-3-v2-trobada-dificil`]: (() => {
		const B = { w0: 0, alpha: 1.5 },
			A = { w0: 3 },
			t = C.meetingTimeAccel(B, A, 0),
			tm = 3 / 1.5;
		return [t, C.radToTurns(3 * t), C.linearSpeed(3, 5), C.linearSpeed(C.omegaAtAccel(0, 1.5, t), 5), tm, 3 * tm - C.angleAtAccel(0, 0, 1.5, tm), C.meetingTimeAccel(B, A, C.TAU)];
	})(),
};

const numericFields = (ex: Exercise) =>
	ex.apartados.flatMap((p) => (p.respuesta.tipo === 'numerica' ? p.respuesta.campos : []));

describe('contenido: esquema y referencias', () => {
	it('hay ejercicios', () => expect(exercises.length).toBeGreaterThan(10));
	it('las fuentes cumplen su esquema', () => {
		for (const s of sources) expect(sourceSchema.safeParse(s).success, s.id).toBe(true);
	});
	for (const { slug, ex } of exercises) {
		it(`${slug}: referencias válidas`, () => {
			expect(topicIds.has(ex.tema), `tema ${ex.tema}`).toBe(true);
			if (ex.fuente) expect(sourceIds.has(ex.fuente), `fuente ${ex.fuente}`).toBe(true);
			for (const s of ex.inspirado_en) expect(sourceIds.has(s), `inspirado_en ${s}`).toBe(true);
			if (ex.procedencia === 'alumno') expect(sources.find((x) => x.id === ex.fuente)?.tipo).toBe('alumno');
			if (ex.coleccion) expect(collections.some((c) => c.id === ex.coleccion), `coleccion ${ex.coleccion}`).toBe(true);
			if (ex.variante_de) {
				const parent = exercises.find((e) => e.slug === `${ex.tema}/${ex.variante_de}`);
				expect(parent, `variante_de ${ex.variante_de}`).toBeDefined();
				expect(parent!.ex.coleccion).toBe(ex.coleccion);
			}
		});
	}
});

describe('contenido: respuestas numéricas verificadas con el modelo', () => {
	for (const { slug, ex } of exercises) {
		const fields = numericFields(ex);
		if (!fields.length) continue;
		it(`${slug}`, () => {
			const exp = expected[slug];
			expect(exp, `falta la verificación de ${slug} en tests/content.test.ts`).toBeDefined();
			expect(fields.length).toBe(exp.length);
			fields.forEach((f, i) => {
				const tol = Math.max(0.005 * Math.abs(exp[i]), 0.005);
				expect(Math.abs(f.valor - exp[i]), `${slug} campo ${i} (${f.etiqueta}): ${f.valor} vs ${exp[i]}`).toBeLessThanOrEqual(tol);
			});
		});
	}
});

describe('contenido: las trampas no tapan la respuesta correcta', () => {
	for (const { slug, ex } of exercises) {
		for (const f of numericFields(ex)) {
			for (const t of f.trampas) {
				it(`${slug} · ${f.etiqueta} · trampa ${t.valor}`, () => {
					const tol = Math.max(f.tolerancia * Math.abs(f.valor), f.tolerancia_abs);
					expect(Math.abs(t.valor - f.valor)).toBeGreaterThan(tol);
				});
			}
		}
	}
});

describe('lecciones: los ejemplos guiados existen', () => {
	const dir = join(ROOT, 'lecciones');
	const ids = new Set(exercises.map((e) => e.slug));
	for (const topic of readdirSync(dir)) {
		for (const file of readdirSync(join(dir, topic))) {
			const src = readFileSync(join(dir, topic, file), 'utf8');
			for (const m of src.matchAll(/<GuidedExample id="([^"]+)"/g)) {
				it(`${topic}/${file} → ${m[1]}`, () => {
					expect(ids.has(m[1])).toBe(true);
					expect(exercises.find((e) => e.slug === m[1])!.ex.rol).toBe('ejemplo');
				});
			}
		}
	}
});
