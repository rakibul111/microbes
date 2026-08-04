import "./style.css";

import { Renderer } from "./core/renderer";

const canvas = document.createElement("canvas");

document.body.appendChild(canvas);

function resizeCanvas() {
	const size = Math.min(window.innerWidth, window.innerHeight);

	const dpr = Math.min(window.devicePixelRatio, 2);

	canvas.width = size * dpr;

	canvas.height = size * dpr;

	canvas.style.width = `${size}px`;

	canvas.style.height = `${size}px`;
}

resizeCanvas();

window.addEventListener("resize", resizeCanvas);

const renderer = new Renderer(canvas);

renderer.start();
