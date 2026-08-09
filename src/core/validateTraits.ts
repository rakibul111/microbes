import { generateTraits } from "./traitGenerator";

export function validateCollection() {
	const combinations = new Set<string>();

	for (let tokenId = 1; tokenId <= 667; tokenId++) {
		const traits = generateTraits(tokenId);

		const key = [
			traits.fruit,

			traits.cultureMedium,

			traits.environment,

			traits.temperature,

			traits.humidity,

			traits.species,

			traits.fermentationAge,
		].join("|");

		if (combinations.has(key)) {
			throw new Error(`Duplicate combination found: ${key}`);
		}

		combinations.add(key);
	}

	console.log("✓ Collection validated");

	console.log("✓ Total NFTs:", combinations.size);

	console.log("✓ Duplicate combinations: 0");
}
