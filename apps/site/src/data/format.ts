const moneyFormat = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	maximumFractionDigits: 0,
});
const priceFormat = new Intl.NumberFormat("en-US", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});
const compactFormat = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric",
});

export const formatMoney = (v: number) => moneyFormat.format(v || 0);
export const formatPrice = (v: number) => priceFormat.format(v || 0);
export const formatCompact = (v: number) => compactFormat.format(v || 0);
export const formatDate = (v?: Date | null) => (v ? dateFormat.format(v) : "");

export function toNumber(v: unknown, min = 0, max = Infinity) {
	const n = Number(v);
	if (!Number.isFinite(n)) return min;
	return Math.min(max, Math.max(min, Math.round(n)));
}

export function fromToday(days: number) {
	const d = new Date();
	d.setHours(0, 0, 0, 0);
	d.setDate(d.getDate() + days);
	return d;
}

export function isPast(d?: Date | null) {
	return !!d && d.getTime() < fromToday(0).getTime();
}
