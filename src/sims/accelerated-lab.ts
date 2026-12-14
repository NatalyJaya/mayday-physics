// Laboratorio del movimiento circular uniformemente acelerado (MCUA). Un
// punto gira con radio R, velocidad angular inicial ω₀ y aceleración angular
// α constantes. Se dibujan la velocidad (tangente), la aceleración
// tangencial (a lo largo de la tangente), la normal (hacia el centro) y la
// total (su suma), además de las posiciones cada Δt = 0,5 s, que se separan
// cada vez más si el giro se acelera. Dos gráficas sincronizadas: ω–t
// (una recta) y φ–t (una parábola), con el MCU de la misma ω₀ como
// referencia.
import {
	TAU,
	accelAngleToRadiusDeg,
	angleAtAccel,
	linearSpeed,
	normalAccel,
	omegaAtAccel,
	stopTime,
	tangentialAccel,
	totalAccel,
} from '../lib/physics/circular';
import { fmt, fmtTrim, parseNumber } from '../lib/format';
import { Clock, arrow, clear, el, updateArrow } from './core/svg';
import { MiniPlot } from './core/plot';
import { arcPath, polar, sectorPath } from './core/circle';

const CX = 280,
	CY = 280;
const PX_M = 30; // px por metro
const PX_V = 9; // px por m/s
const PX_A = 12; // px por m/s² (más grande que en el MCU para que se vea a_t)
const CAP = 150; // longitud máxima de una flecha (después se recorta)
const W_MAX = 2; // la simulación se para al llegar a esta ω, para que todo quepa
const T_MAX = 20;
const DT = 0.5; // separación de las marcas de posición
const LIMITS: Record<'R' | 'w0' | 'al', readonly [number, number]> = { R: [0.5, 5], w0: [0, 2], al: [-1, 1] };

type Key = 'v' | 'at' | 'an' | 'a' | 'strobe' | 'arc';
type Param = 'R' | 'w0' | 'al';

class AcceleratedLab extends HTMLElement {
	private R = 3;
	private w0 = 0.2;
	private al = 0.25;
	private t = 0;
	private on: Record<Key, boolean> = { v: true, at: true, an: true, a: true, strobe: true, arc: false };
	private clock = new Clock((dt) => {
		this.t += dt;
		if (this.t >= this.tEnd()) {
			this.t = this.tEnd();
			this.pause();
		}
		this.render();
	});
	private svg!: SVGSVGElement;
	private bg!: SVGGElement;
	private dyn!: SVGGElement;
	private arrows!: Record<'v' | 'at' | 'an' | 'a', SVGGElement>;
	private ball!: SVGCircleElement;
	private plotW!: MiniPlot;
	private plotPhi!: MiniPlot;

	connectedCallback() {
		if (this.dataset.ready) return;
		this.dataset.ready = '1';
		this.svg = this.querySelector('svg')!;
		this.R = Number(this.dataset.r ?? 3);
		this.w0 = Number(this.dataset.w ?? 0.2);
		this.al = Number(this.dataset.al ?? 0.25);
		if (this.dataset.url !== undefined) {
			const u = new URLSearchParams(location.search);
			const R = parseNumber(u.get('R') ?? ''),
				w = parseNumber(u.get('w') ?? ''),
				al = parseNumber(u.get('al') ?? '');
			if (R) this.R = R;
			if (w !== null) this.w0 = w;
			if (al !== null) this.al = al;
		}
		this.R = clamp(this.R, ...LIMITS.R);
		this.w0 = clamp(this.w0, ...LIMITS.w0);
		this.al = clamp(this.al, ...LIMITS.al);
		this.bg = el('g', {}, this.svg);
		this.dyn = el('g', {}, this.svg);
		const g = el('g', {}, this.svg);
		this.arrows = { an: arrow(g, 'a-g'), at: arrow(g, 'a-g a-gt'), a: arrow(g, 'a-v'), v: arrow(g, 'a-vy') };
		this.ball = el('circle', { r: 10, class: 'mc-ball' }, g);
		this.plotW = new MiniPlot(this.q('[data-plot="w"]'), { symbol: 'ω', unit: 'rad/s', tone: 'x', title: 'Velocitat angular en funció del temps' });
		this.plotPhi = new MiniPlot(this.q('[data-plot="phi"]'), { symbol: 'φ', unit: 'rad', tone: 'x', title: 'Angle recorregut en funció del temps' });
		this.bind();
		this.syncInputs();
		this.updatePlots();
		this.render();
	}

	disconnectedCallback() {
		this.clock.pause();
	}

	private q<T extends Element = HTMLElement>(sel: string) {
		return this.querySelector(sel) as T;
	}

	/** Instante en que acaba la simulación: se para (frenada), llega a ω máxima o a T_MAX. */
	private tEnd() {
		const { w0, al } = this;
		if (al < -1e-9) return Math.min(T_MAX, stopTime(w0, al));
		if (al > 1e-9) return Math.min(T_MAX, Math.max(0, (W_MAX - w0) / al));
		return T_MAX;
	}

	private pause() {
		this.clock.pause();
		this.q('.mc-play').dataset.state = 'paused';
	}

	private bind() {
		for (const k of ['R', 'w0', 'al'] as const) {
			const range = this.q<HTMLInputElement>(`input[type=range][data-k="${k}"]`);
			const num = this.q<HTMLInputElement>(`input[type=number][data-k="${k}"]`);
			range.addEventListener('input', () => this.set(k, Number(range.value)));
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
			if (this.clock.playing) this.pause();
			else {
				if (this.t >= this.tEnd() - 1e-6) this.t = 0;
				this.clock.play();
				play.dataset.state = 'playing';
			}
		});
		this.q('.mc-step').addEventListener('click', () => {
			this.pause();
			this.t = Math.min(this.tEnd(), (Math.round(this.t / DT) + 1) * DT);
			this.render();
		});
		this.q('.mc-reset').addEventListener('click', () => {
			this.pause();
			this.t = 0;
			this.render();
		});
		this.q<HTMLSelectElement>('select').addEventListener('change', (e) => {
			this.clock.speed = Number((e.target as HTMLSelectElement).value);
		});
		this.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((b) =>
			b.addEventListener('click', () => {
				const [w0, al] = b.dataset.preset!.split(',').map(Number);
				this.pause();
				this.w0 = w0;
				this.al = al;
				this.t = 0;
				this.syncInputs();
				this.updatePlots();
				this.render();
			}),
		);
	}

	private set(k: Param, v: number) {
		this[k] = clamp(v, ...LIMITS[k]);
		// Cambiar ω₀ o α cambia todo el movimiento: se vuelve a empezar.
		if (k !== 'R') this.t = 0;
		this.t = Math.min(this.t, this.tEnd());
		this.syncInputs();
		this.updatePlots();
		this.render();
	}

	private syncInputs() {
		for (const k of ['R', 'w0', 'al'] as const) {
			this.q<HTMLInputElement>(`input[type=range][data-k="${k}"]`).value = String(this[k]);
			this.q<HTMLInputElement>(`input[type=number][data-k="${k}"]`).value = String(Number(this[k].toFixed(2)));
		}
	}

	private updatePlots() {
		const { w0, al } = this;
		const tE = this.tEnd();
		const tMax = Math.max(tE, 1);
		const wEnd = omegaAtAccel(w0, al, tE);
		this.plotW.setData({
			tMax,
			yMin: 0,
			yMax: Math.max(w0, wEnd, 0.5),
			f: (t) => omegaAtAccel(w0, al, t),
			tEnd: tE,
			ghosts: [{ f: () => w0, tEnd: tMax }],
		});
		const phiEnd = angleAtAccel(0, w0, al, tE);
		this.plotPhi.setData({
			tMax,
			yMin: 0,
			yMax: Math.max(phiEnd, w0 * tMax, 1),
			f: (t) => angleAtAccel(0, w0, al, t),
			tEnd: tE,
			ghosts: [{ f: (t) => w0 * t, tEnd: tMax }],
		});
	}

	private render() {
		const { R, w0, al, t } = this;
		const w = omegaAtAccel(w0, al, t);
		const phi = angleAtAccel(0, w0, al, t);
		const Rp = R * PX_M;
		const v = linearSpeed(w, R),
			at = tangentialAccel(al, R),
			an = normalAccel(w, R),
			a = totalAccel(at, an);

		clear(this.bg);
		el('circle', { cx: CX, cy: CY, r: Rp, class: 'mc-path' }, this.bg);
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
			el('path', { d: sectorPath(CX, CY, Rp, 0, rest), class: 'mc-sector' }, this.dyn);
			if (rest > 0.02) el('path', { d: arcPath(CX, CY, Rp, 0, rest), class: 'mc-arc' }, this.dyn);
			el('line', { x1: CX, y1: CY, x2: CX + Rp, y2: CY, class: 'mc-radius' }, this.dyn);
		}
		if (this.on.strobe) {
			// Posiciones cada 0,5 s: si el giro se acelera, cada vez más separadas.
			const n = Math.floor(t / DT + 1e-9);
			for (let i = 0; i <= n; i++) {
				const pp = polar(CX, CY, Rp, angleAtAccel(0, w0, al, i * DT));
				el('circle', { cx: pp.x, cy: pp.y, r: 5, class: 'mc-strobe' }, this.dyn);
			}
		}
		const P = polar(CX, CY, Rp, phi);
		el('line', { x1: CX, y1: CY, x2: P.x, y2: P.y, class: 'mc-radius' }, this.dyn);
		el('circle', { cx: CX, cy: CY, r: 4, class: 'mc-center' }, this.dyn);

		// Vectores en píxeles: tangente (sentido antihorario) y radial hacia el centro.
		const tx = -Math.sin(phi),
			ty = -Math.cos(phi);
		const ux = -Math.cos(phi),
			uy = Math.sin(phi);
		const len = (x: number) => Math.min(CAP, Math.abs(x));
		const vL = len(v * PX_V),
			atL = len(at * PX_A) * Math.sign(at),
			anL = len(an * PX_A);
		set(this.ball, P.x, P.y);
		const show = (k: 'v' | 'at' | 'an' | 'a', x2: number, y2: number, ok: boolean, size = 11) => {
			if (ok) updateArrow(this.arrows[k], P.x, P.y, x2, y2, size);
			else this.arrows[k].style.display = 'none';
		};
		show('v', P.x + tx * vL, P.y + ty * vL, this.on.v, 12);
		show('at', P.x + tx * atL, P.y + ty * atL, this.on.at && Math.abs(at) > 1e-9);
		show('an', P.x + ux * anL, P.y + uy * anL, this.on.an);
		// La total, suma de las dos componentes (con la misma escala).
		let ax = tx * at * PX_A + ux * an * PX_A,
			ay = ty * at * PX_A + uy * an * PX_A;
		const aL = Math.hypot(ax, ay);
		if (aL > CAP) (ax *= CAP / aL), (ay *= CAP / aL);
		show('a', P.x + ax, P.y + ay, this.on.a && a > 1e-9, 12);
		const lab = (txt: string, x: number, y: number, cls: string) =>
			(el('text', { x, y: y + 5, class: cls, 'text-anchor': 'middle' }, this.dyn).textContent = txt);
		if (this.on.v && vL > 14) lab('v', P.x + tx * (vL + 16), P.y + ty * (vL + 16), 'lbl-s');
		if (this.on.at && Math.abs(atL) > 14) lab('aₜ', P.x + tx * (atL + Math.sign(atL) * 16) - ux * 16, P.y + ty * (atL + Math.sign(atL) * 16) - uy * 16, 'lbl-a');
		if (this.on.an && anL > 18) lab('aₙ', P.x + ux * anL * 0.55 - tx * 16, P.y + uy * anL * 0.55 - ty * 16, 'lbl-a');
		if (this.on.a && Math.hypot(ax, ay) > 18) {
			const k = (Math.hypot(ax, ay) + 16) / Math.hypot(ax, ay);
			lab('a', P.x + ax * k, P.y + ay * k, 'lbl-v');
		}

		// Lecturas
		const out = (k: string, txt: string) => {
			const o = this.querySelector(`[data-out="${k}"]`);
			if (o) o.textContent = txt;
		};
		const tE = this.tEnd();
		const state =
			Math.abs(al) < 1e-9
				? 'α = 0: és un MCU (ω constant).'
				: al < 0 && t >= tE - 1e-6 && tE < T_MAX
					? `Aturat a t = ${fmt(tE)} s, després de ${fmt(phi / TAU)} voltes.`
					: al < 0
						? 'α < 0: el gir es frena (aₜ en contra de v).'
						: t >= tE - 1e-6 && tE < T_MAX
							? `S’atura la simulació a ω = ${fmtTrim(W_MAX, 0)} rad/s perquè les fletxes hi càpiguen.`
							: 'α > 0: el gir s’accelera (aₜ a favor de v).';
		out('state', state);
		out('t', `${fmt(t)} s`);
		out('w', `ω = ω₀ + α·t = ${fmtTrim(w0, 2)} + ${fmtTrim(al, 2)} · ${fmt(t)} = ${fmt(w)} rad/s`);
		out('phi', `φ = ω₀·t + ½·α·t² = ${fmt(phi)} rad = ${fmt(phi / TAU)} voltes`);
		out('v', `v = ω·R = ${fmt(w)} · ${fmtTrim(R, 2)} = ${fmt(v)} m/s`);
		out('at', `aₜ = α·R = ${fmtTrim(al, 2)} · ${fmtTrim(R, 2)} = ${fmt(at)} m/s² (constant)`);
		out('an', `aₙ = ω²·R = ${fmt(w)}² · ${fmtTrim(R, 2)} = ${fmt(an)} m/s² (creix amb ω²)`);
		out('a', `a = √(aₜ² + aₙ²) = ${fmt(a)} m/s² · ${fmtTrim(accelAngleToRadiusDeg(at, an), 0)}° amb el radi`);
		out('cap', Math.max(Math.abs(at), an, a) * PX_A > CAP || v * PX_V > CAP ? 'Alguna fletxa és tan llarga que es retalla (fora d’escala).' : '');
		this.q('[data-out="cap"]').toggleAttribute('hidden', !(Math.max(Math.abs(at), an, a) * PX_A > CAP || v * PX_V > CAP));
		this.plotW.setCursor(t);
		this.plotPhi.setCursor(t);
	}
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const set = (c: SVGCircleElement, x: number, y: number) => {
	c.setAttribute('cx', x.toFixed(1));
	c.setAttribute('cy', y.toFixed(1));
};

customElements.define('accelerated-lab', AcceleratedLab);
