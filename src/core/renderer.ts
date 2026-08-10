import { RNG } from "./seed";
import type { TokenTraits } from "./token";
import type { Organism, OrganismType, MicroParticle, Colony } from "./organism";

const MAX_ORGANISMS = 260;
const MICRO_PARTICLES = 350;

export class Renderer {
	private ctx: CanvasRenderingContext2D;
	private rng: RNG;

	private organisms: Organism[] = [];
	private particles: MicroParticle[] = [];
	private colonies: Colony[] = [];

	private nextOrganismId = 0;

	private previousTime = 0;
	private elapsed = 0;

	private destroyed = false;

	constructor(
		private canvas: HTMLCanvasElement,
		private traits: TokenTraits,
	) {
		const ctx = canvas.getContext("2d");

		if (!ctx) {
			throw new Error("Unable to create 2D canvas context.");
		}

		this.ctx = ctx;

		this.rng = new RNG(traits.artSeed);

		this.createColonies();
		this.createInitialOrganisms();
		this.createMicroParticles();
	}

	// =========================================================
	// PUBLIC
	// =========================================================

	public start() {
		this.destroyed = false;
		this.previousTime = 0;

		requestAnimationFrame(this.animate);
	}

	public destroy() {
		this.destroyed = true;
	}

	// =========================================================
	// MAIN LOOP
	// =========================================================

	private animate = (timestamp: number) => {
		if (this.destroyed) {
			return;
		}

		if (this.previousTime === 0) {
			this.previousTime = timestamp;
		}

		const delta = Math.min((timestamp - this.previousTime) / 1000, 0.04);

		this.previousTime = timestamp;

		this.elapsed += delta;

		this.update(delta);
		this.draw();

		requestAnimationFrame(this.animate);
	};

	// =========================================================
	// UPDATE
	// =========================================================

	private update(delta: number) {
		this.updateColonies(delta);
		this.updateParticles(delta);
		this.updateOrganisms(delta);

		/*
		 * Keep the ecosystem alive.
		 *
		 * If too many organisms disappear,
		 * slowly repopulate it.
		 */
		if (this.organisms.length < 90) {
			this.spawnNearColony();
		}
	}

	// =========================================================
	// COLONIES
	// =========================================================

	private createColonies() {
		const humidity = this.traits.humidity;

		const count = Math.round(
			5 + Math.max(0, Math.min(5, (humidity - 45) / 10)),
		);

		for (let i = 0; i < count; i++) {
			this.colonies.push({
				x: this.rng.range(this.canvas.width * 0.12, this.canvas.width * 0.88),

				y: this.rng.range(this.canvas.height * 0.12, this.canvas.height * 0.88),

				radius: this.rng.range(70, 150),

				strength: this.rng.range(0.4, 1),

				phase: this.rng.range(0, Math.PI * 2),

				color: this.rng.pick(this.traits.palette.colors),
			});
		}
	}

	private updateColonies(delta: number) {
		for (const colony of this.colonies) {
			/*
			 * Extremely slow colony expansion.
			 */
			colony.radius += delta * 0.025;

			/*
			 * Very slow movement of the
			 * colony center.
			 */
			colony.x += Math.cos(this.elapsed * 0.025 + colony.phase) * delta * 0.4;

			colony.y += Math.sin(this.elapsed * 0.019 + colony.phase) * delta * 0.4;

			/*
			 * Keep colonies on canvas.
			 */
			colony.x = Math.max(
				colony.radius * 0.5,
				Math.min(this.canvas.width - colony.radius * 0.5, colony.x),
			);

			colony.y = Math.max(
				colony.radius * 0.5,
				Math.min(this.canvas.height - colony.radius * 0.5, colony.y),
			);
		}
	}

	// =========================================================
	// ORGANISM CREATION
	// =========================================================

	private createInitialOrganisms() {
		const humidity = this.traits.humidity;

		const count = Math.min(
			MAX_ORGANISMS,
			Math.round(120 + (humidity - 45) * 2),
		);

		for (let i = 0; i < count; i++) {
			this.spawnNearColony();
		}
	}

	private spawnNearColony() {
		const colony = this.rng.pick(this.colonies);

		const angle = this.rng.range(0, Math.PI * 2);

		/*
		 * sqrt(random) gives a denser
		 * distribution toward the center.
		 */
		const distance = Math.sqrt(this.rng.next()) * colony.radius * 0.9;

		const x = colony.x + Math.cos(angle) * distance;

		const y = colony.y + Math.sin(angle) * distance;

		this.organisms.push(this.createOrganism(x, y, 0));
	}

	private createOrganism(
		x: number,
		y: number,
		generation: number,
		inheritedType?: OrganismType,
		inheritedColor?: string,
	): Organism {
		const species = this.traits.species;

		let type: OrganismType;

		if (inheritedType) {
			type = inheritedType;
		} else if (species === "Yeast") {
			type = this.rng.next() < 0.72 ? "cell" : "blob";
		} else if (species === "Lactobacillus") {
			type = this.rng.next() < 0.7 ? "chain" : "capsule";
		} else if (species === "Bacillus") {
			type = this.rng.next() < 0.65 ? "capsule" : "chain";
		} else if (species === "Acetobacter") {
			type = this.rng.next() < 0.65 ? "filament" : "chain";
		} else {
			const roll = this.rng.next();

			if (roll < 0.25) {
				type = "cell";
			} else if (roll < 0.5) {
				type = "capsule";
			} else if (roll < 0.75) {
				type = "chain";
			} else {
				type = "blob";
			}
		}

		const temperature = this.traits.temperature;

		/*
		 * Determines how active the culture is.
		 */
		const metabolism = Math.max(
			0.55,
			Math.min(1.5, 0.65 + (temperature - 10) / 30),
		);

		const radius =
			type === "capsule" || type === "chain"
				? this.rng.range(3, 5.5)
				: this.rng.range(4, 8);

		const color = inheritedColor ?? this.rng.pick(this.traits.palette.colors);

		return {
			id: this.nextOrganismId++,

			x,
			y,

			/*
			 * Slow movement.
			 */
			vx: this.rng.range(-0.018, 0.018),

			vy: this.rng.range(-0.018, 0.018),

			radius,

			/*
			 * Organisms repeatedly grow
			 * until reaching this size.
			 */
			maxRadius: radius * this.rng.range(2.2, 3.8),

			length:
				type === "capsule" || type === "filament"
					? radius * this.rng.range(2.5, 4.5)
					: radius,

			angle: this.rng.range(0, Math.PI * 2),

			angularVelocity: this.rng.range(-0.002, 0.002) * metabolism,

			color,

			phase: this.rng.range(0, Math.PI * 2),

			pulseSpeed: this.rng.range(0.35, 0.8),

			/*
			 * This controls actual growth.
			 */
			growthSpeed: this.rng.range(0.015, 0.035) * metabolism,

			wobble: this.rng.range(0.2, 0.7),

			age: 0,

			/*
			 * Long lifespan.
			 */
			lifespan: this.rng.range(80, 180),

			generation,

			type,

			chainLength: type === "chain" ? this.rng.int(3, 8) : 1,

			irregularity: this.rng.range(0.08, 0.28),

			/*
			 * Yeast budding.
			 */
			budding: type === "cell" ? this.rng.range(0, 1) : 0,

			alive: true,
		};
	}

	// =========================================================
	// ORGANISM EVOLUTION
	// =========================================================

	private updateOrganisms(delta: number) {
		/*
		 * Work on a copy because organisms
		 * can divide while we're iterating.
		 */
		const current = [...this.organisms];

		for (const organism of current) {
			if (!organism.alive) {
				continue;
			}

			organism.age += delta;

			/*
			 * -----------------------------------------------------
			 * 1. BIOLOGICAL PULSE
			 * -----------------------------------------------------
			 *
			 * Every organism continuously changes
			 * size instead of remaining static.
			 */
			const pulse =
				1 +
				Math.sin(this.elapsed * organism.pulseSpeed + organism.phase) * 0.035;

			/*
			 * -----------------------------------------------------
			 * 2. SLOW DRIFT
			 * -----------------------------------------------------
			 */

			const drift = this.elapsed * organism.wobble + organism.phase;

			organism.vx += Math.cos(drift) * 0.0008 * delta;

			organism.vy += Math.sin(drift * 0.73) * 0.0008 * delta;

			organism.vx *= 0.992;

			organism.vy *= 0.992;

			organism.x += organism.vx * 30;

			organism.y += organism.vy * 30;

			/*
			 * -----------------------------------------------------
			 * 3. ROTATION
			 * -----------------------------------------------------
			 */

			organism.angle += organism.angularVelocity * 30;

			/*
			 * -----------------------------------------------------
			 * 4. ACTUAL GROWTH
			 * -----------------------------------------------------
			 */

			organism.radius += organism.growthSpeed * delta * 0.8;

			if (organism.type === "capsule" || organism.type === "filament") {
				organism.length += organism.growthSpeed * delta * 1.2;
			}

			/*
			 * -----------------------------------------------------
			 * 5. YEAST BUDDING
			 * -----------------------------------------------------
			 */

			if (organism.type === "cell") {
				organism.budding += delta * 0.004;

				if (organism.budding > 1) {
					organism.budding = 0;

					this.createBud(organism);
				}
			}

			/*
			 * -----------------------------------------------------
			 * 6. DIVISION
			 * -----------------------------------------------------
			 */

			if (organism.radius >= organism.maxRadius) {
				this.divide(organism);
			}

			/*
			 * -----------------------------------------------------
			 * 7. DEATH / RECYCLING
			 * -----------------------------------------------------
			 */

			if (organism.age > organism.lifespan) {
				organism.alive = false;
			}

			/*
			 * Keep inside canvas.
			 */
			this.keepInside(organism);
		}

		/*
		 * Remove dead organisms.
		 */
		this.organisms = this.organisms.filter((organism) => organism.alive);

		/*
		 * Prevent runaway population.
		 */
		if (this.organisms.length > MAX_ORGANISMS) {
			this.organisms.splice(MAX_ORGANISMS);
		}
	}

	// =========================================================
	// BUDDING
	// =========================================================

	private createBud(parent: Organism) {
		if (this.organisms.length >= MAX_ORGANISMS) {
			return;
		}

		const angle = parent.phase + this.elapsed * 0.2;

		const distance = parent.radius * 1.4;

		const child = this.createOrganism(
			parent.x + Math.cos(angle) * distance,

			parent.y + Math.sin(angle) * distance,

			parent.generation + 1,

			"cell",

			parent.color,
		);

		child.radius *= 0.45;

		child.maxRadius = parent.maxRadius * 0.8;

		child.vx += Math.cos(angle) * 0.015;

		child.vy += Math.sin(angle) * 0.015;

		this.organisms.push(child);
	}

	// =========================================================
	// CELL DIVISION
	// =========================================================

	private divide(parent: Organism) {
		if (this.organisms.length >= MAX_ORGANISMS - 2) {
			parent.radius *= 0.65;

			return;
		}

		const angle = this.rng.range(0, Math.PI * 2);

		const distance = parent.radius * 1.6;

		const childA = this.createOrganism(
			parent.x + Math.cos(angle) * distance,

			parent.y + Math.sin(angle) * distance,

			parent.generation + 1,

			parent.type,

			parent.color,
		);

		const childB = this.createOrganism(
			parent.x - Math.cos(angle) * distance,

			parent.y - Math.sin(angle) * distance,

			parent.generation + 1,

			parent.type,

			parent.color,
		);

		childA.radius *= 0.62;

		childB.radius *= 0.62;

		childA.length *= 0.75;

		childB.length *= 0.75;

		childA.vx += Math.cos(angle) * 0.02;

		childA.vy += Math.sin(angle) * 0.02;

		childB.vx -= Math.cos(angle) * 0.02;

		childB.vy -= Math.sin(angle) * 0.02;

		parent.alive = false;

		this.organisms.push(childA, childB);
	}

	// =========================================================
	// PARTICLES
	// =========================================================

	private createMicroParticles() {
		for (let i = 0; i < MICRO_PARTICLES; i++) {
			this.particles.push({
				x: this.rng.range(0, this.canvas.width),

				y: this.rng.range(0, this.canvas.height),

				vx: this.rng.range(-0.012, 0.012),

				vy: this.rng.range(-0.012, 0.012),

				size: this.rng.range(0.5, 1.8),

				alpha: this.rng.range(0.12, 0.4),

				phase: this.rng.range(0, Math.PI * 2),
			});
		}
	}

	private updateParticles(delta: number) {
		for (const particle of this.particles) {
			const wave = this.elapsed * 0.12 + particle.phase;

			particle.vx += Math.cos(wave) * 0.0004 * delta;

			particle.vy += Math.sin(wave * 1.2) * 0.0004 * delta;

			particle.vx *= 0.995;

			particle.vy *= 0.995;

			particle.x += particle.vx * 30;

			particle.y += particle.vy * 30;

			if (particle.x < 0) {
				particle.x = this.canvas.width;
			}

			if (particle.x > this.canvas.width) {
				particle.x = 0;
			}

			if (particle.y < 0) {
				particle.y = this.canvas.height;
			}

			if (particle.y > this.canvas.height) {
				particle.y = 0;
			}
		}
	}

	// =========================================================
	// BOUNDARY
	// =========================================================

	private keepInside(organism: Organism) {
		const margin = Math.max(organism.radius, organism.length / 2);

		if (organism.x < margin) {
			organism.x = margin;

			organism.vx = Math.abs(organism.vx);
		}

		if (organism.x > this.canvas.width - margin) {
			organism.x = this.canvas.width - margin;

			organism.vx = -Math.abs(organism.vx);
		}

		if (organism.y < margin) {
			organism.y = margin;

			organism.vy = Math.abs(organism.vy);
		}

		if (organism.y > this.canvas.height - margin) {
			organism.y = this.canvas.height - margin;

			organism.vy = -Math.abs(organism.vy);
		}
	}

	// =========================================================
	// DRAW
	// =========================================================

	private draw() {
		const ctx = this.ctx;

		ctx.fillStyle = this.backgroundColor();

		ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

		this.drawColonyStructures();

		this.drawMicroParticles();

		for (const organism of this.organisms) {
			this.drawOrganism(organism);
		}
	}

	// =========================================================
	// COLONY STRUCTURES
	// =========================================================

	private drawColonyStructures() {
		const ctx = this.ctx;

		for (const colony of this.colonies) {
			const pulse = 1 + Math.sin(this.elapsed * 0.12 + colony.phase) * 0.018;

			const radius = colony.radius * pulse;

			const gradient = ctx.createRadialGradient(
				colony.x,
				colony.y,
				0,
				colony.x,
				colony.y,
				radius,
			);

			gradient.addColorStop(0, this.withAlpha(colony.color, 0.055));

			gradient.addColorStop(0.45, this.withAlpha(colony.color, 0.025));

			gradient.addColorStop(1, this.withAlpha(colony.color, 0));

			ctx.fillStyle = gradient;

			ctx.beginPath();

			ctx.arc(colony.x, colony.y, radius, 0, Math.PI * 2);

			ctx.fill();
		}
	}

	// =========================================================
	// PARTICLES DRAW
	// =========================================================

	private drawMicroParticles() {
		const ctx = this.ctx;

		for (let i = 0; i < this.particles.length; i++) {
			const particle = this.particles[i];

			/*
			 * IMPORTANT:
			 *
			 * Do not use RNG here.
			 *
			 * The previous renderer did this
			 * and consumed random numbers
			 * during rendering.
			 *
			 * Now particle colors are deterministic.
			 */

			const color =
				this.traits.palette.colors[i % this.traits.palette.colors.length];

			ctx.fillStyle = this.withAlpha(color, particle.alpha);

			ctx.beginPath();

			ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);

			ctx.fill();
		}
	}

	// =========================================================
	// ORGANISM DRAW
	// =========================================================

	private drawOrganism(organism: Organism) {
		const ctx = this.ctx;

		/*
		 * Continuous pulse.
		 */
		const pulse =
			1 + Math.sin(this.elapsed * organism.pulseSpeed + organism.phase) * 0.05;

		const radius = organism.radius * pulse;

		ctx.save();

		ctx.translate(organism.x, organism.y);

		ctx.rotate(organism.angle);

		/*
		 * Soft biological glow.
		 */
		ctx.shadowColor = organism.color;

		ctx.shadowBlur = Math.max(1, radius * 0.65);

		ctx.fillStyle = this.withAlpha(organism.color, 0.76);

		this.createBodyPath(organism, radius);

		ctx.fill();

		ctx.shadowBlur = 0;

		/*
		 * Membrane.
		 */
		ctx.strokeStyle = this.withAlpha(organism.color, 0.95);

		ctx.lineWidth = Math.max(0.5, radius * 0.08);

		this.createBodyPath(organism, radius);

		ctx.stroke();

		this.drawInternalStructure(organism, radius);

		/*
		 * Budding yeast.
		 */
		if (organism.type === "cell") {
			this.drawBud(organism, radius);
		}

		ctx.restore();
	}

	// =========================================================
	// MORPHOLOGY
	// =========================================================

	private createBodyPath(organism: Organism, radius: number) {
		switch (organism.type) {
			case "capsule":
				this.drawCapsule(organism, radius);
				break;

			case "chain":
				this.drawChain(organism, radius);
				break;

			case "filament":
				this.drawFilament(organism, radius);
				break;

			case "blob":
				this.drawBlob(organism, radius);
				break;

			default:
				this.drawCell(radius);
		}
	}

	private drawCell(radius: number) {
		const ctx = this.ctx;

		ctx.beginPath();

		ctx.arc(0, 0, radius, 0, Math.PI * 2);

		ctx.closePath();
	}

	// =========================================================
	// CAPSULE
	// =========================================================

	private drawCapsule(organism: Organism, radius: number) {
		const ctx = this.ctx;

		ctx.beginPath();

		ctx.roundRect(
			-organism.length / 2,
			-radius,
			organism.length,
			radius * 2,
			radius,
		);

		ctx.closePath();
	}

	// =========================================================
	// CHAIN
	// =========================================================

	private drawChain(organism: Organism, radius: number) {
		const ctx = this.ctx;

		const count = organism.chainLength;

		const spacing = radius * 1.45;

		const total = (count - 1) * spacing;

		const start = -total / 2;

		/*
		 * The chain bends slowly over time.
		 *
		 * This makes it feel alive instead
		 * of looking like static beads.
		 */
		for (let i = 0; i < count; i++) {
			const offset = start + i * spacing;

			const bend =
				Math.sin(this.elapsed * 0.25 + organism.phase + i * 0.5) *
				radius *
				0.8 *
				(i / count);

			ctx.beginPath();

			ctx.arc(
				offset,
				bend,
				radius * (0.9 + Math.sin(organism.phase + i) * 0.05),
				0,
				Math.PI * 2,
			);

			ctx.fill();

			ctx.stroke();
		}
	}

	// =========================================================
	// FILAMENT
	// =========================================================

	private drawFilament(organism: Organism, radius: number) {
		const ctx = this.ctx;

		const length = organism.length * 3;

		const segments = 28;

		/*
		 * Slow time-based wave.
		 */
		const waveTime = this.elapsed * 0.3;

		ctx.beginPath();

		for (let i = 0; i <= segments; i++) {
			const t = i / segments;

			const x = -length / 2 + t * length;

			const amplitude = radius * (0.5 + 0.35 * Math.sin(organism.phase));

			const y =
				Math.sin(t * Math.PI * 3.5 + organism.phase + waveTime) * amplitude;

			if (i === 0) {
				ctx.moveTo(x, y);
			} else {
				ctx.lineTo(x, y);
			}
		}

		ctx.lineWidth = radius * 0.8;

		ctx.lineCap = "round";
	}

	// =========================================================
	// BLOB
	// =========================================================

	private drawBlob(organism: Organism, radius: number) {
		const ctx = this.ctx;

		const points = 24;

		ctx.beginPath();

		for (let i = 0; i <= points; i++) {
			const angle = (i / points) * Math.PI * 2;

			/*
			 * Multi-frequency deformation
			 * creates organic morphology.
			 */
			const wave1 = Math.sin(angle * 3 + organism.phase + this.elapsed * 0.25);

			const wave2 = Math.sin(angle * 5 - organism.phase + this.elapsed * 0.18);

			const deformation =
				1 +
				wave1 * organism.irregularity * 0.6 +
				wave2 * organism.irregularity * 0.3;

			const x = Math.cos(angle) * radius * deformation;

			const y = Math.sin(angle) * radius * deformation;

			if (i === 0) {
				ctx.moveTo(x, y);
			} else {
				ctx.lineTo(x, y);
			}
		}

		ctx.closePath();
	}

	// =========================================================
	// BUD
	// =========================================================

	private drawBud(organism: Organism, radius: number) {
		/*
		 * Bud appears gradually.
		 */
		const budAmount = Math.min(1, organism.budding);

		if (budAmount < 0.15) {
			return;
		}

		const ctx = this.ctx;

		const angle = organism.phase + 0.7;

		const distance = radius * (0.65 + budAmount * 0.8);

		const budRadius = radius * 0.25 * budAmount;

		ctx.fillStyle = this.withAlpha(organism.color, 0.72);

		ctx.beginPath();

		ctx.arc(
			Math.cos(angle) * distance,

			Math.sin(angle) * distance,

			budRadius,

			0,
			Math.PI * 2,
		);

		ctx.fill();
	}

	// =========================================================
	// INTERNAL STRUCTURE
	// =========================================================

	private drawInternalStructure(organism: Organism, radius: number) {
		if (organism.type === "filament") {
			return;
		}

		const ctx = this.ctx;

		const colors = this.traits.palette.colors;

		const innerColor = colors[1 % colors.length];

		/*
		 * Internal nucleus/body.
		 */
		ctx.fillStyle = this.withAlpha(innerColor, 0.5);

		ctx.beginPath();

		ctx.arc(radius * 0.12, -radius * 0.08, radius * 0.22, 0, Math.PI * 2);

		ctx.fill();

		/*
		 * Small granules.
		 */
		for (let i = 0; i < 3; i++) {
			const angle = organism.phase + i * 2.1 + this.elapsed * 0.05;

			const distance = radius * 0.38;

			ctx.fillStyle = this.withAlpha("#ffffff", 0.18);

			ctx.beginPath();

			ctx.arc(
				Math.cos(angle) * distance,

				Math.sin(angle) * distance,

				Math.max(0.5, radius * 0.055),

				0,
				Math.PI * 2,
			);

			ctx.fill();
		}
	}

	// =========================================================
	// BACKGROUND
	// =========================================================

	private backgroundColor() {
		switch (this.traits.environment) {
			case "Dark Cellar":
				return "#080607";

			case "Warm & Humid":
				return "#0b1008";

			case "Cool & Humid":
				return "#071012";

			case "Warm & Dry":
				return "#120d08";

			case "Cool & Dry":
				return "#090d12";

			default:
				return "#08090a";
		}
	}

	// =========================================================
	// COLOR
	// =========================================================

	private withAlpha(hex: string, alpha: number) {
		const value = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
			.toString(16)
			.padStart(2, "0");

		/*
		 * Supports normal #RRGGBB.
		 */
		if (hex.length === 7) {
			return hex + value;
		}

		return hex;
	}
}
