export type OrganismType = "cell" | "capsule" | "blob" | "chain" | "filament";

export interface Organism {
	id: number;

	x: number;
	y: number;

	vx: number;
	vy: number;


	colonyIndex: number;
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
	divisionCooldown: number;

	lifespan: number;

	generation: number;

	reproductive: boolean;

	type: OrganismType;

	chainLength: number;

	irregularity: number;

	distanceTravelled: number;
	maturityAge: number;
	reproductionDistance: number;
	reproductionCount: number;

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
