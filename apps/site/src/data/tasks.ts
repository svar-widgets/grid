import { fromToday } from "./format";
import { people } from "./people";

export interface ITag {
	id: number;
	label: string;
	color: string;
}

export const projects: ITag[] = [
	{ id: 1, label: "Website", color: "#2667ff" },
	{ id: 2, label: "Mobile App", color: "#c026d3" },
	{ id: 3, label: "Marketing", color: "#ea7a0c" },
	{ id: 4, label: "Data Platform", color: "#0891b2" },
];

export const priorities: ITag[] = [
	{ id: 1, label: "High", color: "#e5484d" },
	{ id: 2, label: "Medium", color: "#d39a06" },
	{ id: 3, label: "Low", color: "#30a46c" },
];

export const assignees = people.slice(0, 8);

type TTaskSource = [string, number, number, number, number[], number, number];
type TGroupSource = [string, number, number, TTaskSource[]];

const source: (TGroupSource | TTaskSource)[] = [
	[
		"Website redesign",
		1,
		1,
		[
			["Redesign the pricing page", 1, 1, 65, [1, 3], 4, 2400],
			["Improve Core Web Vitals scores", 1, 1, 80, [4, 7], -2, 1500],
			["Accessibility audit of checkout", 1, 2, 70, [1], -1, 1250],
			["Migrate blog to the new CMS", 1, 2, 30, [2], 12, 1800],
			["Refresh landing page illustrations", 1, 3, 5, [2, 7], 35, 900],
		],
	],
	[
		"Mobile app 2.0",
		2,
		1,
		[
			["Implement push notifications", 2, 1, 45, [6, 2], 9, 3200],
			["Offline mode for the task list", 2, 2, 10, [8], 21, 4100],
			["Dark theme for the mobile app", 2, 3, 90, [3], 2, 950],
			["Localize the app into German", 2, 2, 20, [3, 6], 40, 2200],
			["App Store screenshots refresh", 2, 3, 35, [6], 18, 450],
		],
	],
	[
		"Q3 product launch",
		3,
		2,
		[
			["Write onboarding email sequence", 3, 2, 100, [5], -6, 600],
			["Launch campaign landing page", 3, 1, 25, [5, 1, 3], 15, 2600],
			["Partner webinar series", 3, 2, 60, [7, 5], 8, 1350],
			["Customer case study videos", 3, 3, 0, [2, 5], 30, 1900],
		],
	],
	[
		"Analytics platform",
		4,
		2,
		[
			["Set up event tracking pipeline", 4, 1, 55, [4, 8], 6, 2750],
			["Search analytics dashboard", 4, 1, 85, [4], 3, 1650],
			["Nightly backups and restore drills", 4, 2, 100, [7], -10, 700],
			["Data warehouse cost review", 4, 3, 15, [8, 4], 25, 800],
		],
	],
	["Update the privacy policy", 1, 2, 40, [5], 5, 500],
];

export interface ITask {
	id: number;
	task: string;
	project: number;
	priority: number;
	progress: number;
	assignees: number[];
	due: Date;
	cost: number;
	open?: boolean;
	data?: ITask[];
}

export const summaryFields = ["progress", "assignees", "due", "cost"] as const;

export function summarize(tasks: ITask[]) {
	const assigned = new Set<number>();
	tasks.forEach(t => t.assignees.forEach(id => assigned.add(id)));
	return {
		progress: Math.round(
			tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length
		),
		assignees: [...assigned],
		due: new Date(Math.max(...tasks.map(t => t.due.getTime()))),
		cost: tasks.reduce((sum, t) => sum + t.cost, 0),
	};
}

export function getTasks(): ITask[] {
	let id = 1;
	const toTask = ([
		task,
		project,
		priority,
		progress,
		assigned,
		due,
		cost,
	]: TTaskSource): ITask => ({
		id: id++,
		task,
		project,
		priority,
		progress,
		assignees: assigned,
		due: fromToday(due),
		cost,
	});

	return source.map(item => {
		if (!Array.isArray(item[3])) return toTask(item as TTaskSource);
		const [task, project, priority, subtasks] = item as TGroupSource;
		const groupId = id++;
		const data = subtasks.map(toTask);
		return {
			id: groupId,
			task,
			project,
			priority,
			open: true,
			data,
			...summarize(data),
		};
	});
}
