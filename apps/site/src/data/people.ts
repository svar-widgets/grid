export interface IPerson {
	id: number;
	label: string;
	name: string;
	email: string;
	avatar?: string;
	color?: string;
}

const photo = (name: string) =>
	`./assets/avatars/${name.replace(" ", "_")}.png`;

const withPhotos = [
	"Alice Smith",
	"John Doe",
	"Mary Johnson",
	"Robert Williams",
	"Laura Turner",
	"Daniel Clark",
];

const withInitials: [string, string][] = [
	["Emma Wilson", "#7c6cf2"],
	["Liam Brown", "#2fb7a6"],
	["Olivia Garcia", "#f08a4b"],
	["Noah Martinez", "#4a90e2"],
	["Sophia Lee", "#e05f8f"],
	["Ethan Walker", "#8bc34a"],
	["Mia Hall", "#c38d2e"],
	["Lucas Young", "#5b6b8c"],
	["Isabella King", "#b25bd6"],
	["Mason Wright", "#3aa0c8"],
	["Ava Scott", "#d0574a"],
	["Logan Green", "#4caf7d"],
	["Chloe Adams", "#9a7b4f"],
	["Jacob Baker", "#6b7fe0"],
];

const email = (name: string) =>
	name.toLowerCase().replace(" ", ".") + "@example.com";

export const people: IPerson[] = [
	...withPhotos.map(name => ({ name, avatar: photo(name) })),
	...withInitials.map(([name, color]) => ({ name, color })),
].map((p, i) => ({ id: i + 1, label: p.name, email: email(p.name), ...p }));

export function getPeople(ids: number[] | undefined): IPerson[] {
	if (!ids?.length) return [];
	return ids
		.map(id => people.find(p => p.id === id))
		.filter(Boolean) as IPerson[];
}
