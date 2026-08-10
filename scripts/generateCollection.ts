import fs from "node:fs";
import path from "node:path";

const TOTAL = 666;

const fruits = [
	"Grape",
	"Apple",
	"Mango",
	"Strawberry",
	"Pineapple",
	"Plum",
	"Banana",
	"Peach",
	"Fig",
	"Orange",
];

const cultureMedia = [
	"Fruit Pulp",
	"Fruit Skin",
	"Fruit Juice",
	"Sugar Rich",
	"Acidic Pulp",
	"Natural Yeast Medium",
	"Plant Fiber",
	"Fermented Liquid",
];

const environments = [
	"Warm & Humid",
	"Cool & Humid",
	"Warm & Dry",
	"Cool & Dry",
	"Dark Cellar",
	"Open Air",
];

const species = [
	"Yeast",
	"Lactobacillus",
	"Acetobacter",
	"Bacillus",
	"Mixed Culture",
	"Wild Microbiome",
];

const temperatures = [8, 12, 16, 20, 24, 28, 32];

const humidities = [45, 55, 65, 75, 85, 95];

const palettes = [
	{
		name: "Citrus Bloom",
		colors: ["#F4D35E", "#EE964B", "#F95738", "#FFF3B0"],
	},
	{
		name: "Forest Culture",
		colors: ["#386641", "#6A994E", "#A7C957", "#DDE8B9"],
	},
	{
		name: "Ocean Culture",
		colors: ["#006D77", "#83C5BE", "#EDF6F9", "#4EA8DE"],
	},
	{
		name: "Purple Ferment",
		colors: ["#5A189A", "#7B2CBF", "#C77DFF", "#E0AAFF"],
	},
	{
		name: "Strawberry Culture",
		colors: ["#9B2226", "#BB3E03", "#E85D04", "#FFE8D6"],
	},
	{
		name: "Golden Ferment",
		colors: ["#99582A", "#BB9457", "#F7EDE2", "#DDA15E"],
	},
];

function hash(value: string): number {
	let h = 2166136261;

	for (let i = 0; i < value.length; i++) {
		h ^= value.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}

	return h >>> 0;
}

/*
Deterministic pseudo-random generator.
Same token ID = same result forever.
*/
function random(seed: number) {
	let x = seed >>> 0;

	return () => {
		x += 0x6d2b79f5;

		let t = x;

		t = Math.imul(t ^ (t >>> 15), t | 1);

		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/*
Generate every possible biological
combination first.

This guarantees that we never
accidentally create duplicate
trait combinations.
*/
type Combination = {
	fruit: string;
	cultureMedium: string;
	environment: string;
	temperature: number;
	humidity: number;
	species: string;
};

const combinations: Combination[] = [];

for (const fruit of fruits) {
	for (const cultureMedium of cultureMedia) {
		for (const environment of environments) {
			for (const temperature of temperatures) {
				for (const humidity of humidities) {
					for (const speciesName of species) {
						combinations.push({
							fruit,
							cultureMedium,
							environment,
							temperature,
							humidity,
							species: speciesName,
						});
					}
				}
			}
		}
	}
}

/*
Deterministically shuffle combinations.
*/
const shuffleRandom = random(666);

for (let i = combinations.length - 1; i > 0; i--) {
	const j = Math.floor(shuffleRandom() * (i + 1));

	[combinations[i], combinations[j]] = [combinations[j], combinations[i]];
}

const outputDir = path.join(process.cwd(), "public", "metadata");

fs.mkdirSync(outputDir, {
	recursive: true,
});

const usedCombinations = new Set<string>();

for (let tokenId = 1; tokenId <= TOTAL; tokenId++) {
	const traits = combinations[tokenId - 1];

	const combinationKey = [
		traits.fruit,
		traits.cultureMedium,
		traits.environment,
		traits.temperature,
		traits.humidity,
		traits.species,
	].join("|");

	if (usedCombinations.has(combinationKey)) {
		throw new Error(`Duplicate combination found: ${combinationKey}`);
	}

	usedCombinations.add(combinationKey);

	/*
  Palette is determined from the
  biological identity, but the exact
  palette can vary between NFTs.
  */
	const paletteIndex = hash(`${combinationKey}|palette`) % palettes.length;

	const palette = palettes[paletteIndex];

	/*
  Unique deterministic DNA seed.
  */
	const artSeed = hash(`FERMENTED-666-${tokenId}-${combinationKey}`);

	const metadata = {
		name: `Fermented Culture #${String(tokenId).padStart(3, "0")}`,

		description:
			"A living generative ecosystem inspired by microorganisms inhabiting fermented fruit. Every specimen is generated from a unique biological combination and rendered through an evolving microscopic simulation.",

		image: `ipfs://REPLACE_AFTER_UPLOAD/${tokenId}.html`,

		animation_url: `ipfs://REPLACE_AFTER_UPLOAD/${tokenId}.html`,

		tokenId,

		artSeed,

		palette: {
			name: palette.name,

			colors: palette.colors,
		},

		attributes: [
			{
				trait_type: "Fruit",
				value: traits.fruit,
			},

			{
				trait_type: "Culture Medium",
				value: traits.cultureMedium,
			},

			{
				trait_type: "Environment",
				value: traits.environment,
			},

			{
				trait_type: "Temperature",
				value: `${traits.temperature}°C`,
			},

			{
				trait_type: "Humidity",
				value: `${traits.humidity}%`,
			},

			{
				trait_type: "Species",
				value: traits.species,
			},

			{
				trait_type: "Palette",
				value: palette.name,
			},

			{
				trait_type: "Color Count",
				value: palette.colors.length,
			},
		],
	};

	fs.writeFileSync(
		path.join(outputDir, `${tokenId}.json`),

		JSON.stringify(metadata, null, 2),
	);
}

console.log(`Generated ${TOTAL} unique NFTs.`);

console.log(`Unique combinations: ${usedCombinations.size}`);

console.log(`Output: ${outputDir}`);
