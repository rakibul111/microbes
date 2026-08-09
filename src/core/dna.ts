import { RNG } from "./seed";
import { palettes } from "./palettes";

export interface DNA {
	seed: number;
	palette: string[];

	particleCount: number;
	baseSize: number;

	speed: number;
	pulseSpeed: number;

	spiralStrength: number;
	waveStrength: number;

	rotationDirection: 1 | -1;
}

export function createDNA(seed: number): DNA {
	const rng = new RNG(seed);

	return {
		seed,

		palette: palettes[Math.floor(rng.next() * palettes.length)],

		particleCount: 450 + Math.floor(rng.next() * 350),

		baseSize: 1.5 + rng.next() * 4,

		speed: 0.15 + rng.next() * 0.5,

		pulseSpeed: 0.3 + rng.next() * 0.8,

		spiralStrength: 0.8 + rng.next() * 1.4,

		waveStrength: 8 + rng.next() * 30,

		rotationDirection: rng.next() > 0.5 ? 1 : -1,
	};
}
