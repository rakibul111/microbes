export type OrganismType = "cell" | "capsule" | "blob";

export interface Organism {
	// Unique organism ID
	id: number;

	// Current position
	x: number;
	y: number;

	// Current movement velocity
	vx: number;
	vy: number;

	// Current body size
	radius: number;

	// Size at which the organism divides
	maxRadius: number;

	// Used mainly by capsule organisms
	length: number;

	// Current rotation
	angle: number;

	// Rotation speed
	angularVelocity: number;

	// Organism color
	color: string;

	// Unique animation offset
	phase: number;

	// Pulse animation speed
	pulseSpeed: number;

	// Biological growth speed
	growthSpeed: number;

	// Controls drifting and shape movement
	wobble: number;

	// Current age in seconds
	age: number;

	// Maximum lifetime before disappearing
	lifespan: number;

	// Generation number
	generation: number;

	// Visual and biological species shape
	type: OrganismType;

	// Whether the organism is still active
	alive: boolean;
}
