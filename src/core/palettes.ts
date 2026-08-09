export interface Palette {
	name: string;

	background: string;

	colors: string[];

	membrane: string;
}

export const palettes: Palette[] = [
	{
		name: "Microscopic Reef",

		background: "#07191d",

		colors: ["#39d98a", "#21c7d9", "#5b8cff", "#a86cff", "#f05dbf", "#ffb84d"],

		membrane: "#d9fff5",
	},

	{
		name: "Living Coral",

		background: "#180d1b",

		colors: ["#ff5c7a", "#ff8f5c", "#ffd15c", "#7ce38b", "#42cbe8", "#a66cff"],

		membrane: "#fff1e8",
	},

	{
		name: "Deep Ocean",

		background: "#03121f",

		colors: ["#00c2ff", "#00e5c5", "#5b8cff", "#6f5cff", "#b15cff", "#f05dbf"],

		membrane: "#d9f7ff",
	},

	{
		name: "Bio Garden",

		background: "#07170d",

		colors: ["#55d66b", "#9de35c", "#e0f25b", "#2bc7a0", "#29a6d9", "#9d68e8"],

		membrane: "#edffe5",
	},
];
