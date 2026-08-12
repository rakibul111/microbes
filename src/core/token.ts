export interface TokenTraits {
	tokenId: number;
	artSeed: number;

	fruit: string;
	cultureMedium: string;
	environment: string;
	temperature: number;
	humidity: number;
	species: string;

	palette: {
		name: string;
		colors: string[];
	};
}

export async function loadToken(tokenId: number): Promise<TokenTraits> {
	if (tokenId < 1 || tokenId > 666) {
		throw new Error("Token ID must be between 1 and 666.");
	}

	const metadataUrl = new URL(
	`metadata/${tokenId}.json`,
	document.baseURI,
);

const response = await fetch(metadataUrl);

	if (!response.ok) {
		throw new Error(`Metadata for token #${tokenId} not found.`);
	}

	const metadata = await response.json();

	const attributes = Object.fromEntries(
		metadata.attributes.map(
			(item: { trait_type: string; value: string | number }) => [
				item.trait_type,
				item.value,
			],
		),
	);

	const temperature = Number(String(attributes.Temperature).replace("°C", ""));

	const humidity = Number(String(attributes.Humidity).replace("%", ""));

	return {
		tokenId: Number(metadata.tokenId),

		artSeed: Number(metadata.artSeed),

		fruit: String(attributes.Fruit),

		cultureMedium: String(attributes["Culture Medium"]),

		environment: String(attributes.Environment),

		temperature,

		humidity,

		species: String(attributes.Species),

		palette: {
			name: String(metadata.palette.name),

			colors: metadata.palette.colors,
		},
	};
}
