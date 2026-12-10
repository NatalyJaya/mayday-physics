import { describe, expect, it } from 'vitest';
import {
	TAU,
	accelAt,
	angleAt,
	arcLength,
	deltaVMagnitude,
	freqFromOmega,
	linearSpeed,
	linkedOmega,
	meanAccel,
	meetingTime,
	normalAccel,
	normalAccelFromV,
	omegaFromPeriod,
	periodFromOmega,
	positionAt,
	radToRpm,
	rpmToRad,
	velocityAt,
} from './circular';

describe('conversiones', () => {
	it('60 rpm es una vuelta por segundo: 2π rad/s', () => {
		expect(rpmToRad(60)).toBeCloseTo(TAU, 12);
		expect(radToRpm(TAU)).toBeCloseTo(60, 12);
	});
	it('10 rpm → π/3 rad/s (molino de los ejercicios de repaso)', () => {
		expect(rpmToRad(10)).toBeCloseTo(Math.PI / 3, 12);
	});
});

describe('periodo, frecuencia y velocidad angular', () => {
	it('ω = π/3 rad/s → T = 6 s y f = 1/6 Hz', () => {
		const w = Math.PI / 3;
		expect(periodFromOmega(w)).toBeCloseTo(6, 12);
		expect(freqFromOmega(w)).toBeCloseTo(1 / 6, 12);
		expect(omegaFromPeriod(6)).toBeCloseTo(w, 12);
	});
	it('T·f = 1', () => {
		const w = 3.7;
		expect(periodFromOmega(w) * freqFromOmega(w)).toBeCloseTo(1, 12);
	});
});

describe('relación angular–lineal', () => {
	it('un radián es el ángulo cuyo arco mide lo mismo que el radio', () => {
		expect(arcLength(1, 2.5)).toBe(2.5);
	});
	it('aspas de 20 m a 10 rpm: v = 20,94 m/s y aₙ = 21,93 m/s²', () => {
		const w = rpmToRad(10);
		expect(linearSpeed(w, 20)).toBeCloseTo(20.94, 2);
		expect(normalAccel(w, 20)).toBeCloseTo(21.93, 2);
	});
	it('ω²R y v²/R dan lo mismo', () => {
		const w = 4.2,
			R = 0.35;
		expect(normalAccelFromV(linearSpeed(w, R), R)).toBeCloseTo(normalAccel(w, R), 12);
	});
});

describe('vectores', () => {
	const R = 2,
		w = 3;
	for (const phi of [0, 0.7, 2, 4.5]) {
		it(`φ = ${phi}: v es tangente, a apunta al centro y sus módulos son ωR y ω²R`, () => {
			const p = positionAt(R, phi);
			const v = velocityAt(R, w, phi);
			const a = accelAt(R, w, phi);
			expect(p.x * v.vx + p.y * v.vy).toBeCloseTo(0, 10); // perpendicular al radio
			expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(w * R, 10);
			expect(Math.hypot(a.ax, a.ay)).toBeCloseTo(w * w * R, 10);
			expect(a.ax * p.x + a.ay * p.y).toBeLessThan(0); // hacia el centro
		});
	}
	it('φ = φ₀ + ωt', () => {
		expect(angleAt(0.5, 2, 3)).toBe(6.5);
	});
});

describe('la aceleración media tiende a v²/R', () => {
	it('medio giro: |Δv| = 2v', () => {
		expect(deltaVMagnitude(5, Math.PI)).toBeCloseTo(10, 12);
	});
	it('Δt pequeño → ω²R', () => {
		expect(meanAccel(2, 3, 1e-4)).toBeCloseTo(normalAccel(2, 3), 5);
		expect(meanAccel(2, 3, 0.5)).toBeLessThan(normalAccel(2, 3));
	});
});

describe('encuentros', () => {
	it('agujas del reloj: vuelven a coincidir cada 12/11 h', () => {
		const wm = TAU / 3600,
			wh = TAU / 43200;
		expect(meetingTime(wm, 0, wh, 0) / 3600).toBeCloseTo(12 / 11, 10);
	});
	it('sentidos contrarios: se juntan cuando entre los dos suman una vuelta', () => {
		const t = meetingTime(0.5, 0, -0.3, 0);
		expect(t).toBeCloseTo(TAU / 0.8, 10);
	});
	it('con ventaja inicial', () => {
		// 2 sale con π/2 de ventaja; 1 es más rápido.
		expect(meetingTime(1, 0, 0.5, Math.PI / 2)).toBeCloseTo(Math.PI, 10);
		expect(meetingTime(1, 0, 0.5, Math.PI / 2, 2)).toBeCloseTo(Math.PI + TAU / 0.5, 10);
	});
});

describe('transmisión', () => {
	it('correa: el radio pequeño gira más deprisa', () => {
		expect(linkedOmega(10, 0.3, 0.1)).toBeCloseTo(30, 12);
	});
});
