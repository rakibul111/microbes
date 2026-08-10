import "./style.css";

import { Renderer } from "./core/renderer";
import { loadToken } from "./core/token";

const canvas = document.createElement("canvas");

const controls = document.createElement("div");

const label = document.createElement("label");

const input = document.createElement("input");

const button = document.createElement("button");

const info = document.createElement("div");

label.textContent = "NFT";

input.type = "number";

input.min = "1";

input.max = "666";

input.value = "1";

button.textContent = "Generate";

controls.append(label, input, button);

document.body.append(canvas, controls, info);

let renderer: Renderer | null = null;

function resizeCanvas() {
	const size = Math.min(window.innerWidth, window.innerHeight);

	const dpr = Math.min(window.devicePixelRatio || 1, 2);

	canvas.width = Math.floor(size * dpr);

	canvas.height = Math.floor(size * dpr);

	canvas.style.width = `${size}px`;

	canvas.style.height = `${size}px`;
}

async function showToken(tokenId: number) {
	const id = Math.max(1, Math.min(666, Math.floor(tokenId)));

	input.value = String(id);

	info.textContent = "Loading...";

	if (renderer) {
		renderer.destroy();

		renderer = null;
	}

	try {
		const traits = await loadToken(id);

		renderer = new Renderer(canvas, traits);

		renderer.start();

		info.innerHTML = `
      <strong>#${traits.tokenId}</strong>
      <span>${traits.fruit}</span>
      <span>${traits.species}</span>
      <span>${traits.temperature}°C</span>
      <span>${traits.humidity}%</span>
    `;
	} catch (error) {
		console.error(error);

		info.textContent = "Failed to load NFT metadata.";
	}
}

button.addEventListener("click", () => {
	showToken(Number(input.value));
});

input.addEventListener("keydown", (event) => {
	if (event.key === "Enter") {
		showToken(Number(input.value));
	}
});

window.addEventListener("resize", resizeCanvas);

resizeCanvas();

showToken(30);
