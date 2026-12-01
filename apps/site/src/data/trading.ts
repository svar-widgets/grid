export const HISTORY_SIZE = 30;

export interface IQuote {
	id: number;
	symbol: string;
	name: string;
	price: number;
	prev: number;
	open: number;
	low: number;
	high: number;
	change: number;
	volume: number;
	shares: number;
	cap: number;
	history: number[];
	flash: number;
}

const source: [string, string, number, number][] = [
	["NOVA", "Nova Systems", 184.2, 2400],
	["QBIT", "Qubit Labs", 72.45, 860],
	["ORBX", "Orbix Aerospace", 241.1, 410],
	["GRNE", "Greenergy Corp", 38.9, 1500],
	["HLTH", "Helix Health", 129.6, 720],
	["FINX", "Finexa Bank", 54.3, 3100],
	["ROBO", "Robotix Industries", 96.75, 530],
	["CLDN", "Cloudnine Software", 312.4, 380],
	["AQUA", "Aquaterra Utilities", 61.2, 950],
	["VOLT", "Voltline Motors", 158.8, 1200],
	["MEDI", "Meditrue Pharma", 87.15, 640],
	["SHOP", "Shopwise Retail", 44.6, 2100],
	["NETZ", "Netzone Telecom", 23.8, 4200],
	["GAMR", "Gamerise Studios", 66.4, 300],
	["AGRO", "Agrofields Inc", 31.25, 890],
	["CHIP", "Chipstream Semis", 412.9, 610],
	["TRVL", "Travelo Group", 49.1, 770],
	["SECU", "Securio Networks", 138.3, 290],
	["FOOD", "Foodberry Brands", 57.7, 1350],
	["SOLR", "Solaris Power", 19.45, 2600],
];

function random(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const rnd = random(42);

export function nextPrice(price: number, open: number) {
	const drift = ((open - price) / open) * 0.05;
	const step = (rnd() - 0.5) * 0.012 + drift;
	return Math.max(0.01, +(price * (1 + step)).toFixed(2));
}

export function getQuotes(): IQuote[] {
	return source.map(([symbol, name, open, shares], i) => {
		const history = [open];
		for (let j = 1; j < HISTORY_SIZE; j++)
			history.push(nextPrice(history[j - 1], open));

		const price = history[history.length - 1];
		const sharesCount = shares * 1e6;
		return {
			id: i + 1,
			symbol,
			name,
			price,
			prev: history[history.length - 2],
			open,
			low: Math.min(...history),
			high: Math.max(...history),
			change: ((price - open) / open) * 100,
			volume: Math.round(sharesCount * (0.002 + rnd() * 0.01)),
			shares: sharesCount,
			cap: price * sharesCount,
			history,
			flash: 0,
		};
	});
}

export function updateQuote(q: IQuote): Partial<IQuote> {
	const price = nextPrice(q.price, q.open);
	return {
		price,
		prev: q.price,
		low: Math.min(q.low, price),
		high: Math.max(q.high, price),
		change: ((price - q.open) / q.open) * 100,
		volume: q.volume + Math.round(rnd() * q.shares * 0.0002),
		cap: price * q.shares,
		history: [...q.history.slice(1 - HISTORY_SIZE), price],
		flash: Date.now() + 700,
	};
}

export function randomIndexes(count: number, size: number) {
	const set = new Set<number>();
	while (set.size < Math.min(count, size)) set.add(Math.floor(rnd() * size));
	return [...set];
}
