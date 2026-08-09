import type { NFTTraits } from "./traitGenerator";

export interface Biology {
	paletteName: string;

	background: string;

	colors: string[];

	organismCount: number;

	growthMultiplier: number;

	movementMultiplier: number;

	divisionMultiplier: number;

	membraneAlpha: number;

	blobProbability: number;

	capsuleProbability: number;

	connectionDistance: number;

	particleDensity: number;
}

const FRUIT_PALETTES = {
	Mango: {
		name: "Mango Bloom",

		background: "#160d08",

		colors: ["#ffb703", "#fb8500", "#ff6b35", "#8ac926", "#ffd166"],
	},

	Banana: {
		name: "Banana Culture",

		background: "#141307",

		colors: ["#ffe66d", "#f4d35e", "#a8d66d", "#ff9f1c", "#fff3b0"],
	},

	Apple: {
		name: "Apple Decay",

		background: "#100b0b",

		colors: ["#e63946", "#ff6b6b", "#8ac926", "#52b788", "#f1fa8c"],
	},

	Grape: {
		name: "Grape Colony",

		background: "#0d0714",

		colors: ["#8338ec", "#c77dff", "#ff4d9d", "#5a189a", "#7b2cbf"],
	},

	Fig: {
		name: "Fig Mycelium",

		background: "#120a13",

		colors: ["#a44a7c", "#d16ba5", "#6a4c93", "#8f2d56", "#f7cad0"],
	},

	Pineapple: {
		name: "Pineapple Bloom",

		background: "#101509",

		colors: ["#ffd60a", "#fca311", "#70e000", "#38b000", "#fefae0"],
	},
} as const;

export function createBiology(traits: NFTTraits): Biology {
	const fruit = FRUIT_PALETTES[traits.fruit];

	/*
  Temperature affects metabolism.

  12°C → slow
  38°C → fast
  */

	const temperatureFactor = 0.45 + ((traits.temperature - 12) / 26) * 1.15;

	/*
  Humidity affects density and
  membrane softness.

  40% → sparse
  95% → dense
  */

	const humidityFactor = (traits.humidity - 40) / 55;

	/*
  Fermentation age affects
  colony maturity.

  Young → smaller and sparse
  Old → larger and connected
  */

	const ageFactor = (traits.fermentationAge - 1) / 59;

	let organismCount = 45 + Math.round(humidityFactor * 90);

	let growthMultiplier = temperatureFactor;

	let movementMultiplier = 0.6 + temperatureFactor * 0.45;

	let divisionMultiplier = temperatureFactor;

	let membraneAlpha = 0.4 + humidityFactor * 0.5;

	let blobProbability = 0.25;

	let capsuleProbability = 0.35;

	let connectionDistance = 65 + ageFactor * 80;

	let particleDensity = 120 + Math.round(humidityFactor * 300);

	/*
  Species controls shape
  and behavior.
  */

	switch (traits.species) {
		case "Yeast":
			blobProbability = 0.45;

			capsuleProbability = 0.1;

			growthMultiplier *= 1.2;

			divisionMultiplier *= 1.35;

			break;

		case "Bacteria":
			blobProbability = 0.08;

			capsuleProbability = 0.75;

			movementMultiplier *= 1.3;

			break;

		case "Mold":
			blobProbability = 0.65;

			capsuleProbability = 0.12;

			connectionDistance += 55;

			organismCount += 20;

			break;

		case "Hybrid":
			blobProbability = 0.35;

			capsuleProbability = 0.4;

			organismCount += 10;

			break;
	}

	/*
  Culture medium changes
  nutrient availability.
  */

	switch (traits.cultureMedium) {
		case "Sugar Rich":
			growthMultiplier *= 1.35;

			divisionMultiplier *= 1.3;

			organismCount += 15;

			break;

		case "Acidic":
			movementMultiplier *= 0.75;

			organismCount -= 10;

			membraneAlpha += 0.08;

			break;

		case "Nutrient Rich":
			growthMultiplier *= 1.2;

			organismCount += 25;

			connectionDistance += 15;

			break;

		case "Salted":
			growthMultiplier *= 0.65;

			divisionMultiplier *= 0.6;

			movementMultiplier *= 0.8;

			break;
	}

	/*
  Environment controls
  movement and composition.
  */

	switch (traits.environment) {
		case "Tropical":
			movementMultiplier *= 1.25;

			growthMultiplier *= 1.15;

			break;

		case "Dark Cellar":
			movementMultiplier *= 0.6;

			connectionDistance += 30;

			break;

		case "Forest":
			blobProbability += 0.15;

			connectionDistance += 45;

			break;

		case "Laboratory":
			movementMultiplier *= 0.8;

			membraneAlpha += 0.12;

			break;

		case "Underground":
			movementMultiplier *= 0.55;

			organismCount += 15;

			particleDensity += 100;

			break;
	}

	/*
  Older fermentation means
  a more mature colony.
  */

	organismCount += Math.round(ageFactor * 30);

	connectionDistance += ageFactor * 30;

	return {
		paletteName: fruit.name,

		background: fruit.background,

		colors: [...fruit.colors],

		organismCount: Math.max(25, organismCount),

		growthMultiplier,

		movementMultiplier,

		divisionMultiplier,

		membraneAlpha: Math.min(0.95, membraneAlpha),

		blobProbability: Math.min(0.9, blobProbability),

		capsuleProbability: Math.min(0.9, capsuleProbability),

		connectionDistance,

		particleDensity,
	};
}
