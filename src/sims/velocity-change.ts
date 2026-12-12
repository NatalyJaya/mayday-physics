// ¿Por qué hay aceleración si la rapidez no cambia? Se comparan los vectores
// velocidad en dos instantes separados Δt. Los dos miden lo mismo, pero
// apuntan en direcciones distintas: su diferencia Δv no es cero y apunta
// hacia el centro. Cuanto menor es Δt, más se acerca |Δv|/Δt a v²/R.
import { deltaVMagnitude, linearSpeed, normalAccel } from '../lib/physics/circular';
import { fmt, fmtTrim } from '../lib/format';
import { arrow, clear, el, updateArrow } from './core/svg';
import { arcPath, polar } from './core/circle';

const R = 2; // m
const OMEGA = 2; // rad/s → v = 4 m/s, aₙ = 8 m/s²
const CX = 170,
	CY = 200,
	RP = 120; // px
const PXV = 22; // px por m/s
const TX = 470,
	TY = 230; // origen común del triángulo de velocidades

class VelocityChange extends HTMLElement {
	private dphiDeg = 60;
	private svg!: SVGSVGElement;
	private dyn!: SVGGElement;
	private ar!: Record<'v1' | 'v2' | 'u1' | 'u2' | 'dv' | 'dvc', SVGGElement>;

	connectedCallback() {
		if (this.dataset.ready) return;
		this.dataset.ready = '1';
		this.svg = this.querySelector('svg')!;
		this.dyn = el('g', {}, this.svg);
		const g = el('g', {}, this.svg);
		this.ar = {
			v1: arrow(g, 'a-vy'),
			v2: arrow(g, 'a-vy'),
			u1: arrow(g, 'a-vy'),
			u2: arrow(g, 'a-vy'),
			dv: arrow(g, 'a-g'),
			dvc: arrow(g, 'a-g'),
		};
		const r = this.querySelector<HTMLInputElement>('input[type=range]')!;
		r.value = String(this.dphiDeg);
		r.addEventListener('input', () => {
			this.dphiDeg = Number(r.value);
			this.render();
		});
		this.render();
	}

	private render() {
		const d = (this.dphiDeg * Math.PI) / 180;
		const a1 = Math.PI / 2 - d / 2,
			a2 = Math.PI / 2 + d / 2; // simétricos respecto a la vertical
		const v = linearSpeed(OMEGA, R);
		const L = v * PXV;
		const tan = (a: number) => ({ x: -Math.sin(a), y: -Math.cos(a) }); // tangente antihoraria en píxeles
		const P1 = polar(CX, CY, RP, a1),
			P2 = polar(CX, CY, RP, a2);
		const t1 = tan(a1),
			t2 = tan(a2);
		clear(this.dyn);
		el('circle', { cx: CX, cy: CY, r: RP, class: 'mc-path' }, this.dyn);
		el('path', { d: arcPath(CX, CY, RP, a1, a2), class: 'mc-arc', opacity: 0.6 }, this.dyn);
		el('circle', { cx: CX, cy: CY, r: 4, class: 'mc-center' }, this.dyn);
		el('line', { x1: CX, y1: CY, x2: P1.x, y2: P1.y, class: 'mc-radius' }, this.dyn);
		el('line', { x1: CX, y1: CY, x2: P2.x, y2: P2.y, class: 'mc-radius' }, this.dyn);
		el('path', { d: arcPath(CX, CY, 30, a1, a2), class: 'mc-ang' }, this.dyn);
		const ml = polar(CX, CY, 48, Math.PI / 2);
		el('text', { x: ml.x, y: ml.y + 4, class: 'lbl-w', 'text-anchor': 'middle' }, this.dyn).textContent = 'Δφ';
		for (const [P, t, lab] of [
			[P1, t1, 'v₁'],
			[P2, t2, 'v₂'],
		] as const) {
			el('circle', { cx: P.x, cy: P.y, r: 7, class: 'mc-ball' }, this.dyn);
			el('text', { x: P.x + t.x * (L + 16), y: P.y + t.y * (L + 16) + 5, class: 'lbl-s', 'text-anchor': 'middle' }, this.dyn).textContent = lab;
		}
		updateArrow(this.ar.v1, P1.x, P1.y, P1.x + t1.x * L, P1.y + t1.y * L, 11);
		updateArrow(this.ar.v2, P2.x, P2.y, P2.x + t2.x * L, P2.y + t2.y * L, 11);
		// Δv dibujado en el punto medio del arco: apunta al centro
		const dv = deltaVMagnitude(v, d);
		const M = polar(CX, CY, RP, Math.PI / 2);
		updateArrow(this.ar.dvc, M.x, M.y, M.x, M.y + Math.min(dv * PXV, RP - 10), 11);
		el('text', { x: M.x + 10, y: M.y + Math.min(dv * PXV, RP - 10) / 2 + 12, class: 'lbl-a' }, this.dyn).textContent = 'Δv';

		// Triángulo: v₁ y v₂ desde el mismo origen; Δv = v₂ − v₁ une sus puntas
		el('text', { x: TX, y: 40, class: 'label', 'text-anchor': 'middle' }, this.dyn).textContent = 'Els dos vectors, des d’un mateix punt';
		el('circle', { cx: TX, cy: TY, r: 4, class: 'mc-center' }, this.dyn);
		const e1 = { x: TX + t1.x * L, y: TY + t1.y * L },
			e2 = { x: TX + t2.x * L, y: TY + t2.y * L };
		updateArrow(this.ar.u1, TX, TY, e1.x, e1.y, 11);
		updateArrow(this.ar.u2, TX, TY, e2.x, e2.y, 11);
		updateArrow(this.ar.dv, e1.x, e1.y, e2.x, e2.y, 11);
		el('text', { x: e1.x + 6, y: e1.y - 8, class: 'lbl-s' }, this.dyn).textContent = 'v₁';
		el('text', { x: e2.x - 6, y: e2.y - 8, class: 'lbl-s', 'text-anchor': 'end' }, this.dyn).textContent = 'v₂';
		el('text', { x: (e1.x + e2.x) / 2, y: Math.max(e1.y, e2.y) + 22, class: 'lbl-a', 'text-anchor': 'middle' }, this.dyn).textContent = 'Δv = v₂ − v₁';

		const dt = d / OMEGA;
		const am = dv / dt;
		const an = normalAccel(OMEGA, R);
		const out = (k: string, txt: string) => (this.querySelector(`[data-out="${k}"]`)!.textContent = txt);
		out('dphi', `${fmtTrim(this.dphiDeg, 0)}° (Δt = ${fmt(dt, 3)} s)`);
		out('dv', `|Δv| = ${fmt(dv)} m/s, encara que |v₁| = |v₂| = ${fmtTrim(v, 1)} m/s`);
		out('am', `|Δv| / Δt = ${fmt(dv)} / ${fmt(dt, 3)} = ${fmt(am)} m/s²`);
		out('an', `v²/R = ${fmtTrim(v, 1)}² / ${fmtTrim(R, 1)} = ${fmt(an)} m/s²  (${fmtTrim((am / an) * 100, 1)} %)`);
	}
}

customElements.define('velocity-change', VelocityChange);
