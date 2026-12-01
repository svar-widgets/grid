import { fromToday } from "./format";
import { people } from "./people";
import type { ITag } from "./tasks";

export interface ICountry {
	id: number;
	label: string;
	flag: string;
}

export const countries: ICountry[] = [
	{ id: 1, label: "United States", flag: "🇺🇸" },
	{ id: 2, label: "Germany", flag: "🇩🇪" },
	{ id: 3, label: "United Kingdom", flag: "🇬🇧" },
	{ id: 4, label: "France", flag: "🇫🇷" },
	{ id: 5, label: "Canada", flag: "🇨🇦" },
	{ id: 6, label: "Spain", flag: "🇪🇸" },
	{ id: 7, label: "Poland", flag: "🇵🇱" },
	{ id: 8, label: "Japan", flag: "🇯🇵" },
	{ id: 9, label: "Brazil", flag: "🇧🇷" },
	{ id: 10, label: "India", flag: "🇮🇳" },
];

export const roles: ITag[] = [
	{ id: 1, label: "Frontend", color: "#2667ff" },
	{ id: 2, label: "Backend", color: "#0891b2" },
	{ id: 3, label: "Design", color: "#c026d3" },
	{ id: 4, label: "QA", color: "#30a46c" },
	{ id: 5, label: "DevOps", color: "#ea7a0c" },
	{ id: 6, label: "Management", color: "#7c6cf2" },
	{ id: 7, label: "Data", color: "#d39a06" },
	{ id: 8, label: "Mobile", color: "#e05f8f" },
];

type TEmployeeSource = [
	number,
	number,
	number[],
	number,
	number,
	number,
	string,
];

const source: TEmployeeSource[] = [
	[12, 1, [6], 5, 142000, 12, "Leads the platform team"],
	[3, 2, [2, 5], 4, 98000, -20, "On-call rotation owner"],
	[17, 3, [3], 5, 91000, 34, "Design system maintainer"],
	[8, 5, [1, 8], 3, 87000, 7, "Moving to the mobile team in Q1"],
	[5, 4, [4], 4, 72000, -5, "Automating regression suite"],
	[14, 1, [2, 7], 4, 125000, 48, "Migrating to the new warehouse"],
	[1, 6, [1], 3, 64000, 21, "Joined this quarter"],
	[19, 7, [2], 4, 76000, -14, "Payments API refactoring"],
	[10, 8, [8, 1], 5, 104000, 60, "Mentors junior developers"],
	[6, 2, [5], 3, 89000, 3, "Kubernetes upgrade in progress"],
	[15, 9, [3, 1], 4, 58000, 27, "Prototyping the new onboarding flow"],
	[2, 10, [7], 2, 52000, -30, "Needs onboarding plan"],
	[9, 3, [6, 4], 4, 110000, 15, "QA lead"],
	[20, 5, [1], 5, 93000, 41, "Top performer last cycle"],
	[13, 4, [2, 5], 3, 81000, -8, "Review postponed, on leave"],
	[4, 7, [4], 3, 61000, 55, "Part-time"],
	[7, 1, [7, 2], 4, 118000, 19, "Owns reporting APIs"],
	[18, 6, [8], 2, 67000, 2, "Performance plan agreed"],
	[11, 10, [1, 3], 4, 57000, 36, "Owns the component library"],
	[16, 2, [6], 5, 131000, -3, "Head of product"],
];

export function getEmployees() {
	return source.map(
		([personId, country, roles, rating, salary, review, notes]) => {
			const person = people.find(p => p.id === personId)!;
			return {
				id: person.id,
				name: person.name,
				email: person.email,
				country,
				roles,
				rating,
				salary,
				review: fromToday(review),
				notes,
			};
		}
	);
}
