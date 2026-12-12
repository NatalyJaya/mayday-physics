// ¿Qué pasa si se rompe la cuerda? La piedra sale en línea recta, en la
// dirección que tenía su velocidad en ese instante (tangente), y no hacia
// fuera ni siguiendo la curva. Sin cuerda no hay nada que la obligue a girar.
import { fmtTrim } from '../lib/format';
import { Clock, arrow, clear, el, prefersReducedMotion, updateArrow } from './core/svg';
import { polar } from './core/circle';

const W = 640,
	H = 380,
	CX = 250,
	CY = 190,
	RP = 110;
const OMEGA = 2.2; // rad/s (para la animación)

class ReleaseDemo extends HTMLElement {
	private phi = 0;
	private released: null | { a: number; t: number } = null;
	private clock = new Clock((dt) => this.tick(dt));
	private svg!: SVGSVGElement;
	private dyn!: SVGGElement;
	private v!: SVGGElement;
	private aN!: SVGGElement;

	connectedCallback() {
		if (this.dataset.ready) return;
		this.dataset.ready = '1';
		this.svg = this.querySelector('svg')!;
		this.dyn = el('g', {}, this.svg);
		const g = el('g', {}, this.svg);
		this.aN = arrow(g, 'a-g');
		this.v = arrow(g, 'a-vy');
		const btn = this.querySelector<HTMLButtonElement>('.cut')!;
		btn.addEventListener('click', () => {
			if (this.released) return;
			this.released = { a: this.phi, t: 0 };
			btn.disabled = true;
			if (!this.clock.playing) this.clock.play();
			this.say(`Deixada anar a φ = ${fmtTrim(((this.phi % (2 * Math.PI)) * 180) / Math.PI, 0)}°. Segueix recta, tangent a la circumferència.`);
		});
		this.querySelector('.reset')!.addEventListener('click', () => {
			this.released = null;
			btn.disabled = false;
			this.say('');
			if (!this.clock.playing) this.clock.play();
			this.render();
		});
		if (!prefersReducedMotion()) this.clock.play();
		this.render();
	}

	disconnectedCallback() {
		this.clock.pause();
	}

	private say(s: string) {
		const p = this.querySelector('[data-out="msg"]')!;
		p.textContent = s;
		p.toggleAttribute('hidden', !s);
	}

	private tick(dt: number) {
		if (this.released) {
			this.released.t += dt;
			if (this.released.t > 3.2) this.clock.pause();
		} else this.phi += OMEGA * dt;
		this.render();
	}

	private render() {
		clear(this.dyn);
		el('circle', { cx: CX, cy: CY, r: RP, class: 'mc-ghost' }, this.dyn);
		el('circle', { cx: CX, cy: CY, r: 6, class: 'mc-center' }, this.dyn);
		el('text', { x: CX, y: CY + 26, class: 'tick', 'text-anchor': 'middle' }, this.dyn).textContent = 'mà';
		const vpx = OMEGA * RP; // px/s
		if (!this.released) {
			const P = polar(CX, CY, RP, this.phi);
			el('line', { x1: CX, y1: CY, x2: P.x, y2: P.y, class: 'mc-rope' }, this.dyn);
			el('circle', { cx: P.x, cy: P.y, r: 11, class: 'mc-ball' }, this.dyn);
			const tx = -Math.sin(this.phi),
				ty = -Math.cos(this.phi);
			updateArrow(this.v, P.x, P.y, P.x + tx * 70, P.y + ty * 70, 12);
			updateArrow(this.aN, P.x, P.y, P.x + (CX - P.x) * 0.45, P.y + (CY - P.y) * 0.45, 11);
			return;
		}
		const { a, t } = this.released;
		const P0 = polar(CX, CY, RP, a);
		const tx = -Math.sin(a),
			ty = -Math.cos(a);
		// Recta tangente por el punto de suelta
		el('line', { x1: P0.x - tx * 900, y1: P0.y - ty * 900, x2: P0.x + tx * 900, y2: P0.y + ty * 900, class: 'mc-straight', opacity: 0.45 }, this.dyn);
		const P = { x: P0.x + tx * vpx * t, y: P0.y + ty * vpx * t };
		el('line', { x1: P0.x, y1: P0.y, x2: P.x, y2: P.y, stroke: 'var(--q-y)', 'stroke-width': 3 }, this.dyn);
		// Posiciones cada 0,15 s: igual de separadas (MRU)
		for (let k = 0.15; k < t; k += 0.15) el('circle', { cx: P0.x + tx * vpx * k, cy: P0.y + ty * vpx * k, r: 4, class: 'mc-strobe' }, this.dyn);
		el('circle', { cx: P0.x, cy: P0.y, r: 5, class: 'mc-center' }, this.dyn);
		if (P.x > -20 && P.x < W + 20 && P.y > -20 && P.y < H + 20) {
			el('circle', { cx: P.x, cy: P.y, r: 11, class: 'mc-ball' }, this.dyn);
			updateArrow(this.v, P.x, P.y, P.x + tx * 70, P.y + ty * 70, 12);
		} else this.v.style.display = 'none';
		this.aN.style.display = 'none';
	}
}

customElements.define('release-demo', ReleaseDemo);
