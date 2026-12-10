// Transmisión del movimiento circular. Con correa (o cadena) los puntos del
// borde de las dos ruedas llevan la misma velocidad lineal: ω₁R₁ = ω₂R₂, y
// la rueda pequeña gira más deprisa. En un mismo eje, en cambio, las dos
// ruedas comparten ω y el borde de la grande va más rápido.
import { linearSpeed, linkedOmega, radToRpm } from '../lib/physics/circular';
import { fmt, fmtTrim } from '../lib/format';
import { Clock, clear, el, prefersReducedMotion } from './core/svg';
import { polar } from './core/circle';

const CY = 170;
const PX = 9; // px por cm

class BeltTransmission extends HTMLElement {
	private R1 = 12;
	private R2 = 5;
	private w1 = 2;
	private mode: 'correa' | 'eje' = 'correa';
	private t = 0;
	private clock = new Clock((dt) => {
		this.t += dt;
		this.render();
	});
	private svg!: SVGSVGElement;
	private dyn!: SVGGElement;

	connectedCallback() {
		if (this.dataset.ready) return;
		this.dataset.ready = '1';
		this.svg = this.querySelector('svg')!;
		this.dyn = el('g', {}, this.svg);
		this.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((r) => {
			r.addEventListener('input', () => {
				(this as any)[r.dataset.k!] = Number(r.value);
				this.render();
			});
		});
		this.querySelectorAll<HTMLInputElement>('input[type=radio]').forEach((r) =>
			r.addEventListener('change', () => {
				if (r.checked) this.mode = r.value as 'correa' | 'eje';
				this.render();
			}),
		);
		const play = this.querySelector<HTMLButtonElement>('.mc-play')!;
		play.addEventListener('click', () => {
			if (this.clock.playing) this.clock.pause();
			else this.clock.play();
			play.dataset.state = this.clock.playing ? 'playing' : 'paused';
		});
		this.clock.speed = 0.5;
		if (!prefersReducedMotion()) {
			this.clock.play();
			play.dataset.state = 'playing';
		}
		this.render();
	}

	disconnectedCallback() {
		this.clock.pause();
	}

	private render() {
		const { R1, R2, w1, mode, t } = this;
		const w2 = mode === 'correa' ? linkedOmega(w1, R1, R2) : w1;
		const v1 = linearSpeed(w1, R1 / 100),
			v2 = linearSpeed(w2, R2 / 100);
		const r1 = R1 * PX,
			r2 = R2 * PX;
		const x1 = 30 + 15 * PX;
		const x2 = mode === 'correa' ? x1 + 15 * PX + 15 * PX + 40 : x1;
		clear(this.dyn);
		const wheel = (x: number, r: number, ang: number, name: string) => {
			el('circle', { cx: x, cy: CY, r, class: 'mc-wheel' }, this.dyn);
			for (let k = 0; k < 3; k++) {
				const p = polar(x, CY, r - 3, ang + (k * 2 * Math.PI) / 3);
				el('line', { x1: x, y1: CY, x2: p.x, y2: p.y, class: 'mc-spoke', opacity: k ? 0.35 : 1 }, this.dyn);
			}
			const m = polar(x, CY, r, ang);
			el('circle', { cx: m.x, cy: m.y, r: 6, class: 'mc-ball' }, this.dyn);
			el('circle', { cx: x, cy: CY, r: 4, class: 'mc-center' }, this.dyn);
			void name;
		};
		// La grande, debajo
		const items = [
			{ x: x1, r: r1, a: -w1 * t, n: '1' },
			{ x: x2, r: r2, a: -w2 * t, n: '2' },
		].sort((a, b) => b.r - a.r);
		for (const it of items) wheel(it.x, it.r, it.a, it.n);
		if (mode === 'correa') {
			const nx = (r1 - r2) / (x2 - x1),
				ny = Math.sqrt(1 - nx * nx);
			// La correa avanza a la velocidad lineal común: el desfase de los trazos lo muestra.
			const off = -(v1 * 100 * PX * t) % 18;
			for (const s of [-1, 1]) {
				el('line', { x1: x1 + r1 * nx, y1: CY + s * r1 * ny, x2: x2 + r2 * nx, y2: CY + s * r2 * ny, class: 'mc-belt', 'stroke-dashoffset': s < 0 ? off : -off }, this.dyn);
			}
		}
		const lab = (x: number, y: number, txt: string, cls = 'label') => (el('text', { x, y, class: cls, 'text-anchor': 'middle' }, this.dyn).textContent = txt);
		if (mode === 'correa') {
			lab(x1, CY + 15 * PX + 26, 'Rueda 1 (motriz)');
			lab(x2, CY + 15 * PX + 26, 'Rueda 2');
		} else {
			lab(x1, CY + 15 * PX + 26, 'Ruedas 1 y 2 en el mismo eje');
		}

		const out = (k: string, txt: string) => (this.querySelector(`[data-out="${k}"]`)!.textContent = txt);
		out('R1', `${fmtTrim(R1, 1)} cm`);
		out('R2', `${fmtTrim(R2, 1)} cm`);
		out('w1', `${fmtTrim(w1, 2)} rad/s (${fmt(radToRpm(w1), 1)} rpm)`);
		out('v1', `v₁ = ω₁·R₁ = ${fmtTrim(w1, 2)} · ${fmt(R1 / 100)} = ${fmt(v1, 3)} m/s`);
		out(
			'w2',
			mode === 'correa'
				? `ω₂ = ω₁·R₁/R₂ = ${fmtTrim(w1, 2)} · ${fmtTrim(R1, 1)} / ${fmtTrim(R2, 1)} = ${fmt(w2)} rad/s (${fmt(radToRpm(w2), 1)} rpm)`
				: `ω₂ = ω₁ = ${fmt(w2)} rad/s: comparten eje`,
		);
		out('v2', `v₂ = ω₂·R₂ = ${fmt(w2)} · ${fmt(R2 / 100)} = ${fmt(v2, 3)} m/s`);
		out(
			'rule',
			mode === 'correa'
				? 'Correa: misma velocidad lineal en el borde (v₁ = v₂). La rueda pequeña da más vueltas.'
				: 'Mismo eje: misma velocidad angular (ω₁ = ω₂). El borde de la rueda grande va más rápido.',
		);
	}
}

customElements.define('belt-transmission', BeltTransmission);
