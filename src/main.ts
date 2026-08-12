import "./style.css";

import { Renderer } from "./core/renderer";
import { loadToken } from "./core/token";

const canvas = document.createElement("canvas");
const info = document.createElement("div");

document.body.append(canvas, info);

let renderer: Renderer | null = null;

/**
 * Reads the NFT token ID directly from the current URL.
 *
 * Supported forms:
 *   /nft/10
 *   /10
 *   /?tokenId=10
 *
 * Valid collection IDs are 1–666.
 */
function getTokenIdFromUrl(): number {
	const params = new URLSearchParams(window.location.search);

	const queryId =
		params.get("tokenId") ??
		params.get("token") ??
		params.get("id");

	if (queryId !== null) {
		const id = Number(queryId);

		if (Number.isInteger(id) && id >= 1 && id <= 666) {
			return id;
		}
	}

	// URL examples:
	// /nft/10
	// /10
	const parts = window.location.pathname.split("/").filter(Boolean);
	const lastPart = parts[parts.length - 1];

	if (parts.length >= 2 && parts[parts.length - 2].toLowerCase() === "nft") {
		const id = Number(lastPart);

		if (Number.isInteger(id) && id >= 1 && id <= 666) {
			return id;
		}
	}

	if (parts.length >= 1) {
		const id = Number(lastPart);

		if (Number.isInteger(id) && id >= 1 && id <= 666) {
			return id;
		}
	}

	return 1;
}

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

window.addEventListener("resize", resizeCanvas);

resizeCanvas();

showToken(getTokenIdFromUrl());
