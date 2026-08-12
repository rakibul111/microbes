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

	private canvas: HTMLCanvasElement;
	private traits: TokenTraits;

	constructor(canvas: HTMLCanvasElement, traits: TokenTraits) {
		this.canvas = canvas;
		this.traits = traits;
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
		if (this.organisms.length < 35) {
			this.spawnNearColony();
		}
	}

	// =========================================================
	// COLONIES
	// =========================================================

	private createColonies() {
		// 	const humidity = this.traits.humidity;
		// const humidityFactor = Math.max(0, Math.min(1, humidity / 100));

		const count = 3;

		for (let i = 0; i < count; i++) {
			this.colonies.push({
				x: this.rng.range(this.canvas.width * 0.12, this.canvas.width * 0.88),

				y: this.rng.range(this.canvas.height * 0.12, this.canvas.height * 0.88),

				radius: this.rng.range(90, 165),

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
			Math.round(85 + Math.max(0, Math.min(30, (humidity - 45) * 1.2))),
		);

		for (let i = 0; i < count; i++) {
			this.spawnNearColony();
		}
	}

	private spawnNearColony() {
		if (this.colonies.length === 0) return;

		const colonyIndex = this.rng.int(0, this.colonies.length - 1);
		const colony = this.colonies[colonyIndex];

		const angle = this.rng.range(0, Math.PI * 2);

		/*
		 * sqrt(random) gives a denser
		 * distribution toward the center.
		 */
		const distance = Math.sqrt(this.rng.next()) * colony.radius * 0.78;

		const x = colony.x + Math.cos(angle) * distance;

		const y = colony.y + Math.sin(angle) * distance;

		this.organisms.push(
			this.createOrganism(x, y, 0, undefined, undefined, colonyIndex),
		);
	}

	private tokenId = 1;

	private getTokenSeed(tokenId: number): number {
		const id = Math.max(1, Math.min(666, Math.floor(tokenId)));
		let h = (id ^ 0x9e3779b9) >>> 0;
		h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
		h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
		return (h ^ (h >>> 16)) >>> 0;
	}

	public setTokenId(tokenId: number): void {
		this.tokenId = Math.max(1, Math.min(666, Math.floor(tokenId)));
		this.reset(this.getTokenSeed(this.tokenId));
	}

	public generateToken(tokenId: number): void {
		this.setTokenId(tokenId);
	}

	public reset(seed: number): void {
		this.rng = new RNG(seed);
		this.organisms = [];
		this.particles = [];
		this.colonies = [];
		this.nextOrganismId = 0;
		this.previousTime = 0;
		this.elapsed = 0;

		this.createColonies();
		this.createInitialOrganisms();
		this.createMicroParticles();
	}

	private createOrganism(
		x: number,
		y: number,
		generation: number,
		inheritedType?: OrganismType,
		inheritedColor?: string,
		colonyIndex = 0,
		reproductiveOverride?: boolean,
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

		// Only a small minority of the colony is reproductively active.
		// Filaments are structural and do not divide.
		const reproductive = type !== "filament" && this.rng.next() < 0.2;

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
				? this.rng.range(4.2, 6.8)
				: this.rng.range(5.2, 9.0);

		const color = inheritedColor ?? this.rng.pick(this.traits.palette.colors);

		const startingRadius =
			type === "filament" ? radius : radius * this.rng.range(0.52, 0.64);

		return {
			id: this.nextOrganismId++,

			x,
			y,

			colonyIndex,
			/*
			 * Slow movement.
			 */
			vx: this.rng.range(-0.018, 0.018),

			vy: this.rng.range(-0.018, 0.018),

			radius: startingRadius,

			/*
			 * Organisms repeatedly grow
			 * until reaching this size.
			 */
			maxRadius:
				type === "filament" ? radius : radius * this.rng.range(1.6, 1.85),

			length:
				type === "capsule" || type === "filament"
					? radius * this.rng.range(2.5, 4.5)
					: radius,

			angle: this.rng.range(0, Math.PI * 2),

			angularVelocity:
				type === "filament"
					? 0
					: this.rng.range(-0.00065, 0.00065) * metabolism,

			color,

			phase: this.rng.range(0, Math.PI * 2),

			pulseSpeed: this.rng.range(0.35, 0.8),

			/*
			 * This controls actual growth.
			 */
			growthSpeed:
				type === "filament" ? 0 : this.rng.range(0.06, 0.095) * metabolism,

			wobble: this.rng.range(0.2, 0.7),

			age: 0,

			/*
			 * Long lifespan.
			 */
			lifespan:
				type === "filament" ? this.rng.range(70, 120) : this.rng.range(45, 85),

			generation,

			reproductive: reproductiveOverride ?? reproductive,

			type,

			chainLength: type === "chain" ? this.rng.int(3, 8) : 1,

			irregularity: this.rng.range(0.08, 0.28),

			distanceTravelled: 0,
			maturityAge: type === "filament" ? Infinity : this.rng.range(10, 18),
			reproductionDistance:
				type === "filament" ? Infinity : this.rng.range(90, 150),
			reproductionCount: 0,

			/*
			 * Yeast budding.
			 */
			budding: type === "cell" ? this.rng.range(0, 1) : 0,

			divisionCooldown: 0,
			alive: true,
		};
	}

	// =========================================================
	// ORGANISM EVOLUTION
	// =========================================================

	private updateOrganisms(delta: number) {
		const current = [...this.organisms];

		for (const organism of current) {
			if (organism.divisionCooldown > 0) {
				organism.divisionCooldown -= delta;
			}
			if (!organism.alive) {
				continue;
			}

			organism.age += delta;

			/*
			 * Calm, slightly irregular Brownian-style movement.
			 * Speed changes are gradual, so there is no sudden
			 * acceleration across the canvas.
			 */
			const drift = this.elapsed * organism.wobble + organism.phase;

			organism.vx += Math.cos(drift) * 0.00018 * delta;

			organism.vy += Math.sin(drift * 0.73) * 0.00018 * delta;

			/*
			 * Keep the organism within its own ecological colony.
			 * Organisms can explore roughly the full colony radius,
			 * but are gently pulled back when they drift beyond it.
			 */
			if (this.colonies.length === 0) {
				continue;
			}

			const colonyIndex = Math.max(
				0,
				Math.min(this.colonies.length - 1, organism.colonyIndex ?? 0),
			);
			const colony = this.colonies[colonyIndex];

			const homeDx = colony.x - organism.x;
			const homeDy = colony.y - organism.y;

			const homeDistance = Math.sqrt(homeDx * homeDx + homeDy * homeDy);

			const territoryRadius = colony.radius * 1.0;

			if (homeDistance > territoryRadius * 0.78) {
				const strength =
					0.00032 *
					Math.min(
						1,
						(homeDistance - territoryRadius * 0.78) /
							Math.max(1, territoryRadius * 0.22),
					);

				organism.vx += (homeDx / Math.max(1, homeDistance)) * strength * delta;

				organism.vy += (homeDy / Math.max(1, homeDistance)) * strength * delta;
			}

			organism.vx *= 0.994;
			organism.vy *= 0.994;

			const speed = Math.sqrt(
				organism.vx * organism.vx + organism.vy * organism.vy,
			);

			const maxSpeed = 0.022;

			if (speed > maxSpeed) {
				const scale = maxSpeed / speed;
				organism.vx *= scale;
				organism.vy *= scale;
			}

			const oldX = organism.x;
			const oldY = organism.y;

			organism.x += organism.vx * 30;
			organism.y += organism.vy * 30;

			const movedX = organism.x - oldX;
			const movedY = organism.y - oldY;

			organism.distanceTravelled += Math.sqrt(
				movedX * movedX + movedY * movedY,
			);

			/*
			 * Slow growth. It stops at a modest size.
			 */
			organism.radius = Math.min(
				organism.maxRadius,
				organism.radius + organism.growthSpeed * delta,
			);

			if (organism.type === "capsule" || organism.type === "filament") {
				organism.length = Math.min(
					organism.length + organism.growthSpeed * delta * 0.8,
					organism.maxRadius * 3.2,
				);
			}

			/*
			 * Rare biological reproduction:
			 * only a minority can reproduce, and they need
			 * both maturity and substantial movement first.
			 */
			if (
				organism.reproductive &&
				organism.divisionCooldown <= 0 &&
				organism.age >= organism.maturityAge &&
				organism.distanceTravelled >= organism.reproductionDistance &&
				organism.reproductionCount < 2
			) {
				const success = this.rng.next() < 0.55;

				if (success) {
					this.divide(organism);
					organism.reproductionCount += 1;
					organism.distanceTravelled = 0;
					continue;
				}

				organism.reproductionDistance += this.rng.range(70, 130);
			}

			/*
			 * Natural death. Most organisms die without ever
			 * reproducing.
			 */
			if (organism.age > organism.lifespan) {
				organism.alive = false;
			}

			this.keepInsideColony(organism);
		}

		this.organisms = this.organisms.filter((organism) => organism.alive);

		if (this.organisms.length > MAX_ORGANISMS) {
			this.organisms.splice(MAX_ORGANISMS);
		}
	}

	// =========================================================
	// CELL DIVISION
	// =========================================================

	private divide(parent: Organism) {
		if (parent.type === "filament" || !parent.reproductive) {
			return;
		}

		if (this.organisms.length >= MAX_ORGANISMS - 2) {
			parent.reproductionDistance += 60;
			return;
		}

		const angle = this.rng.range(0, Math.PI * 2);

		/*
		 * Small separation. The daughter organisms begin close
		 * to the parent and then drift apart naturally.
		 */
		const distance = Math.max(4, parent.radius * 1.25);

		const childA = this.createOrganism(
			parent.x + Math.cos(angle) * distance,
			parent.y + Math.sin(angle) * distance,
			parent.generation + 1,
			parent.type,
			parent.color,
			parent.colonyIndex,
			this.rng.next() < 0.2,
		);

		const childB = this.createOrganism(
			parent.x - Math.cos(angle) * distance,
			parent.y - Math.sin(angle) * distance,
			parent.generation + 1,
			parent.type,
			this.rng.next() < 0.35
				? parent.color
				: this.rng.pick(this.traits.palette.colors),
			parent.colonyIndex,
			this.rng.next() < 0.2,
		);

		childA.radius = Math.max(2.4, childA.radius * 0.55);
		childB.radius = Math.max(2.4, childB.radius * 0.55);

		childA.length *= 0.78;
		childB.length *= 0.78;

		/*
		 * Very small initial push. No explosive "go away".
		 */
		const separationSpeed = 0.0025;

		childA.vx += Math.cos(angle) * separationSpeed;

		childA.vy += Math.sin(angle) * separationSpeed;

		childB.vx -= Math.cos(angle) * separationSpeed;

		childB.vy -= Math.sin(angle) * separationSpeed;

		parent.reproductionCount += 1;
		parent.alive = true;
		parent.radius *= 0.62;
		parent.age = Math.max(0, parent.age * 0.22);
		parent.divisionCooldown = 18;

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

	private keepInsideColony(organism: Organism) {
		const colony = this.colonies[organism.colonyIndex % this.colonies.length];

		const dx = organism.x - colony.x;
		const dy = organism.y - colony.y;

		const distance = Math.sqrt(dx * dx + dy * dy);

		/*
		 * 50–60% of the colony radius is the intended living
		 * territory. A soft boundary feels more biological than
		 * a rectangular canvas collision.
		 */
		const territoryRadius = colony.radius * 1.0;

		if (distance <= territoryRadius) {
			return;
		}

		const nx = distance > 0 ? dx / distance : 0;

		const ny = distance > 0 ? dy / distance : 0;

		const excess = Math.min(
			1,
			(distance - territoryRadius) / Math.max(1, territoryRadius * 0.2),
		);

		/*
		 * Turn inward gently instead of snapping or bouncing.
		 */
		organism.vx -= nx * 0.0018 * excess;

		organism.vy -= ny * 0.0018 * excess;

		/*
		 * Only an extreme numerical escape gets clamped.
		 */
		if (distance > territoryRadius * 1.12) {
			organism.x = colony.x + nx * territoryRadius;

			organism.y = colony.y + ny * territoryRadius;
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
