import { RNG } from "./seed";

export type Fruit =
	| "Mango"
	| "Banana"
	| "Apple"
	| "Grape"
	| "Fig"
	| "Pineapple";

export type CultureMedium =
	| "Sugar Rich"
	| "Acidic"
	| "Nutrient Rich"
	| "Salted";

export type Environment =
	| "Tropical"
	| "Dark Cellar"
	| "Forest"
	| "Laboratory"
	| "Underground";

export type Species = "Yeast" | "Bacteria" | "Mold" | "Hybrid";

export interface NFTTraits {
	tokenId: number;

	fruit: Fruit;

	cultureMedium: CultureMedium;

	environment: Environment;

	temperature: number;

	humidity: number;

	species: Species;

	fermentationAge: number;

	artSeed: number;
}

const FRUITS: Fruit[] = [
	"Mango",
	"Banana",
	"Apple",
	"Grape",
	"Fig",
	"Pineapple",
];

const MEDIA: CultureMedium[] = [
	"Sugar Rich",
	"Acidic",
	"Nutrient Rich",
	"Salted",
];

const ENVIRONMENTS: Environment[] = [
	"Tropical",
	"Dark Cellar",
	"Forest",
	"Laboratory",
	"Underground",
];

const SPECIES: Species[] = ["Yeast", "Bacteria", "Mold", "Hybrid"];

/*
Possible combinations:

6 fruits
× 4 culture media
× 5 environments
× 27 temperatures
× 56 humidity values
× 4 species
× 60 fermentation ages

= 43,545,600 combinations

We only need 667.
*/

const TEMPERATURE_MIN = 12;
const TEMPERATURE_COUNT = 27;
// 12°C to 38°C

const HUMIDITY_MIN = 40;
const HUMIDITY_COUNT = 56;
// 40% to 95%

const AGE_MIN = 1;
const AGE_COUNT = 60;

const TOTAL_COMBINATIONS =
	FRUITS.length *
	MEDIA.length *
	ENVIRONMENTS.length *
	TEMPERATURE_COUNT *
	HUMIDITY_COUNT *
	SPECIES.length *
	AGE_COUNT;

function gcd(a: number, b: number): number {
	while (b !== 0) {
		const temporary = b;

		b = a % b;

		a = temporary;
	}

	return a;
}

/*
Creates a unique index for every token.

The multiplier is coprime with the total
number of combinations, so every generated
index is unique before the sequence repeats.
*/

function uniqueCombinationIndex(tokenId: number): number {
	const multiplier = 1_000_003;

	if (gcd(multiplier, TOTAL_COMBINATIONS) !== 1) {
		throw new Error("Invalid permutation multiplier.");
	}

	const offset = 8_765_431;

	return ((tokenId - 1) * multiplier + offset) % TOTAL_COMBINATIONS;
}

export function generateTraits(tokenId: number): NFTTraits {
	if (tokenId < 1 || tokenId > 667) {
		throw new Error("Token ID must be between 1 and 667.");
	}

	let index = uniqueCombinationIndex(tokenId);

	/*
  Decode one unique number into
  one unique trait combination.
  */

	const ageIndex = index % AGE_COUNT;

	index = Math.floor(index / AGE_COUNT);

	const speciesIndex = index % SPECIES.length;

	index = Math.floor(index / SPECIES.length);

	const humidityIndex = index % HUMIDITY_COUNT;

	index = Math.floor(index / HUMIDITY_COUNT);

	const temperatureIndex = index % TEMPERATURE_COUNT;

	index = Math.floor(index / TEMPERATURE_COUNT);

	const environmentIndex = index % ENVIRONMENTS.length;

	index = Math.floor(index / ENVIRONMENTS.length);

	const mediumIndex = index % MEDIA.length;

	index = Math.floor(index / MEDIA.length);

	const fruitIndex = index % FRUITS.length;

	/*
  Art seed is separate from the
  biological combination.
  */

	const rng = new RNG(tokenId * 92821);

	const artSeed = Math.floor(rng.next() * 4_294_967_295);

	return {
		tokenId,

		fruit: FRUITS[fruitIndex],

		cultureMedium: MEDIA[mediumIndex],

		environment: ENVIRONMENTS[environmentIndex],

		temperature: TEMPERATURE_MIN + temperatureIndex,

		humidity: HUMIDITY_MIN + humidityIndex,

		species: SPECIES[speciesIndex],

		fermentationAge: AGE_MIN + ageIndex,

		artSeed,
	};
}
