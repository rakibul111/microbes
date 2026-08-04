import { RNG } from "./seed";
import { createDNA } from "./dna";

type Block = {
	x: number;
	y: number;

	width: number;
	height: number;

	color: string;

	phase: number;
	speed: number;

	direction: "horizontal" | "vertical";
};

export class Renderer {
	private ctx: CanvasRenderingContext2D;

	private tokenId = 3;

	private dna = createDNA(this.tokenId);

	private blocks: Block[] = [];

	constructor(private canvas: HTMLCanvasElement) {
		const context = canvas.getContext("2d");

		if (!context) {
			throw new Error("Canvas context unavailable");
		}

		this.ctx = context;

		this.createComposition();
	}

	start() {
		requestAnimationFrame(this.animate);
	}

	private createComposition() {
		const rng = new RNG(this.tokenId);

		const gridSize = 12;

		const cell = this.canvas.width / gridSize;

		const blockCount = 25 + Math.floor(rng.next() * 30);

		for (let i = 0; i < blockCount; i++) {
			const horizontal = rng.next() > 0.5;

			const length = 1 + Math.floor(rng.next() * 4);

			const gridX = Math.floor(rng.next() * gridSize);

			const gridY = Math.floor(rng.next() * gridSize);

			const width = horizontal ? cell * length : cell * 0.75;

			const height = horizontal ? cell * 0.75 : cell * length;

			this.blocks.push({
				x: gridX * cell,

				y: gridY * cell,

				width,

				height,

				color:
					this.dna.palette[
						1 + Math.floor(rng.next() * (this.dna.palette.length - 1))
					],

				phase: rng.next() * Math.PI * 2,

				speed: 0.15 + rng.next() * 0.4,

				direction: horizontal ? "horizontal" : "vertical",
			});
		}
	}

	private animate = (timestamp: number) => {
		const time = timestamp / 1000;

		this.draw(time);

		requestAnimationFrame(this.animate);
	};

	private draw(time: number) {
		const { ctx, canvas } = this;

		const width = canvas.width;

		const height = canvas.height;

		ctx.fillStyle = this.dna.palette[0];

		ctx.fillRect(0, 0, width, height);

		for (const block of this.blocks) {
			const movement = Math.sin(time * block.speed + block.phase) * 12;

			let x = block.x;

			let y = block.y;

			if (block.direction === "horizontal") {
				x += movement;
			} else {
				y += movement;
			}

			ctx.fillStyle = block.color;

			ctx.fillRect(x, y, block.width, block.height);
		}

		this.addGrain();
	}

	private addGrain() {
		const { ctx, canvas } = this;

		const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);

		const data = pixels.data;

		for (let i = 0; i < data.length; i += 4) {
			const grain = (Math.random() - 0.5) * 25;

			data[i] += grain;

			data[i + 1] += grain;

			data[i + 2] += grain;
		}

		ctx.putImageData(pixels, 0, 0);
	}
}
