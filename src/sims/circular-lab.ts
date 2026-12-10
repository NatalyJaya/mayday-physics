// Laboratorio de movimiento circular uniforme. Un punto gira con radio R y
// velocidad angular ω constantes. Se dibujan a escala (la misma para todo el
// laboratorio) la velocidad, tangente, y la aceleración normal, hacia el
// centro. Opcionalmente, el ángulo barrido, el arco recorrido, las
// posiciones cada Δt y un segundo punto a la mitad del radio.
import { TAU, freqFromOmega, normalAccel, linearSpeed, periodFromOmega, radToRpm } from '../lib/physics/circular';
import { fmt, fmtTrim, parseNumber } from '../lib/format';
import { Clock, arrow, clear, el, set, updateArrow } from './core/svg';
import { arcPath, polar, sectorPath, wrap } from './core/circle';

// Centro del viewBox de 560 × 560.
const CX = 280,
	CY = 280;
// Escalas fijas: así, al cambiar R u ω, los dibujos cambian de verdad.
const PX_M = 30; // px por metro
const PX_V = 8; // px por m/s
const PX_A = 3.2; // px por m/s²
const LIMITS = { R: [0.5, 5], w: [0.2, 3] } as const;

type Key = 'v' | 'a' | 'arc' | 'strobe' | 'second' | 'cw';

class CircularLab extends HTMLElement {
	private R = 3;
	private w = 1;
	private t = 0;
	private on: Record<Key, boolean> = { v: true, a: true, arc: true, strobe: false, second: false, cw: false };
	private clock = new Clock((dt) => {
		this.t += dt;
		this.render();
	});
	private svg!: SVGSVGElement;
	private bg!: SVGGElement;
	private dyn!: SVGGElement;
	private arrows!: Record<'v' | 'a' | 'v2' | 'a2', SVGGElement>;
	private balls!: SVGCircleElement[];

	connectedCallback() {
		if (this.dataset.ready) return;
		this.dataset.ready = '1';
		this.svg = this.querySelector('svg')!;
		this.R = Number(this.dataset.r ?? 3);
		this.w = Number(this.dataset.w ?? 1);
		if (this.dataset.url !== undefined) {
			const u = new URLSearchParams(location.search);
			const R = parseNumber(u.get('R') ?? ''),
				w = parseNumber(u.get('w') ?? '');
			if (R) this.R = R;
			if (w) this.w = w;
		}
		this.R = clamp(this.R, ...LIMITS.R);
		this.w = clamp(this.w, ...LIMITS.w);
		this.bg = el('g', {}, this.svg);
		this.dyn = el('g', {}, this.svg);
		const g = el('g', {}, this.svg);
		this.arrows = { a2: arrow(g, 'a-g'), v2: arrow(g, 'a-vy'), a: arrow(g, 'a-g'), v: arrow(g, 'a-vy') };
		this.balls = [el('circle', { r: 8, class: 'mc-ball-2' }, g), el('circle', { r: 10, class: 'mc-ball' }, g)];
		this.bind();
		this.syncInputs();
		this.render();
	}

	disconnectedCallback() {
		this.clock.pause();
	}

	private q<T extends Element = HTMLElement>(sel: string) {
		return this.querySelector(sel) as T;
	}

	private bind() {
		for (const k of ['R', 'w'] as const) {
			const range = this.q<HTMLInputElement>(`input[type=range][data-k="${k}"]`);
			const num = this.q<HTMLInputElement>(`input[type=number][data-k="${k}"]`);
			range.addEventListener('input', () => {
				this.set(k, Number(range.value));
			});
			num.addEventListener('change', () => {
				const n = parseNumber(num.value);
				if (n !== null) this.set(k, n);
				else this.syncInputs();
			});
		}
		this.querySelectorAll<HTMLInputElement>('input[type=checkbox][data-t]').forEach((c) => {
			c.checked = this.on[c.dataset.t as Key];
			c.addEventListener('change', () => {
				this.on[c.dataset.t as Key] = c.checked;
				this.render();
			});
		});
		const play = this.q('.mc-play');
		play.addEventListener('click', () => {
			if (this.clock.playing) this.clock.pause();
			else this.clock.play();
			play.dataset.state = this.clock.playing ? 'playing' : 'paused';
		});
		this.q('.mc-step').addEventListener('click', () => {
			this.clock.pause();
			play.dataset.state = 'paused';
			// Avanza un Δt = T/12 y redondea a múltiplos de Δt.
			const dt = periodFromOmega(this.w) / 12;
			this.t = (Math.round(this.t / dt) + 1) * dt;
			this.render();
		});
		this.q('.mc-reset').addEventListener('click', () => {
			this.clock.pause();
			play.dataset.state = 'paused';
			this.t = 0;
			this.render();
		});
		this.q<HTMLSelectElement>('select').addEventListener('change', (e) => {
			this.clock.speed = Number((e.target as HTMLSelectElement).value);
		});
	}

	private set(k: 'R' | 'w', v: number) {
		if (k === 'R') this.R = clamp(v, ...LIMITS.R);
		else {
			// Mantiene el ángulo actual al cambiar ω (si no, el punto saltaría).
			const phi = this.w * this.t;
			this.w = clamp(v, ...LIMITS.w);
			this.t = phi / this.w;
		}
		this.syncInputs();
		this.render();
	}

	private syncInputs() {
		const vals = { R: this.R, w: this.w };
		for (const k of ['R', 'w'] as const) {
			this.q<HTMLInputElement>(`input[type=range][data-k="${k}"]`).value = String(vals[k]);
			this.q<HTMLInputElement>(`input[type=number][data-k="${k}"]`).value = String(Number(vals[k].toFixed(2)));
		}
	}

	private render() {
		const { R, w, t } = this;
		const s = this.on.cw ? -1 : 1;
		const phi = w * t; // ángulo recorrido (siempre positivo)
		const ang = s * phi; // posición angular con signo
		const Rp = R * PX_M;
		const v = linearSpeed(w, R),
			a = normalAccel(w, R),
			T = periodFromOmega(w);

		clear(this.bg);
		el('circle', { cx: CX, cy: CY, r: Rp, class: 'mc-path' }, this.bg);
		// Rejilla de referencia de 1 m
		for (let m = 1; m <= 5; m++) el('circle', { cx: CX, cy: CY, r: m * PX_M, fill: 'none', stroke: 'var(--grid)' }, this.bg);
		el('line', { x1: CX - 5 * PX_M - 10, x2: CX + 5 * PX_M + 10, y1: CY, y2: CY, stroke: 'var(--grid)' }, this.bg);
		el('line', { y1: CY - 5 * PX_M - 10, y2: CY + 5 * PX_M + 10, x1: CX, x2: CX, stroke: 'var(--grid)' }, this.bg);
		el('text', { x: CX + 5 * PX_M + 4, y: CY - 6, class: 'tick' }, this.bg).textContent = '5 m';
		el('text', { x: CX + PX_M + 2, y: CY - 6, class: 'tick' }, this.bg).textContent = '1 m';

		clear(this.dyn);
		const turns = Math.floor(phi / TAU + 1e-9);
		const rest = phi - turns * TAU;
		if (this.on.arc) {
			if (turns > 0) el('circle', { cx: CX, cy: CY, r: Rp, fill: 'var(--q-x-soft)', opacity: 0.55 }, this.dyn);
			el('path', { d: sectorPath(CX, CY, Rp, 0, s * rest), class: 'mc-sector' }, this.dyn);
			el('path', { d: arcPath(CX, CY, Math.min(46, Rp * 0.45), 0, s * Math.max(rest, 0.001)), class: 'mc-ang' }, this.dyn);
			if (rest > 0.02) el('path', { d: arcPath(CX, CY, Rp, 0, s * rest), class: 'mc-arc' }, this.dyn);
			el('line', { x1: CX, y1: CY, x2: CX + Rp, y2: CY, class: 'mc-radius' }, this.dyn);
			const mid = polar(CX, CY, Math.min(46, Rp * 0.45) + 18, (s * rest) / 2);
			if (rest > 0.35) el('text', { x: mid.x, y: mid.y + 5, class: 'lbl-w', 'text-anchor': 'middle' }, this.dyn).textContent = 'φ';
			const mo = polar(CX, CY, Rp + 24, (s * rest) / 2);
			if (rest > 0.35) el('text', { x: mo.x, y: mo.y + 5, class: 'lbl-s', 'text-anchor': 'middle' }, this.dyn).textContent = 's';
		}
		if (this.on.strobe) {
			const dt = T / 12;
			const n = Math.min(11, Math.floor(t / dt + 1e-9));
			// En una vuelta caben 12 intervalos iguales: después las marcas se repiten.
			for (let i = 0; i <= n; i++) {
				const pp = polar(CX, CY, Rp, s * w * i * dt);
				el('circle', { cx: pp.x, cy: pp.y, r: 5, class: 'mc-strobe' }, this.dyn);
			}
		}
		const P = polar(CX, CY, Rp, ang);
		el('line', { x1: CX, y1: CY, x2: P.x, y2: P.y, class: 'mc-radius' }, this.dyn);
		el('circle', { cx: CX, cy: CY, r: 4, class: 'mc-center' }, this.dyn);

		const place = (i: number, r: number, va: 'v' | 'v2', aa: 'a' | 'a2', visible: boolean) => {
			const p = polar(CX, CY, r * PX_M, ang);
			const tx = -Math.sin(ang) * s,
				ty = -Math.cos(ang) * s; // tangente en píxeles
			const vp = linearSpeed(w, r) * PX_V,
				ap = normalAccel(w, r) * PX_A;
			const ball = this.balls[i];
			ball.style.display = visible ? '' : 'none';
			set(ball, { cx: p.x, cy: p.y });
			const ux = (CX - p.x) / (r * PX_M),
				uy = (CY - p.y) / (r * PX_M);
			if (visible && this.on.v) updateArrow(this.arrows[va], p.x, p.y, p.x + tx * vp, p.y + ty * vp, 12);
			else this.arrows[va].style.display = 'none';
			if (visible && this.on.a) updateArrow(this.arrows[aa], p.x, p.y, p.x + ux * ap, p.y + uy * ap, 11);
			else this.arrows[aa].style.display = 'none';
			return { p, tx, ty, vp, ux, uy, ap };
		};
		const main = place(1, R, 'v', 'a', true);
		place(0, R / 2, 'v2', 'a2', this.on.second);
		if (this.on.v)
			el('text', { x: main.p.x + main.tx * (main.vp + 16), y: main.p.y + main.ty * (main.vp + 16) + 5, class: 'lbl-s', 'text-anchor': 'middle' }, this.dyn).textContent = 'v';
		if (this.on.a && main.ap > 18)
			el('text', { x: main.p.x + main.ux * main.ap * 0.55 + main.uy * 14, y: main.p.y + main.uy * main.ap * 0.55 - main.ux * 14 + 5, class: 'lbl-a', 'text-anchor': 'middle' }, this.dyn).textContent = 'aₙ';
		// Puntero del sentido de giro
		const gA = s > 0 ? [2.1, 2.6] : [2.6, 2.1];
		el('path', { d: arcPath(CX, CY, 5 * PX_M + 24, gA[0], gA[1]), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 }, this.dyn);
		const e1 = polar(CX, CY, 5 * PX_M + 24, gA[1] - s * 0.12),
			e2 = polar(CX, CY, 5 * PX_M + 24, gA[1]);
		const hd = el('g', { class: 'arrow' }, this.dyn);
		el('path', { d: headPath(e1.x, e1.y, e2.x, e2.y), fill: 'var(--accent)' }, hd);
		const gl = polar(CX, CY, 5 * PX_M + 44, (gA[0] + gA[1]) / 2);
		el('text', { x: gl.x, y: gl.y, class: 'label', 'text-anchor': 'end' }, this.dyn).textContent = s > 0 ? 'antihorario' : 'horario';

		// Lecturas
		const out = (k: string, txt: string) => {
			const o = this.querySelector(`[data-out="${k}"]`);
			if (o) o.textContent = txt;
		};
		out('t', `${fmt(t)} s`);
		out('phi', `${fmt(phi)} rad = ${fmtTrim((phi * 180) / Math.PI, 0)}° = ${fmt(phi / TAU)} vueltas`);
		out('s', `s = φ·R = ${fmt(phi)} · ${fmtTrim(R, 2)} = ${fmt(phi * R)} m`);
		out('w', `${fmtTrim(w, 2)} rad/s = ${fmt(radToRpm(w), 1)} rpm`);
		out('T', `T = 2π/ω = ${fmt(T)} s  ·  f = 1/T = ${fmt(freqFromOmega(w), 3)} Hz`);
		out('v', `v = ω·R = ${fmtTrim(w, 2)} · ${fmtTrim(R, 2)} = ${fmt(v)} m/s`);
		out('a', `aₙ = ω²·R = ${fmtTrim(w, 2)}² · ${fmtTrim(R, 2)} = ${fmt(a)} m/s²`);
		out('second', this.on.second ? `Punto a R/2: v = ${fmt(v / 2)} m/s · aₙ = ${fmt(a / 2)} m/s² (la mitad, con la misma ω)` : '');
		this.q('[data-out="second"]').toggleAttribute('hidden', !this.on.second);
		out('wrap', `Vueltas completas: ${turns} · ángulo dentro de la vuelta: ${fmtTrim((wrap(phi) * 180) / Math.PI, 0)}°`);
	}
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function headPath(x1: number, y1: number, x2: number, y2: number, h = 11) {
	const L = Math.hypot(x2 - x1, y2 - y1) || 1;
	const ux = (x2 - x1) / L,
		uy = (y2 - y1) / L;
	const bx = x2 - ux * h,
		by = y2 - uy * h;
	return `M${x2} ${y2}L${bx - uy * h * 0.5} ${by + ux * h * 0.5}L${bx + uy * h * 0.5} ${by - ux * h * 0.5}Z`;
}

customElements.define('circular-lab', CircularLab);
