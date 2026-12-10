// Utilidades geométricas para las simulaciones de movimiento circular.
// Ángulos en radianes con el convenio de trigonometría (0 a la derecha,
// positivo en sentido antihorario). El eje Y del SVG apunta hacia abajo.

/** Punto de una circunferencia de centro (cx, cy) y radio r, en píxeles. */
export const polar = (cx: number, cy: number, r: number, a: number) => ({ x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) });

/** Arco de circunferencia desde el ángulo a hasta b (en el sentido de a → b). Hasta casi una vuelta. */
export function arcPath(cx: number, cy: number, r: number, a: number, b: number) {
	const d = Math.max(-Math.PI * 2 + 1e-3, Math.min(Math.PI * 2 - 1e-3, b - a));
	const A = polar(cx, cy, r, a),
		B = polar(cx, cy, r, a + d);
	return `M${A.x.toFixed(1)} ${A.y.toFixed(1)}A${r} ${r} 0 ${Math.abs(d) > Math.PI ? 1 : 0} ${d > 0 ? 0 : 1} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`;
}

/** Sector circular (para sombrear el ángulo barrido). */
export function sectorPath(cx: number, cy: number, r: number, a: number, b: number) {
	if (Math.abs(b - a) < 1e-4) return '';
	return `M${cx} ${cy}L${arcPath(cx, cy, r, a, b).slice(1)}Z`;
}

/** Ángulo reducido a [0, 2π). */
export const wrap = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
