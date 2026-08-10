export type OrganismType = "cell" | "capsule" | "blob" | "chain" | "filament";

export interface Organism {
	id: number;

	x: number;
	y: number;

	vx: number;
	vy: number;

	radius: number;

	maxRadius: number;

	length: number;

	angle: number;

	angularVelocity: number;

	color: string;

	phase: number;

	pulseSpeed: number;

	growthSpeed: number;

	wobble: number;

	age: number;

	lifespan: number;

	generation: number;

	type: OrganismType;

	chainLength: number;

	irregularity: number;

	budding: number;

	alive: boolean;
}

export interface MicroParticle {
	x: number;
	y: number;

	vx: number;
	vy: number;

	size: number;

	alpha: number;

	phase: number;
}

export interface Colony {
	x: number;
	y: number;

	radius: number;

	strength: number;

	phase: number;

	color: string;
}
