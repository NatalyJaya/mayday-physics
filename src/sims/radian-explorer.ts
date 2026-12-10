// Explorador del radián: un ángulo se mide por el arco que abarca dividido
// entre el radio, φ = s/R. Si el arco mide lo mismo que el radio, el ángulo
// es de 1 rad. El mismo ángulo con otro radio da otro arco, pero el mismo φ.
import { fmt, fmtTrim } from '../lib/format';
import { clear, el } from './core/svg';
import { arcPath, polar, sectorPath } from './core/circle';

// Centro del viewBox de 460 × 400.
const CX = 230,
	CY = 200;
const PX = 45; // px por unidad de longitud (cm)

class RadianExplorer extends HTMLElement {
	private deg = 120;
	private R = 3;
	private ruler = true;
	private svg!: SVGSVGElement;
	private dyn!: SVGGElement;

	connectedCallback() {
		if (this.dataset.ready) return;
		this.dataset.ready = '1';
		this.svg = this.querySelector('svg')!;
		this.dyn = el('g', {}, this.svg);
		this.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((r) => {
			r.addEventListener('input', () => {
				if (r.dataset.k === 'deg') this.deg = Number(r.value);
				else this.R = Number(r.value);
				this.render();
			});
		});
		const box = this.querySelector<HTMLInputElement>('input[type=checkbox]')!;
		box.checked = this.ruler;
		box.addEventListener('change', () => {
			this.ruler = box.checked;
			this.render();
		});
		this.querySelectorAll<HTMLButtonElement>('button[data-deg]').forEach((b) =>
			b.addEventListener('click', () => {
				this.deg = Number(b.dataset.deg);
				this.render();
			}),
		);
		this.render();
	}

	private render() {
		const phi = (this.deg * Math.PI) / 180;
		const Rp = this.R * PX;
		const s = phi * this.R;
		clear(this.dyn);
		el('circle', { cx: CX, cy: CY, r: Rp, class: 'mc-path' }, this.dyn);
		el('path', { d: sectorPath(CX, CY, Rp, 0, phi), class: 'mc-sector' }, this.dyn);
		el('path', { d: arcPath(CX, CY, 34, 0, Math.max(phi, 0.001)), class: 'mc-ang' }, this.dyn);
		if (phi > 0.01) el('path', { d: arcPath(CX, CY, Rp, 0, phi), class: 'mc-arc' }, this.dyn);
		el('line', { x1: CX, y1: CY, x2: CX + Rp, y2: CY, class: 'mc-radius' }, this.dyn);
		const B = polar(CX, CY, Rp, phi);
		el('line', { x1: CX, y1: CY, x2: B.x, y2: B.y, class: 'mc-radius' }, this.dyn);
		el('circle', { cx: CX, cy: CY, r: 4, class: 'mc-center' }, this.dyn);
		el('text', { x: CX + Rp / 2, y: CY + 20, class: 'label', 'text-anchor': 'middle' }, this.dyn).textContent = `R = ${fmtTrim(this.R, 1)} cm`;
		// Marcas cada radián: trozos de arco que miden lo mismo que el radio
		if (this.ruler) {
			for (let k = 1; k <= 6; k++) {
				const a = k;
				const p1 = polar(CX, CY, Rp - 9, a),
					p2 = polar(CX, CY, Rp + 9, a);
				el('line', { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, class: 'mc-rad-tick', opacity: a <= phi + 1e-6 ? 1 : 0.35 }, this.dyn);
				const pl = polar(CX, CY, Rp + 24, a);
				el('text', { x: pl.x, y: pl.y + 5, class: 'lbl-s', 'text-anchor': 'middle', opacity: a <= phi + 1e-6 ? 1 : 0.45 }, this.dyn).textContent = `${k} rad`;
			}
		}
		const lm = polar(CX, CY, 56, phi / 2);
		el('text', { x: lm.x, y: lm.y + 5, class: 'lbl-w', 'text-anchor': 'middle' }, this.dyn).textContent = 'φ';
		const out = (k: string, txt: string) => (this.querySelector(`[data-out="${k}"]`)!.textContent = txt);
		out('deg', `${fmtTrim(this.deg, 0)}°`);
		out('R', `${fmtTrim(this.R, 1)} cm`);
		out('s', `${fmt(s)} cm`);
		out('phi', `φ = s / R = ${fmt(s)} / ${fmtTrim(this.R, 1)} = ${fmt(phi, 3)} rad`);
		out('conv', `${fmtTrim(this.deg, 0)}° · π/180 = ${fmt(phi, 3)} rad  ·  ${fmt(this.deg / 360, 3)} vueltas`);
		(this.querySelector('input[data-k="deg"]') as HTMLInputElement).value = String(this.deg);
	}
}

customElements.define('radian-explorer', RadianExplorer);
