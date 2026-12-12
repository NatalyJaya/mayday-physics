// Vocabulario común de la plataforma: etapas de la metodología, niveles de
// dificultad, habilidades y procedencia de los ejercicios. El esquema del
// contenido (content.config.ts) y la interfaz leen de aquí, así que para
// añadir una habilidad nueva basta con añadirla en este archivo.

/** Las seis etapas de la metodología. Todos los temas siguen este orden. */
export const STAGES = [
	{
		id: 'fenomeno',
		titulo: 'Entén el fenomen',
		corto: 'Fenomen',
		pregunta: 'Què està passant?',
		descripcion: 'Abans de qualsevol fórmula: què passa físicament, amb situacions reals i animacions.',
	},
	{
		id: 'variables',
		titulo: 'Coneix les variables',
		corto: 'Variables',
		pregunta: 'Què mesurem?',
		descripcion: 'Què representa cada magnitud, en quines unitats es mesura i què canvia si la modifiques.',
	},
	{
		id: 'ecuaciones',
		titulo: 'Comprèn les equacions',
		corto: 'Equacions',
		pregunta: 'D’on surten?',
		descripcion: 'Com es dedueixen, què suposen, quan fer-les servir i, sobretot, quan no.',
	},
	{
		id: 'visualiza',
		titulo: 'Visualitza i experimenta',
		corto: 'Laboratori',
		pregunta: 'Què passa si…?',
		descripcion: 'Canvia les variables a la simulació i comprova el que prediuen les equacions.',
	},
	{
		id: 'aplica',
		titulo: 'Aplica: exemples guiats',
		corto: 'Exemples',
		pregunta: 'Com es planteja?',
		descripcion: 'Problemes típics resolts pas a pas, explicant el perquè de cada pas.',
	},
	{
		id: 'practica',
		titulo: 'Practica pel teu compte',
		corto: 'Pràctica',
		pregunta: 'En sé fer-ho sol?',
		descripcion: 'Exercicis de dificultat creixent amb pistes, correcció i solució explicada.',
	},
] as const;

export type StageId = (typeof STAGES)[number]['id'];
export const STAGE_IDS = STAGES.map((s) => s.id) as [StageId, ...StageId[]];
export const LESSON_STAGE_IDS = STAGE_IDS.filter((s) => s !== 'practica') as [StageId, ...StageId[]];

export const DIFFICULTIES = {
	basico: { label: 'Bàsic', nivel: 1, descripcion: 'Entendre els conceptes i aplicar una equació de manera directa.' },
	intermedio: { label: 'Intermedi', nivel: 2, descripcion: 'Combinar conceptes i interpretar la situació física.' },
	avanzado: { label: 'Avançat', nivel: 3, descripcion: 'Problemes de diversos passos que exigeixen raonar el plantejament.' },
	examen: { label: 'Tipus examen', nivel: 4, descripcion: 'Problemes complets com els dels exàmens de 1r de Batxillerat.' },
} as const;
export type DifficultyId = keyof typeof DIFFICULTIES;
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES) as [DifficultyId, ...DifficultyId[]];

export const SKILLS = {
	conceptual: { label: 'Comprensió conceptual', corto: 'Conceptes' },
	matematicas: { label: 'Manipulació matemàtica', corto: 'Matemàtiques' },
	unidades: { label: 'Canvi d’unitats', corto: 'Unitats' },
	vectores: { label: 'Descomposició vectorial', corto: 'Vectors' },
	graficas: { label: 'Interpretació de gràfiques', corto: 'Gràfiques' },
	planteamiento: { label: 'Plantejament del problema', corto: 'Plantejament' },
	multipaso: { label: 'Raonament en diversos passos', corto: 'Diversos passos' },
} as const;
export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as [SkillId, ...SkillId[]];

export const ORIGINS = {
	alumno: { label: 'Del quadern de classe', descripcion: 'Exercici del material de l’alumne.' },
	original: { label: 'Original', descripcion: 'Creat per a aquesta plataforma.' },
	externo: { label: 'Font externa', descripcion: 'Adaptat d’un recurs amb llicència oberta.' },
} as const;
export type OriginId = keyof typeof ORIGINS;
export const ORIGIN_IDS = Object.keys(ORIGINS) as [OriginId, ...OriginId[]];

export const TOPIC_STATUS = {
	disponible: { label: 'Disponible' },
	proximamente: { label: 'Properament' },
} as const;
export type TopicStatus = keyof typeof TOPIC_STATUS;
