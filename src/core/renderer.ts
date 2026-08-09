import { RNG } from "./seed";

import { type Organism, type OrganismType } from "./organism";

import { generateTraits } from "./traitGenerator";

import { createBiology, type Biology } from "./biology";

const TOKEN_ID = 1;

const MAX_ORGANISMS = 260;

export class Renderer {
	private ctx: CanvasRenderingContext2D;

	private rng: RNG;

	private biology: Biology;

	private organisms: Organism[] = [];

	private nextId = 0;

	private previousTime = 0;

	private elapsed = 0;

	constructor(private canvas: HTMLCanvasElement) {
		const context = canvas.getContext("2d");

		if (!context) {
			throw new Error("Canvas 2D is unavailable.");
		}

		this.ctx = context;

		const traits = generateTraits(TOKEN_ID);

		/*
    Use the NFT-specific art seed.

    This makes the initial artwork
    deterministic for this token.
    */
		this.rng = new RNG(traits.artSeed);

		this.biology = createBiology(traits);

		console.table({
			Token: traits.tokenId,

			Fruit: traits.fruit,

			"Culture Medium": traits.cultureMedium,

			Environment: traits.environment,

			Temperature: `${traits.temperature}°C`,

			Humidity: `${traits.humidity}%`,

			Species: traits.species,

			"Fermentation Age": `${traits.fermentationAge} days`,

			Palette: this.biology.paletteName,
		});

		this.createInitialColony();
	}

	public start() {
		requestAnimationFrame(this.animate);
	}

	/*
  Create clustered colonies.

  The number of organisms comes
  from the NFT biology.
  */
	private createInitialColony() {
		const colonyCount = Math.max(
			5,
			Math.round(this.biology.organismCount / 14),
		);

		const membersPerColony = Math.max(
			5,
			Math.ceil(this.biology.organismCount / colonyCount),
		);

		for (let colony = 0; colony < colonyCount; colony++) {
			const centerX = this.rng.range(
				this.canvas.width * 0.15,

				this.canvas.width * 0.85,
			);

			const centerY = this.rng.range(
				this.canvas.height * 0.15,

				this.canvas.height * 0.85,
			);

			for (let i = 0; i < membersPerColony; i++) {
				if (this.organisms.length >= MAX_ORGANISMS) {
					return;
				}

				const angle = this.rng.range(0, Math.PI * 2);

				/*
        Square root distribution
        makes the colony denser
        near its center.
        */
				const distance = Math.sqrt(this.rng.next()) * this.rng.range(50, 150);

				this.organisms.push(
					this.createOrganism(
						centerX + Math.cos(angle) * distance,

						centerY + Math.sin(angle) * distance,

						0,
					),
				);
			}
		}
	}

	private createOrganism(
		x: number,
		y: number,
		generation: number,
		parent?: Organism,
	): Organism {
		let type: OrganismType;

		if (parent) {
			type = parent.type;
		} else {
			const roll = this.rng.next();

			if (roll < this.biology.blobProbability) {
				type = "blob";
			} else if (
				roll <
				this.biology.blobProbability + this.biology.capsuleProbability
			) {
				type = "capsule";
			} else {
				type = "cell";
			}
		}

		const radius = parent
			? parent.radius * this.rng.range(0.48, 0.58)
			: this.rng.range(6, 15);

		const color = parent ? parent.color : this.rng.pick(this.biology.colors);

		return {
			id: this.nextId++,

			x,

			y,

			vx: parent
				? parent.vx + this.rng.range(-0.03, 0.03)
				: this.rng.range(-0.015, 0.015),

			vy: parent
				? parent.vy + this.rng.range(-0.03, 0.03)
				: this.rng.range(-0.015, 0.015),

			radius,

			maxRadius: parent
				? parent.maxRadius * this.rng.range(0.92, 1.08)
				: this.rng.range(20, 38),

			length: type === "capsule" ? radius * this.rng.range(2, 4.5) : radius,

			angle: parent
				? parent.angle + this.rng.range(-0.7, 0.7)
				: this.rng.range(0, Math.PI * 2),

			angularVelocity: this.rng.range(-0.004, 0.004),

			color,

			phase: this.rng.range(0, Math.PI * 2),

			pulseSpeed: this.rng.range(0.3, 1.1),

			growthSpeed:
				(parent ? this.rng.range(0.12, 0.3) : this.rng.range(0.08, 0.22)) *
				this.biology.growthMultiplier,

			wobble: this.rng.range(0.25, 1.2),

			age: 0,

			lifespan: this.rng.range(45, 100),

			generation,

			type,

			alive: true,
		};
	}

	private animate = (timestamp: number) => {
		if (this.previousTime === 0) {
			this.previousTime = timestamp;
		}

		const delta = Math.min(
			(timestamp - this.previousTime) / 1000,

			0.033,
		);

		this.previousTime = timestamp;

		this.elapsed += delta;

		this.update(delta);

		this.draw();

		requestAnimationFrame(this.animate);
	};

	private update(delta: number) {
		const newborns: Organism[] = [];

		for (const organism of this.organisms) {
			if (!organism.alive) {
				continue;
			}

			organism.age += delta;

			/*
      Temperature and culture
      medium affect growth.
      */
			organism.radius += organism.growthSpeed * delta;

			if (organism.type === "capsule") {
				organism.length += organism.growthSpeed * 2 * delta;
			}

			const wave = this.elapsed * organism.wobble + organism.phase;

			/*
      Environment and species
      affect movement.
      */
			organism.vx +=
				Math.cos(wave) * 0.0015 * this.biology.movementMultiplier * delta;

			organism.vy +=
				Math.sin(wave * 0.73) *
				0.0015 *
				this.biology.movementMultiplier *
				delta;

			organism.vx *= 0.992;

			organism.vy *= 0.992;

			organism.x += organism.vx * 20 * delta;

			organism.y += organism.vy * 20 * delta;

			organism.angle += organism.angularVelocity * 60 * delta;

			this.keepInside(organism);

			/*
      Cell division.
      */
			if (organism.radius >= organism.maxRadius) {
				if (this.organisms.length + newborns.length < MAX_ORGANISMS) {
					newborns.push(...this.divide(organism));
				}

				organism.alive = false;
			}

			/*
      Old organisms disappear.
      */
			if (organism.age > organism.lifespan) {
				organism.alive = false;
			}
		}

		// this.applyForces(delta);

		this.organisms = this.organisms.filter((organism) => organism.alive);

		this.organisms.push(...newborns);

		/*
    Prevent the ecosystem
    from becoming empty.
    */
		if (this.organisms.length < 35) {
			this.addNewColony();
		}
	}

	private divide(parent: Organism): Organism[] {
		const splitAngle = parent.angle + Math.PI / 2;

		const separation = parent.radius * 0.7;

		const childA = this.createOrganism(
			parent.x + Math.cos(splitAngle) * separation,

			parent.y + Math.sin(splitAngle) * separation,

			parent.generation + 1,

			parent,
		);

		const childB = this.createOrganism(
			parent.x - Math.cos(splitAngle) * separation,

			parent.y - Math.sin(splitAngle) * separation,

			parent.generation + 1,

			parent,
		);

		childA.vx += Math.cos(splitAngle) * 0.35;

		childA.vy += Math.sin(splitAngle) * 0.35;

		childB.vx -= Math.cos(splitAngle) * 0.35;

		childB.vy -= Math.sin(splitAngle) * 0.35;

		/*
    A small mutation can change
    the second child's color.
    */
		if (this.rng.next() < 0.12) {
			childB.color = this.rng.pick(this.biology.colors);
		}

		return [childA, childB];
	}

	private addNewColony() {
		const centerX = this.rng.range(
			this.canvas.width * 0.2,

			this.canvas.width * 0.8,
		);

		const centerY = this.rng.range(
			this.canvas.height * 0.2,

			this.canvas.height * 0.8,
		);

		for (let i = 0; i < 8; i++) {
			if (this.organisms.length >= MAX_ORGANISMS) {
				return;
			}

			const angle = this.rng.range(0, Math.PI * 2);

			const distance = this.rng.range(0, 60);

			this.organisms.push(
				this.createOrganism(
					centerX + Math.cos(angle) * distance,

					centerY + Math.sin(angle) * distance,

					0,
				),
			);
		}
	}

	private keepInside(organism: Organism) {
		const width = this.canvas.width;

		const height = this.canvas.height;

		const margin = Math.max(
			organism.radius,

			organism.length / 2,
		);

		if (organism.x < margin) {
			organism.x = margin;

			organism.vx = Math.abs(organism.vx);
		}

		if (organism.x > width - margin) {
			organism.x = width - margin;

			organism.vx = -Math.abs(organism.vx);
		}

		if (organism.y < margin) {
			organism.y = margin;

			organism.vy = Math.abs(organism.vy);
		}

		if (organism.y > height - margin) {
			organism.y = height - margin;

			organism.vy = -Math.abs(organism.vy);
		}
	}

	private applyForces(delta: number) {
		for (let i = 0; i < this.organisms.length; i++) {
			const a = this.organisms[i];

			for (let j = i + 1; j < this.organisms.length; j++) {
				const b = this.organisms[j];

				const dx = b.x - a.x;

				const dy = b.y - a.y;

				const distance = Math.hypot(dx, dy);

				if (distance === 0) {
					continue;
				}

				const minimum = (a.radius + b.radius) * 0.9;

				if (distance < minimum) {
					const overlap = minimum - distance;

					const force = overlap * 0.0015 * delta * 60;

					const nx = dx / distance;

					const ny = dy / distance;

					a.vx -= nx * force;

					a.vy -= ny * force;

					b.vx += nx * force;

					b.vy += ny * force;
				}

				/*
        Weak attraction forms
        colonies.
        */
				if (distance > minimum && distance < this.biology.connectionDistance) {
					const force = 0.00002 * delta * 60;

					a.vx += dx * force;

					a.vy += dy * force;

					b.vx -= dx * force;

					b.vy -= dy * force;
				}
			}
		}
	}

	private draw() {
		const { ctx, canvas } = this;

		ctx.fillStyle = this.biology.background;

		ctx.fillRect(0, 0, canvas.width, canvas.height);

		// this.drawConnections();

		for (const organism of this.organisms) {
			this.drawOrganism(organism);
		}

		this.drawMicroParticles();
	}

	// private drawConnections() {
	// 	const ctx = this.ctx;

	// 	const range = this.biology.connectionDistance;

	// 	for (let i = 0; i < this.organisms.length; i++) {
	// 		const a = this.organisms[i];

	// 		for (let j = i + 1; j < this.organisms.length; j++) {
	// 			const b = this.organisms[j];

	// 			const distance = Math.hypot(
	// 				b.x - a.x,

	// 				b.y - a.y,
	// 			);

	// 			if (distance < range) {
	// 				const alpha = (1 - distance / range) * 0.2;

	// 				ctx.beginPath();

	// 				ctx.strokeStyle = this.withAlpha(a.color, alpha);

	// 				ctx.lineWidth = 1.2;

	// 				ctx.moveTo(a.x, a.y);

	// 				ctx.lineTo(b.x, b.y);

	// 				ctx.stroke();
	// 			}
	// 		}
	// 	}
	// }

	private drawOrganism(organism: Organism) {
		const ctx = this.ctx;

		const pulse =
			1 + Math.sin(this.elapsed * organism.pulseSpeed + organism.phase) * 0.1;

		const radius = organism.radius * pulse;

		ctx.save();

		ctx.translate(organism.x, organism.y);

		ctx.rotate(organism.angle);

		/*
    Outer biological glow.
    */
		ctx.shadowColor = organism.color;

		ctx.shadowBlur = radius * 0.9;

		ctx.fillStyle = this.withAlpha(organism.color, 0.3);

		this.createBodyPath(organism, radius);

		ctx.fill();

		ctx.shadowBlur = 0;

		/*
    Membrane.
    */
		ctx.strokeStyle = this.withAlpha(
			"#ffffff",

			this.biology.membraneAlpha,
		);

		ctx.lineWidth = Math.max(
			1,

			radius * 0.07,
		);

		ctx.stroke();

		/*
    Internal material.
    */
		ctx.fillStyle = this.withAlpha(organism.color, 0.22);

		ctx.beginPath();

		ctx.ellipse(
			radius * 0.1,

			0,

			radius * 0.58,

			radius * 0.52,

			0,

			0,

			Math.PI * 2,
		);

		ctx.fill();

		/*
    Nucleus.
    */
		ctx.fillStyle = this.withAlpha("#ffffff", 0.72);

		ctx.beginPath();

		ctx.arc(
			radius * 0.15,

			-radius * 0.12,

			Math.max(
				1.5,

				radius * 0.16,
			),

			0,

			Math.PI * 2,
		);

		ctx.fill();

		ctx.restore();
	}

	private createBodyPath(
		organism: Organism,

		radius: number,
	) {
		const ctx = this.ctx;

		if (organism.type === "capsule") {
			const length = organism.length;

			ctx.beginPath();

			ctx.roundRect(
				-length / 2,

				-radius,

				length,

				radius * 2,

				radius,
			);

			return;
		}

		ctx.beginPath();

		if (organism.type === "blob") {
			const points = 14;

			for (let i = 0; i <= points; i++) {
				const angle = (i / points) * Math.PI * 2;

				const wobble =
					1 + Math.sin(angle * 3 + organism.phase + this.elapsed * 0.8) * 0.15;

				const x = Math.cos(angle) * radius * wobble;

				const y = Math.sin(angle) * radius * wobble;

				if (i === 0) {
					ctx.moveTo(x, y);
				} else {
					ctx.lineTo(x, y);
				}
			}

			ctx.closePath();

			return;
		}

		ctx.ellipse(
			0,

			0,

			radius,

			radius * 0.88,

			0,

			0,

			Math.PI * 2,
		);
	}

	private drawMicroParticles() {
		const ctx = this.ctx;

		const count = this.biology.particleDensity;

		for (let i = 0; i < count; i++) {
			/*
      Deterministic positions
      based on the particle index.
      */
			const x =
				(Math.sin(i * 78.233 + this.elapsed * 0.03) * 0.5 + 0.5) *
				this.canvas.width;

			const y = (Math.sin(i * 31.17 + 4.2) * 0.5 + 0.5) * this.canvas.height;

			const size = 0.5 + (i % 3) * 0.35;

			ctx.fillStyle = this.withAlpha("#ffffff", 0.18);

			ctx.fillRect(x, y, size, size);
		}
	}

	private withAlpha(
		hex: string,

		alpha: number,
	): string {
		const value = Math.round(
			Math.max(
				0,

				Math.min(1, alpha),
			) * 255,
		)
			.toString(16)
			.padStart(2, "0");

		return hex + value;
	}
}
