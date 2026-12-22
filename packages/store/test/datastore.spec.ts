/* eslint-disable vitest/valid-expect */
import {
	describe,
	expect,
	vi,
	beforeEach,
	afterEach,
	test,
} from "vite-plus/test";
import { DataStore, IHeaderCell, ISearchValue, IRow } from "../src/index";
import { getData, shuffle, sortByWeight, defaultSizes } from "./stubs/data";
import { writable } from "./stubs/writable";
import {
	findById,
	extractPropsAndFlatten,
	findColumnById,
} from "./stubs/helpers";
import { TID } from "@svar-ui/lib-state";

let store: DataStore;

function resetState(data?: any) {
	if (!data) data = getData();
	store = new DataStore(writable);
	store.init({
		selectedRows: [],
		...data,
	});
}

beforeEach(() => {
	vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
	vi.useRealTimers();
});

describe("datastore", () => {
	describe("datastore init", () => {
		test("initializes correctly", () => {
			resetState();
			const { data } = store.getState();

			// eslint-disable-next-line @typescript-eslint/no-unused-expressions
			expect(store).to.not.be.undefined;
			expect(data.length).to.eq(6);
		});
	});

	test("opens and closes branches in tree mode", () => {
		resetState(getData("tree"));

		store.in.exec("close-row", { id: 1 });

		let { data, flatData } = store.getState();
		expect(findById(data, 1).open).to.eq(false);
		expect(findById(flatData, 1).open).to.eq(false);

		store.in.exec("open-row", { id: 1 });

		let state = store.getState();
		data = state.data;
		flatData = state.flatData;
		expect(findById(data, 1).open).to.eq(true);
		expect(findById(flatData, 1).open).to.eq(true);

		store.in.exec("close-row", { id: 4, nested: true });

		state = store.getState();
		data = state.data;
		flatData = state.flatData;
		expect(flatData.length).to.eq(20);
		expect(findById(data, 8).open).to.eq(false);

		store.in.exec("open-row", { id: 4 });

		state = store.getState();
		data = state.data;
		flatData = state.flatData;
		expect(flatData.length).to.eq(21);
		expect(findById(data, 8).open).to.eq(false);

		store.in.exec("open-row", { id: 5, nested: true });

		state = store.getState();
		data = state.data;
		flatData = state.flatData;
		expect(flatData.length).to.eq(25);
		expect(findById(data, 8).open).to.eq(true);

		store.in.exec("close-row", { id: 0, nested: true });

		state = store.getState();
		data = state.data;
		flatData = state.flatData;
		expect(flatData.length).to.eq(3);
		expect(findById(data, 1).open).to.eq(false);
		expect(findById(data, 2).open).to.eq(false);

		store.in.exec("open-row", { id: 5 });

		state = store.getState();
		data = state.data;
		flatData = state.flatData;
		expect(flatData.length).to.eq(3);
		expect(findById(data, 1).open).to.eq(false);
		expect(findById(data, 2).open).to.eq(false);
		expect(findById(data, 5).open).to.eq(true);

		store.in.exec("open-row", { id: 0, nested: true });
		state = store.getState();
		data = state.data;
		flatData = state.flatData;
		expect(flatData.length).to.eq(25);
		expect(findById(data, 8).open).to.eq(true);
	});

	describe("sort-rows", () => {
		test("can set sortMarks correctly for single key", () => {
			resetState(getData());
			const key = "name";

			store.in.exec("sort-rows", { key, order: "asc" });

			let { sortMarks } = store.getState();

			expect(sortMarks[key]).to.deep.equal({ order: "asc" });

			store.in.exec("sort-rows", { key });

			({ sortMarks } = store.getState());

			expect(sortMarks[key]).to.deep.equal({ order: "asc" });

			store.in.exec("sort-rows", { key, order: "desc", add: true });

			({ sortMarks } = store.getState());

			expect(sortMarks[key]).to.deep.equal({ order: "desc" });
		});

		test("can set sortMarks correctly for multiple keys", () => {
			resetState(getData());

			store.in.exec("sort-rows", { key: "name", order: "asc" });
			store.in.exec("sort-rows", {
				key: "type",
				order: "asc",
				add: true,
			});

			let { sortMarks } = store.getState();

			expect(sortMarks).to.deep.equal({
				name: { order: "asc", index: 0 },
				type: { order: "asc", index: 1 },
			});

			store.in.exec("sort-rows", { key: "name", add: true });

			({ sortMarks } = store.getState());

			expect(sortMarks).to.deep.equal({
				name: { order: "asc", index: 0 },
				type: { order: "asc", index: 1 },
			});

			store.in.exec("sort-rows", { key: "id", add: true, order: "desc" });

			({ sortMarks } = store.getState());

			expect(sortMarks).to.deep.equal({
				name: { order: "asc", index: 0 },
				type: { order: "asc", index: 1 },
				id: { order: "desc", index: 2 },
			});
		});

		test("can sort plain data in ascending order", () => {
			const d = getData();
			resetState({ ...d, data: shuffle(d.data) });

			store.in.exec("sort-rows", { key: "name", order: "asc" });

			const { data, flatData } = store.getState();

			expect(data).to.deep.eq(getData().data);

			expect(data.map(x => x.name)).to.deep.eq([
				"Item 1",
				"Item 2",
				"Item 3",
				"Item 4",
				"Item 5",
				"Item 6",
			]);

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Item 1",
				"Item 2",
				"Item 3",
				"Item 4",
				"Item 5",
				"Item 6",
			]);
		});

		test("can sort plain data by multiple keys (ascending initial)", () => {
			const d = getData();
			resetState({ ...d, data: shuffle(d.data) });

			store.in.exec("sort-rows", { key: "type", order: "asc" });
			store.in.exec("sort-rows", {
				key: "name",
				order: "asc",
				add: true,
			});

			let { data, flatData } = store.getState();

			expect(data.map(x => [x.name, x.type])).to.deep.eq([
				["Item 1", "Type 1"],
				["Item 2", "Type 1"],
				["Item 3", "Type 1"],
				["Item 4", "Type 2"],
				["Item 5", "Type 2"],
				["Item 6", "Type 2"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Item 1", "Type 1"],
				["Item 2", "Type 1"],
				["Item 3", "Type 1"],
				["Item 4", "Type 2"],
				["Item 5", "Type 2"],
				["Item 6", "Type 2"],
			]);

			store.in.exec("sort-rows", {
				key: "name",
				order: "desc",
				add: true,
			});

			({ data, flatData } = store.getState());

			expect(data.map(x => [x.name, x.type])).to.deep.eq([
				["Item 3", "Type 1"],
				["Item 2", "Type 1"],
				["Item 1", "Type 1"],
				["Item 6", "Type 2"],
				["Item 5", "Type 2"],
				["Item 4", "Type 2"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Item 3", "Type 1"],
				["Item 2", "Type 1"],
				["Item 1", "Type 1"],
				["Item 6", "Type 2"],
				["Item 5", "Type 2"],
				["Item 4", "Type 2"],
			]);
		});

		test("can sort plain data in descending order", () => {
			resetState();

			store.in.exec("sort-rows", { key: "name", order: "desc" });

			const { data, flatData } = store.getState();

			expect(data.map(x => x.name)).to.deep.eq([
				"Item 6",
				"Item 5",
				"Item 4",
				"Item 3",
				"Item 2",
				"Item 1",
			]);

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Item 6",
				"Item 5",
				"Item 4",
				"Item 3",
				"Item 2",
				"Item 1",
			]);
		});

		test("can sort plain data by multiple keys (descending initial)", () => {
			const d = getData();
			resetState({ ...d, data: shuffle(d.data) });

			store.in.exec("sort-rows", { key: "type", order: "desc" });
			store.in.exec("sort-rows", {
				key: "name",
				order: "asc",
				add: true,
			});

			let { data, flatData } = store.getState();

			expect(data.map(x => [x.name, x.type])).to.deep.eq([
				["Item 4", "Type 2"],
				["Item 5", "Type 2"],
				["Item 6", "Type 2"],
				["Item 1", "Type 1"],
				["Item 2", "Type 1"],
				["Item 3", "Type 1"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Item 4", "Type 2"],
				["Item 5", "Type 2"],
				["Item 6", "Type 2"],
				["Item 1", "Type 1"],
				["Item 2", "Type 1"],
				["Item 3", "Type 1"],
			]);

			store.in.exec("sort-rows", {
				key: "name",
				order: "desc",
				add: true,
			});

			({ data, flatData } = store.getState());

			expect(data.map(x => [x.name, x.type])).to.deep.eq([
				["Item 6", "Type 2"],
				["Item 5", "Type 2"],
				["Item 4", "Type 2"],
				["Item 3", "Type 1"],
				["Item 2", "Type 1"],
				["Item 1", "Type 1"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Item 6", "Type 2"],
				["Item 5", "Type 2"],
				["Item 4", "Type 2"],
				["Item 3", "Type 1"],
				["Item 2", "Type 1"],
				["Item 1", "Type 1"],
			]);
		});

		test("sorting handles empty/undefined fields", () => {
			resetState(getData("empty"));

			store.in.exec("sort-rows", { key: "name", order: "asc" });

			let { data, flatData } = store.getState();

			expect(data.map(x => x.name)).to.deep.eq([
				null,
				undefined,
				undefined,
				"",
				"Item 1",
				"Item 2",
				"Item 3",
				"Item 4",
			]);

			expect(flatData.map(x => x.name)).to.deep.eq([
				null,
				undefined,
				undefined,
				"",
				"Item 1",
				"Item 2",
				"Item 3",
				"Item 4",
			]);

			store.in.exec("sort-rows", { key: "name", order: "desc" });

			({ data, flatData } = store.getState());

			expect(data.map(x => x.name)).to.deep.eq([
				"Item 4",
				"Item 3",
				"Item 2",
				"Item 1",
				"",
				null,
				undefined,
				undefined,
			]);

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Item 4",
				"Item 3",
				"Item 2",
				"Item 1",
				"",
				null,
				undefined,
				undefined,
			]);

			store.in.exec("sort-rows", { key: "type", order: "asc" });
			store.in.exec("sort-rows", {
				key: "name",
				order: "desc",
				add: true,
			});

			({ data, flatData } = store.getState());

			expect(data.map(x => [x.name, x.type])).to.deep.eq([
				["Item 1", "Type 1"],
				["", "Type 1"],
				[undefined, "Type 1"],
				["Item 3", "Type 2"],
				["Item 2", "Type 2"],
				[undefined, "Type 2"],
				["Item 4", "Type 3"],
				[null, "Type 3"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Item 1", "Type 1"],
				["", "Type 1"],
				[undefined, "Type 1"],
				["Item 3", "Type 2"],
				["Item 2", "Type 2"],
				[undefined, "Type 2"],
				["Item 4", "Type 3"],
				[null, "Type 3"],
			]);

			store.in.exec("sort-rows", {
				key: "name",
				order: "asc",
				add: true,
			});

			({ data, flatData } = store.getState());

			expect(data.map(x => [x.name, x.type])).to.deep.eq([
				[undefined, "Type 1"],
				["", "Type 1"],
				["Item 1", "Type 1"],
				[undefined, "Type 2"],
				["Item 2", "Type 2"],
				["Item 3", "Type 2"],
				[null, "Type 3"],
				["Item 4", "Type 3"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				[undefined, "Type 1"],
				["", "Type 1"],
				["Item 1", "Type 1"],
				[undefined, "Type 2"],
				["Item 2", "Type 2"],
				["Item 3", "Type 2"],
				[null, "Type 3"],
				["Item 4", "Type 3"],
			]);
		});

		test("can sort hierarchical data in ascending order", () => {
			const d = getData("tree");
			resetState({ ...d, data: shuffle(d.data) });

			store.in.exec("sort-rows", { key: "name", order: "asc" });

			const { data, flatData } = store.getState();

			expect(extractPropsAndFlatten({ data })).to.deep.eq([
				"Parent 1",
				"Kid 1",
				"Kid 2",
				"Parent 2",
				"Kid 3",
				"Grandkid 1",
				"Grandkid 2",
				"Great-grandkid 1",
				"Great-great-grandkid 1",
				"Parent 3",
				"Kid 4",
				"Kid 5",
				"Grandkid 3",
				"Grandkid 4",
				"Great-grandkid 2",
				"Great-grandkid 3",
				"Great-great-grandkid 2",
				"Great-great-great-grandkid 1",
				"Great-great-great-grandkid 2",
				"Grandkid 5",
				"Grandkid 6",
				"Kid 6",
				"Kid 7",
				"Kid 8",
				"Kid 9",
			]);

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Parent 1",
				"Kid 1",
				"Kid 2",
				"Parent 2",
				"Kid 3",
				"Grandkid 1",
				"Grandkid 2",
				"Great-grandkid 1",
				"Great-great-grandkid 1",
				"Parent 3",
				"Kid 4",
				"Kid 5",
				"Grandkid 3",
				"Grandkid 4",
				"Great-grandkid 2",
				"Great-grandkid 3",
				"Great-great-grandkid 2",
				"Great-great-great-grandkid 1",
				"Great-great-great-grandkid 2",
				"Grandkid 5",
				"Grandkid 6",
				"Kid 6",
				"Kid 7",
				"Kid 8",
				"Kid 9",
			]);
		});

		test("can sort hierarchical data by multiple keys (ascending initial)", () => {
			resetState(getData("tree_short"));

			store.in.exec("sort-rows", { key: "type", order: "asc" });
			store.in.exec("sort-rows", {
				key: "name",
				order: "asc",
				add: true,
			});

			let { data, flatData } = store.getState();

			expect(
				extractPropsAndFlatten({ data }, ["name", "type"])
			).to.deep.eq([
				["Parent 2", "Type 1"],
				["Kid 6", "Type 1"],
				["Kid 7", "Type 2"],
				["Kid 5", "Type 3"],
				["Parent 1", "Type 2"],
				["Kid 4", "Type 1"],
				["Kid 2", "Type 2"],
				["Kid 3", "Type 2"],
				["Grandkid 1", "Type 1"],
				["Grandkid 2", "Type 2"],
				["Grandkid 3", "Type 2"],
				["Kid 1", "Type 3"],
				["Parent 3", "Type 2"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Parent 2", "Type 1"],
				["Kid 6", "Type 1"],
				["Kid 7", "Type 2"],
				["Kid 5", "Type 3"],
				["Parent 1", "Type 2"],
				["Kid 4", "Type 1"],
				["Kid 2", "Type 2"],
				["Kid 3", "Type 2"],
				["Grandkid 1", "Type 1"],
				["Grandkid 2", "Type 2"],
				["Grandkid 3", "Type 2"],
				["Kid 1", "Type 3"],
				["Parent 3", "Type 2"],
			]);

			store.in.exec("sort-rows", {
				key: "name",
				order: "desc",
				add: true,
			});

			({ data, flatData } = store.getState());

			expect(
				extractPropsAndFlatten({ data }, ["name", "type"])
			).to.deep.eq([
				["Parent 2", "Type 1"],
				["Kid 6", "Type 1"],
				["Kid 7", "Type 2"],
				["Kid 5", "Type 3"],
				["Parent 3", "Type 2"],
				["Parent 1", "Type 2"],
				["Kid 4", "Type 1"],
				["Kid 3", "Type 2"],
				["Grandkid 1", "Type 1"],
				["Grandkid 3", "Type 2"],
				["Grandkid 2", "Type 2"],
				["Kid 2", "Type 2"],
				["Kid 1", "Type 3"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Parent 2", "Type 1"],
				["Kid 6", "Type 1"],
				["Kid 7", "Type 2"],
				["Kid 5", "Type 3"],
				["Parent 3", "Type 2"],
				["Parent 1", "Type 2"],
				["Kid 4", "Type 1"],
				["Kid 3", "Type 2"],
				["Grandkid 1", "Type 1"],
				["Grandkid 3", "Type 2"],
				["Grandkid 2", "Type 2"],
				["Kid 2", "Type 2"],
				["Kid 1", "Type 3"],
			]);
		});

		test("can sort hierarchical data in descending order", () => {
			resetState(getData("tree"));

			store.in.exec("sort-rows", { key: "name", order: "desc" });

			const { data, flatData } = store.getState();

			expect(extractPropsAndFlatten({ data })).to.deep.eq([
				"Parent 3",
				"Kid 9",
				"Kid 8",
				"Kid 7",
				"Kid 6",
				"Kid 5",
				"Grandkid 6",
				"Grandkid 5",
				"Grandkid 4",
				"Great-grandkid 3",
				"Great-great-grandkid 2",
				"Great-great-great-grandkid 2",
				"Great-great-great-grandkid 1",
				"Great-grandkid 2",
				"Grandkid 3",
				"Kid 4",
				"Parent 2",
				"Kid 3",
				"Grandkid 2",
				"Great-grandkid 1",
				"Great-great-grandkid 1",
				"Grandkid 1",
				"Parent 1",
				"Kid 2",
				"Kid 1",
			]);

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Parent 3",
				"Kid 9",
				"Kid 8",
				"Kid 7",
				"Kid 6",
				"Kid 5",
				"Grandkid 6",
				"Grandkid 5",
				"Grandkid 4",
				"Great-grandkid 3",
				"Great-great-grandkid 2",
				"Great-great-great-grandkid 2",
				"Great-great-great-grandkid 1",
				"Great-grandkid 2",
				"Grandkid 3",
				"Kid 4",
				"Parent 2",
				"Kid 3",
				"Grandkid 2",
				"Great-grandkid 1",
				"Great-great-grandkid 1",
				"Grandkid 1",
				"Parent 1",
				"Kid 2",
				"Kid 1",
			]);
		});

		test("can sort hierarchical data by multiple keys (descending initial)", () => {
			resetState(getData("tree_short"));

			store.in.exec("sort-rows", { key: "type", order: "desc" });
			store.in.exec("sort-rows", {
				key: "name",
				order: "asc",
				add: true,
			});

			let { data, flatData } = store.getState();

			expect(
				extractPropsAndFlatten({ data }, ["name", "type"])
			).to.deep.eq([
				["Parent 1", "Type 2"],
				["Kid 1", "Type 3"],
				["Kid 2", "Type 2"],
				["Kid 3", "Type 2"],
				["Grandkid 2", "Type 2"],
				["Grandkid 3", "Type 2"],
				["Grandkid 1", "Type 1"],
				["Kid 4", "Type 1"],
				["Parent 3", "Type 2"],
				["Parent 2", "Type 1"],
				["Kid 5", "Type 3"],
				["Kid 7", "Type 2"],
				["Kid 6", "Type 1"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Parent 1", "Type 2"],
				["Kid 1", "Type 3"],
				["Kid 2", "Type 2"],
				["Kid 3", "Type 2"],
				["Grandkid 2", "Type 2"],
				["Grandkid 3", "Type 2"],
				["Grandkid 1", "Type 1"],
				["Kid 4", "Type 1"],
				["Parent 3", "Type 2"],
				["Parent 2", "Type 1"],
				["Kid 5", "Type 3"],
				["Kid 7", "Type 2"],
				["Kid 6", "Type 1"],
			]);

			store.in.exec("sort-rows", {
				key: "name",
				order: "desc",
				add: true,
			});

			({ data, flatData } = store.getState());

			expect(
				extractPropsAndFlatten({ data }, ["name", "type"])
			).to.deep.eq([
				["Parent 3", "Type 2"],
				["Parent 1", "Type 2"],
				["Kid 1", "Type 3"],
				["Kid 3", "Type 2"],
				["Grandkid 3", "Type 2"],
				["Grandkid 2", "Type 2"],
				["Grandkid 1", "Type 1"],
				["Kid 2", "Type 2"],
				["Kid 4", "Type 1"],
				["Parent 2", "Type 1"],
				["Kid 5", "Type 3"],
				["Kid 7", "Type 2"],
				["Kid 6", "Type 1"],
			]);

			expect(flatData.map(x => [x.name, x.type])).to.deep.eq([
				["Parent 3", "Type 2"],
				["Parent 1", "Type 2"],
				["Kid 1", "Type 3"],
				["Kid 3", "Type 2"],
				["Grandkid 3", "Type 2"],
				["Grandkid 2", "Type 2"],
				["Grandkid 1", "Type 1"],
				["Kid 2", "Type 2"],
				["Kid 4", "Type 1"],
				["Parent 2", "Type 1"],
				["Kid 5", "Type 3"],
				["Kid 7", "Type 2"],
				["Kid 6", "Type 1"],
			]);
		});
		test("can sort data with column sort function", () => {
			const d = getData("with_sort_weight");
			resetState({
				...d,
				columns: [
					...d.columns,
					{
						id: "sortWeight",
						sort: sortByWeight,
					},
				],
				data: shuffle(d.data),
			});
			store.in.exec("sort-rows", { key: "sortWeight", order: "asc" });

			const { data } = store.getState();

			expect(data).to.deep.eq(getData("with_sort_weight").data);
		});
		test("can sort data with function provided by sort api call", () => {
			const d = getData("with_sort_weight");
			resetState({
				...d,
				columns: [
					...d.columns,
					{
						id: "sortWeight",
					},
				],
				data: shuffle(d.data),
			});
			store.in.exec("sort-rows", {
				key: "sortWeight",
				order: "asc",
				sort: sortByWeight,
			});

			const { data } = store.getState();

			expect(data).to.deep.eq(getData("with_sort_weight").data);
		});
		test("can apply sort index via api call 'add' argument", () => {
			const d = getData("with_subtype");
			resetState({ ...d, data: shuffle(d.data) });

			store.in.exec("sort-rows", { key: "type", order: "desc" });
			store.in.exec("sort-rows", {
				key: "name",
				order: "asc",
			});
			store.in.exec("sort-rows", {
				key: "subtype",
				order: "asc",
				add: 0,
			});

			const { data } = store.getState();

			expect(data.map(x => [x.name, x.type, x.subtype])).to.deep.eq([
				["Item 3", "Type 1", "Subtype 1"],
				["Item 6", "Type 2", "Subtype 1"],
				["Item 1", "Type 1", "Subtype 2"],
				["Item 2", "Type 1", "Subtype 2"],
				["Item 4", "Type 2", "Subtype 2"],
				["Item 5", "Type 2", "Subtype 2"],
			]);
		});
	});

	describe("filter-rows", () => {
		test("can set filterValues correctly", () => {
			resetState(getData("filters"));

			const filters = [
				{ key: "name", value: "i" },
				{ key: "name", value: "it" },
				{ key: "name", value: "ite" },
				{ key: "name", value: "it" },
			];

			let filterValues;

			filters.forEach(f => {
				store.in.exec("filter-rows", f);
				({ filterValues } = store.getState());

				expect(filterValues).to.deep.eq({
					[f.key]: f.value,
				});
			});

			store.in.exec("filter-rows", { key: "type", value: "t" });
			store.in.exec("filter-rows", { key: "season", value: 3 });

			({ filterValues } = store.getState());
			expect(filterValues).to.deep.eq({
				name: "it",
				type: "t",
				season: 3,
			});

			store.in.exec("filter-rows", { key: "type", value: "" });

			({ filterValues } = store.getState());
			expect(filterValues).to.deep.eq({
				name: "it",
				type: "",
				season: 3,
			});
		});

		test("can reset filterValues correctly", () => {
			resetState(getData("filters"));

			const filters = [
				{ key: "name", value: "it" },
				{ key: "type", value: "y" },
				{ key: "season", value: 2 },
			];

			filters.forEach(f => {
				store.in.exec("filter-rows", f);
			});

			store.in.exec("filter-rows", {});

			const { filterValues } = store.getState();

			expect(filterValues).to.deep.eq({});
		});

		test("can filter data correctly", () => {
			resetState(getData("filters"));

			store.in.exec("filter-rows", { key: "name", value: "a" });
			let { flatData } = store.getState();

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Alex",
				"Mary",
				"Kate",
			]);

			store.in.exec("filter-rows", { key: "type", value: "2" });

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq(["Mary", "Kate"]);

			store.in.exec("filter-rows", { key: "season", value: 4 });

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq(["Mary"]);

			store.in.exec("filter-rows", { key: "name", value: "" });
			store.in.exec("filter-rows", { key: "season", value: "" });

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq(["Mary", "Kate", ""]);

			store.in.exec("filter-rows", { key: "type", value: "3" });

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq([]);
		});

		test("can set custom filter correctly", () => {
			resetState(getData("filters"));

			const filterFunction = (obj: any) =>
				obj.name.toLowerCase().indexOf("a") !== -1;

			store.in.exec("filter-rows", { filter: filterFunction });

			const { filterValues, flatData } = store.getState();

			expect(filterValues).to.deep.eq({});
			expect(flatData.map(x => x.name)).to.deep.eq([
				"Alex",
				"Mary",
				"Kate",
			]);
		});

		test("can add row to filtered data", () => {
			resetState(getData("filters"));

			store.in.exec("filter-rows", { key: "name", value: "Al" });
			store.in.exec("add-row", {
				row: { name: "Sofia", type: "Type 2" },
			});

			let { flatData } = store.getState();

			expect(flatData.map(x => x.name)).to.deep.eq(["Alex", "Sofia"]);

			store.in.exec("filter-rows", {});

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Alex",
				"John",
				"Bob",
				"Mary",
				"Kate",
				"",
				"Sofia",
			]);

			store.in.exec("filter-rows", { key: "type", value: "2" });
			store.in.exec("add-row", { row: { name: "Smith" }, after: 4 });

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Mary",
				"Smith",
				"Kate",
				"",
				"Sofia",
			]);

			store.in.exec("filter-rows", {});

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Alex",
				"John",
				"Bob",
				"Mary",
				"Smith",
				"Kate",
				"",
				"Sofia",
			]);

			store.in.exec("filter-rows", { key: "name", value: "Sam" });

			({ flatData } = store.getState());
			expect(flatData.map(x => x.name)).to.deep.eq([]);

			store.in.exec("add-row", { row: { name: "Sam" } });

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq(["Sam"]);
		});

		test("can sort filtered data", () => {
			resetState(getData("filters"));

			store.in.exec("filter-rows", { key: "name", value: "a" });
			store.in.exec("sort-rows", { key: "name", order: "asc" });

			let { flatData } = store.getState();

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Alex",
				"Kate",
				"Mary",
			]);

			store.in.exec("filter-rows", {});

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq([
				"",
				"Alex",
				"Bob",
				"John",
				"Kate",
				"Mary",
			]);

			store.in.exec("filter-rows", { key: "type", value: "2" });

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq(["", "Kate", "Mary"]);
		});

		test("can delete row from filtered data", () => {
			resetState({
				...getData("filters"),
				selectedRows: [],
			});

			store.in.exec("filter-rows", { key: "name", value: "a" });
			store.in.exec("delete-row", { id: 4 });

			let { flatData } = store.getState();

			expect(flatData.map(x => x.name)).to.deep.eq(["Alex", "Kate"]);

			store.in.exec("filter-rows", {});

			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Alex",
				"John",
				"Bob",
				"Kate",
				"",
			]);
		});

		test("can update cell value in filtered data", () => {
			resetState(getData("filters"));

			store.in.exec("filter-rows", { key: "type", value: "1" });

			let { flatData } = store.getState();

			expect(flatData.length).to.eq(3);

			store.in.exec("update-cell", {
				id: 1,
				column: "type",
				value: "Type 3",
			});

			({ flatData } = store.getState());

			expect(flatData.length).to.eq(3);
			expect(flatData.map(x => x.type)).to.deep.eq([
				"Type 3",
				"Type 1",
				"Type 1",
			]);
		});

		test("can update row in filtered data", () => {
			resetState(getData("filters"));

			store.in.exec("filter-rows", { key: "name", value: "a" });

			let { flatData } = store.getState();

			expect(flatData.length).to.eq(3);

			store.in.exec("update-row", { id: 1, row: { name: "Smith" } });

			({ flatData } = store.getState());

			expect(flatData.length).to.eq(3);
			expect(flatData.map(x => x.name)).to.deep.eq([
				"Smith",
				"Mary",
				"Kate",
			]);
		});

		test("can filter tree data correctly", () => {
			resetState(getData("tree_filters"));

			let { flatData } = store.getState();
			expect(flatData.length).to.eq(14);

			store.in.exec("filter-rows", { key: "name", value: "a" });
			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Alex",
				"Adam",
				"Mary",
				"Adam",
				"Mary",
				"Sam",
			]);

			store.in.exec("filter-rows", { key: "name", value: "o" });
			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq([
				"Bob",
				"John",
				"Tom",
				"Bob",
			]);

			store.in.exec("filter-rows", { key: "type", value: "2" });
			({ flatData } = store.getState());

			expect(flatData.map(x => x.name)).to.deep.eq(["John"]);

			store.in.exec("filter-rows", {});
			({ flatData } = store.getState());

			expect(flatData.length).to.eq(14);
		});
	});

	describe("move-item", () => {
		test("should move item before target", () => {
			resetState();

			store.in.exec("move-item", { id: 3, target: 2, mode: "before" });

			const { data } = store.getState();

			expect(store.getRowIndex(3)).to.eq(1);
			expect(data.map(x => x.id)).to.deep.eq([1, 3, 2, 4, 5, 6]);
		});

		test("should move item after target", () => {
			resetState();

			store.in.exec("move-item", { id: 2, target: 4, mode: "after" });

			const { data } = store.getState();

			expect(store.getRowIndex(2)).to.eq(3);
			expect(data.map(x => x.id)).to.deep.eq([1, 3, 4, 2, 5, 6]);
		});

		test("should move item to the start", () => {
			resetState();

			store.in.exec("move-item", { id: 5, target: 1, mode: "before" });

			const { data } = store.getState();

			expect(store.getRowIndex(5)).to.eq(0);
			expect(data.map(x => x.id)).to.deep.eq([5, 1, 2, 3, 4, 6]);
		});

		test("should move item to the end", () => {
			resetState();

			store.in.exec("move-item", { id: 2, target: 6, mode: "after" });

			const { data } = store.getState();

			expect(store.getRowIndex(2)).to.eq(5);
			expect(data.map(x => x.id)).to.deep.eq([1, 3, 4, 5, 6, 2]);
		});

		test("should move item between the boundaries", () => {
			resetState();

			store.in.exec("move-item", { id: 4, target: 1, mode: "before" });

			let { data } = store.getState();

			expect(store.getRowIndex(4)).to.eq(0);
			expect(data.map(x => x.id)).to.deep.eq([4, 1, 2, 3, 5, 6]);

			store.in.exec("move-item", { id: 4, target: 6, mode: "after" });

			({ data } = store.getState());

			expect(store.getRowIndex(4)).to.eq(5);
			expect(data.map(x => x.id)).to.deep.eq([1, 2, 3, 5, 6, 4]);
		});

		test("should not perform move with a wrong ID specified", () => {
			resetState();

			store.in.exec("move-item", {
				id: "someId",
				target: 4,
				mode: "before",
			});

			const { data } = store.getState();

			expect(data.map(x => x.id)).to.deep.eq([1, 2, 3, 4, 5, 6]);
		});

		test("should not perform move with a wrong target specified", () => {
			resetState();

			store.in.exec("move-item", {
				id: 4,
				target: "someId",
				mode: "before",
			});

			const { data } = store.getState();

			expect(data.map(x => x.id)).to.deep.eq([1, 2, 3, 4, 5, 6]);
		});
	});

	describe("undo/redo", () => {
		test("can set state history correctly", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("add-row", { id: 7, row: {} });
			store.in.exec("hide-column", { id: "type" });

			let { history } = store.getState();

			expect(history).to.deep.eq({
				undo: 2,
				redo: 0,
			});

			store.in.exec("undo", undefined);
			({ history } = store.getState());
			expect(history).to.deep.eq({
				undo: 1,
				redo: 1,
			});

			store.in.exec("undo", undefined);
			({ history } = store.getState());
			expect(history).to.deep.eq({
				undo: 0,
				redo: 2,
			});

			store.in.exec("redo", undefined);
			({ history } = store.getState());
			expect(history).to.deep.eq({
				undo: 1,
				redo: 1,
			});

			store.in.exec("redo", undefined);
			({ history } = store.getState());
			expect(history).to.deep.eq({
				undo: 2,
				redo: 0,
			});
		});
		test("can undo/redo after adding rows", () => {
			const initData = getData();
			initData.data = initData.data.map((d: any) => ({ ...d }));
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("add-row", { id: 7, row: {}, after: 3 });
			store.in.exec("add-row", { id: 8, row: {}, before: 1 });
			store.in.exec("add-row", { id: 9, row: {}, before: 6 });
			store.in.exec("add-row", { id: 10, row: {} });

			const testIds = [
				[8, 1, 2, 3, 7, 4, 5, 9, 6, 10],
				[8, 1, 2, 3, 7, 4, 5, 9, 6],
				[8, 1, 2, 3, 7, 4, 5, 6],
				[1, 2, 3, 7, 4, 5, 6],
				[1, 2, 3, 4, 5, 6],
			];

			let { data } = store.getState();

			for (let i = 0; i < testIds.length; i++) {
				if (!i) expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
				else {
					store.in.exec("undo", undefined);
					({ data } = store.getState());
					expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
				}
			}

			for (let i = testIds.length - 2; i >= 0; i--) {
				store.in.exec("redo", undefined);
				({ data } = store.getState());
				expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
			}
		});
		test("can undo/redo after deleting rows", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("delete-row", { id: 1 });
			store.in.exec("delete-row", { id: 3 });
			store.in.exec("delete-row", { id: 6 });

			const testIds = [
				[2, 4, 5],
				[2, 4, 5, 6],
				[2, 3, 4, 5, 6],
				[1, 2, 3, 4, 5, 6],
			];

			let { data } = store.getState();

			for (let i = 0; i < testIds.length; i++) {
				if (!i) expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
				else {
					store.in.exec("undo", undefined);
					({ data } = store.getState());
					expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
				}
			}

			for (let i = testIds.length - 2; i >= 0; i--) {
				store.in.exec("redo", undefined);
				({ data } = store.getState());
				expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
			}
		});
		test("can undo/redo after updating rows", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			const testRows = [
				{
					id: 1,
					row: { id: 1, name: "Item 1 new", type: "Type 1 new" },
				},
				{
					id: 3,
					row: { id: 3, name: "Item 3 new", type: "Type 3 new" },
				},
				{
					id: 1,
					row: { id: 1, name: "Item 1 new new", type: "Type new" },
				},
			];

			for (let i = 0; i < testRows.length; i++) {
				store.in.exec("update-row", testRows[i]);
			}

			let { data } = store.getState();

			for (let i = testRows.length - 2; i >= 0; i--) {
				store.in.exec("undo", undefined);
				({ data } = store.getState());
				expect(findById(data, testRows[i].id)).to.deep.eq(
					testRows[i].row
				);
			}

			store.in.exec("undo", undefined);

			for (let i = 0; i < testRows.length; i++) {
				store.in.exec("redo", undefined);
				({ data } = store.getState());
				expect(findById(data, testRows[i].id)).to.deep.eq(
					testRows[i].row
				);
			}
		});
		test("can undo/redo after updating cells", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			const updateCells = [
				{ id: 1, column: "name", value: "Item 1 new" },
				{ id: 1, column: "name", value: "Item 1 new new" },
				{ id: 3, column: "type", value: "Type 3 new" },
				{ id: 5, column: "type", value: "Type 5 new" },
			];
			const previousCellValues: any[] = [];

			for (let i = 0; i < updateCells.length; i++) {
				const row = findById(store.getState().data, updateCells[i].id);
				previousCellValues.push(row[updateCells[i].column]);
				store.in.exec("update-cell", updateCells[i]);
			}

			let { data } = store.getState();

			for (let i = updateCells.length - 1; i >= 0; i--) {
				store.in.exec("undo", undefined);
				({ data } = store.getState());
				const row = findById(data, updateCells[i].id);
				expect(row[updateCells[i].column]).to.deep.eq(
					previousCellValues[i]
				);
			}

			for (let i = 0; i < updateCells.length; i++) {
				store.in.exec("redo", undefined);
				({ data } = store.getState());
				const row = findById(data, updateCells[i].id);
				expect(row[updateCells[i].column]).to.deep.eq(
					updateCells[i].value
				);
			}
		});
		test("can undo/redo after showing/hiding columns", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("hide-column", { id: "name" });
			store.in.exec("hide-column", { id: "type" });
			let { columns } = store.getState();
			expect(columns.filter(c => c.hidden).length).to.eq(2);

			store.in.exec("undo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "type")?.hidden).to.eq(false);

			store.in.exec("undo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "name")?.hidden).to.eq(false);

			store.in.exec("redo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "name")?.hidden).to.eq(true);
			expect(findColumnById(columns, "type")?.hidden).to.eq(false);
		});
		test("can undo/redo after collapsing/expanding columns", () => {
			const initData = getData();
			initData.columns.forEach(
				(c: any) =>
					(c.header = { text: c.header, collapsible: true } as any)
			);
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("collapse-column", { id: "name" });
			store.in.exec("collapse-column", { id: "type" });
			let { columns } = store.getState();
			expect(
				columns.filter(c => (c.header as IHeaderCell)?.collapsed).length
			).to.eq(2);

			store.in.exec("undo", undefined);
			({ columns } = store.getState());
			expect(
				(findColumnById(columns, "type")?.header as IHeaderCell)
					?.collapsed
			).to.eq(false);
			expect(
				(findColumnById(columns, "name")?.header as IHeaderCell)
					?.collapsed
			).to.eq(true);

			store.in.exec("undo", undefined);
			({ columns } = store.getState());
			expect(
				(findColumnById(columns, "name")?.header as IHeaderCell)
					?.collapsed
			).to.eq(false);

			store.in.exec("redo", undefined);
			({ columns } = store.getState());
			expect(
				(findColumnById(columns, "name")?.header as IHeaderCell)
					?.collapsed
			).to.eq(true);
			expect(
				(findColumnById(columns, "type")?.header as IHeaderCell)
					?.collapsed
			).to.eq(false);
		});
		test("can undo/redo after resizing the column", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("resize-column", { id: "name", width: 220 });
			store.in.exec("resize-column", { id: "name", width: 500 });

			store.in.exec("undo", undefined);
			let { columns } = store.getState();
			expect(findColumnById(columns, "name")?.width).to.eq(220);

			store.in.exec("redo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "name")?.width).to.eq(500);

			store.in.exec("resize-column", { id: "name", width: 350 });
			store.in.exec("undo", undefined);
			store.in.exec("undo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "name")?.width).to.eq(220);

			store.in.exec("redo", undefined);
			store.in.exec("redo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "name")?.width).to.eq(350);
		});
		test("can undo/redo after resizing the column with 'inProgress' property", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			for (let i = 1; i < 11; i++) {
				store.in.exec("resize-column", {
					id: "name",
					width: 160 + i,
					inProgress: true,
				});
			}
			store.in.exec("resize-column", {
				id: "name",
				width: 170,
				inProgress: false,
			});

			let { columns } = store.getState();

			({ columns } = store.getState());
			expect(findColumnById(columns, "name")?.width).to.eq(170);

			store.in.exec("undo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "name")?.width).to.eq(160);

			store.in.exec("redo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "name")?.width).to.eq(170);
		});
		test("can undo/redo after resizing the row", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("resize-row", { id: 1, height: 50 });
			store.in.exec("resize-row", { id: 2, height: 75 });

			store.in.exec("undo", undefined);
			let { data } = store.getState();
			expect(findById(data, 1)?.rowHeight).to.eq(50);
			expect(findById(data, 2)?.rowHeight).to.eq(undefined);

			store.in.exec("undo", undefined);
			({ data } = store.getState());
			expect(findById(data, 1)?.rowHeight).to.eq(undefined);
			expect(findById(data, 2)?.rowHeight).to.eq(undefined);

			store.in.exec("redo", undefined);
			store.in.exec("redo", undefined);
			({ data } = store.getState());
			expect(findById(data, 1)?.rowHeight).to.eq(50);
			expect(findById(data, 2)?.rowHeight).to.eq(75);
		});
		test("can undo/redo after resizing the row with 'inProgress' property", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			for (let i = 1; i < 11; i++) {
				store.in.exec("resize-row", {
					id: 2,
					height: 40 + i,
					inProgress: true,
				});
			}
			store.in.exec("resize-row", {
				id: 2,
				height: 50,
				inProgress: false,
			});

			let { data } = store.getState();

			store.in.exec("undo", undefined);
			({ data } = store.getState());
			expect(findById(data, 2)?.rowHeight).to.eq(undefined);

			store.in.exec("redo", undefined);
			({ data } = store.getState());
			expect(findById(data, 2)?.rowHeight).to.eq(50);
		});
		test("can undo/redo after opening/closing branches in tree mode", () => {
			const initData = getData("tree");
			resetState({
				...initData,
				undo: true,
			});

			const ids = [1, 4, 14];

			ids.forEach(id => store.in.exec("close-row", { id }));

			store.in.exec("undo", undefined);
			let { flatData } = store.getState();
			expect(
				flatData.filter(d => ids.includes(d.id)).map(d => d.open)
			).to.deep.eq([false, false, true]);

			store.in.exec("undo", undefined);
			({ flatData } = store.getState());
			expect(
				flatData.filter(d => ids.includes(d.id)).map(d => d.open)
			).to.deep.eq([false, true, true]);

			store.in.exec("redo", undefined);
			({ flatData } = store.getState());
			expect(
				flatData.filter(d => ids.includes(d.id)).map(d => d.open)
			).to.deep.eq([false, false, true]);

			store.in.exec("redo", undefined);
			({ flatData } = store.getState());
			expect(
				flatData.filter(d => ids.includes(d.id)).map(d => d.open)
			).to.deep.eq([false, false, false]);
		});
		test("can undo/redo after combinations of different actions", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("add-row", { id: 7, row: {}, after: 3 });
			store.in.exec("hide-column", { id: "type" });
			store.in.exec("delete-row", { id: 1 });
			store.in.exec("update-cell", {
				id: 6,
				column: "name",
				value: "Item 6 new",
			});

			let { data, columns } = store.getState();

			store.in.exec("undo", undefined);
			({ data, columns } = store.getState());
			expect(findById(data, 6).name).to.eq("Item 6");
			expect(data.map(d => d.id)).to.deep.eq([2, 3, 7, 4, 5, 6]);
			expect(findColumnById(columns, "type")?.hidden).to.eq(true);

			store.in.exec("undo", undefined);
			({ data, columns } = store.getState());
			expect(data.map(d => d.id)).to.deep.eq([1, 2, 3, 7, 4, 5, 6]);
			expect(findColumnById(columns, "type")?.hidden).to.eq(true);

			store.in.exec("redo", undefined);
			({ data, columns } = store.getState());
			expect(data.map(d => d.id)).to.deep.eq([2, 3, 7, 4, 5, 6]);
			expect(findColumnById(columns, "type")?.hidden).to.eq(true);

			store.in.exec("undo", undefined);
			store.in.exec("undo", undefined);
			({ columns } = store.getState());
			expect(findColumnById(columns, "type")?.hidden).to.eq(false);

			store.in.exec("undo", undefined);
			({ data } = store.getState());
			expect(data.map(d => d.id)).to.deep.eq([1, 2, 3, 4, 5, 6]);

			store.in.exec("redo", undefined);
			store.in.exec("redo", undefined);
			({ data, columns } = store.getState());
			expect(data.map(d => d.id)).to.deep.eq([1, 2, 3, 7, 4, 5, 6]);
			expect(findColumnById(columns, "type")?.hidden).to.eq(true);

			store.in.exec("add-row", { id: 8, row: {} });
			store.in.exec("redo", undefined);
			({ data } = store.getState());
			expect(data.length).to.eq(8);

			store.in.exec("undo", undefined);
			({ data } = store.getState());
			expect(data.length).to.eq(7);
		});
		test("can undo/redo after moving items", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("move-item", { id: 2, target: 5 });
			store.in.exec("move-item", { id: 6, target: 5, mode: "before" });
			store.in.exec("move-item", { id: 3, target: 1, mode: "before" });
			store.in.exec("move-item", { id: 4, target: 6 });

			const testIds = [
				[3, 1, 6, 4, 5, 2],
				[3, 1, 4, 6, 5, 2],
				[1, 3, 4, 6, 5, 2],
				[1, 3, 4, 5, 2, 6],
				[1, 2, 3, 4, 5, 6],
			];

			let { data } = store.getState();

			for (let i = 1; i < testIds.length; i++) {
				store.in.exec("undo", undefined);
				({ data } = store.getState());
				expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
			}

			for (let i = testIds.length - 2; i >= 0; i--) {
				store.in.exec("redo", undefined);
				({ data } = store.getState());
				expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
			}

			store.in.exec("undo", undefined);
			({ data } = store.getState());
			expect(data.map(d => d.id)).to.deep.eq(testIds[1]);
		});
		test("can undo/redo after moving items with 'inProgress' property", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			for (let i = 1; i < 5; i++) {
				store.in.exec("move-item", {
					id: 1,
					target: i + 1,
					inProgress: true,
				});
			}
			store.in.exec("move-item", { id: 1, target: 5, inProgress: false });

			store.in.exec("move-item", {
				id: 6,
				target: 1,
				mode: "before",
				inProgress: true,
			});
			store.in.exec("move-item", {
				id: 6,
				target: 5,
				mode: "before",
				inProgress: true,
			});
			store.in.exec("move-item", {
				id: 6,
				target: 4,
				mode: "before",
				inProgress: true,
			});
			store.in.exec("move-item", {
				id: 6,
				target: 4,
				mode: "before",
				inProgress: false,
			});

			let { data } = store.getState();

			const testIds = [
				[2, 3, 6, 4, 5, 1],
				[2, 3, 4, 5, 1, 6],
				[1, 2, 3, 4, 5, 6],
			];

			for (let i = 1; i < testIds.length; i++) {
				store.in.exec("undo", undefined);
				({ data } = store.getState());
				expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
			}

			for (let i = testIds.length - 2; i >= 0; i--) {
				store.in.exec("redo", undefined);
				({ data } = store.getState());
				expect(data.map(d => d.id)).to.deep.eq(testIds[i]);
			}
		});
		test("can undo/redo after moving items in tree mode", () => {
			const initData = getData("tree_short");
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("move-item", { id: 2, target: 6 });
			store.in.exec("move-item", { id: 7, target: 3, mode: "before" });
			store.in.exec("move-item", { id: 8, target: 9 });
			store.in.exec("move-item", { id: 13, target: 12, mode: "before" });

			const testIds = [
				[1, 7, 3, 4, 5, 6, 2, 9, 8, 10, 11, 13, 12],
				[1, 7, 3, 4, 5, 6, 2, 9, 8, 10, 11, 12, 13],
				[1, 7, 3, 4, 5, 6, 2, 8, 9, 10, 11, 12, 13],
				[1, 3, 4, 5, 6, 2, 7, 8, 9, 10, 11, 12, 13],
				[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
			];

			let { flatData } = store.getState();

			for (let i = 1; i < testIds.length; i++) {
				store.in.exec("undo", undefined);
				({ flatData } = store.getState());
				expect(flatData.map(d => d.id)).to.deep.eq(testIds[i]);
			}

			for (let i = testIds.length - 2; i >= 0; i--) {
				store.in.exec("redo", undefined);
				({ flatData } = store.getState());
				expect(flatData.map(d => d.id)).to.deep.eq(testIds[i]);
			}

			store.in.exec("undo", undefined);
			({ flatData } = store.getState());
			expect(flatData.map(d => d.id)).to.deep.eq(testIds[1]);
		});
		test("can undo/redo after copying items", () => {
			const initData = getData();
			resetState({
				...initData,
				undo: true,
			});

			store.in.exec("copy-row", { id: 1, target: 5 });
			store.in.exec("copy-row", { id: 3, target: 1, mode: "before" });

			let data = store.getState().data as IRow[];

			const copiedRow1 = data[6];
			const copiedRow2 = data[0];

			const testIds = [
				[1, 2, 3, 4, 5, 6],
				[1, 2, 3, 4, 5, copiedRow1.id, 6],
				[copiedRow2.id, 1, 2, 3, 4, 5, copiedRow1.id, 6],
			];

			store.in.exec("undo", undefined);
			data = store.getState().data as IRow[];
			expect(data.map(d => d.id)).to.deep.eq(testIds[1]);

			store.in.exec("undo", undefined);
			data = store.getState().data as IRow[];
			expect(data.map(d => d.id)).to.deep.eq(testIds[0]);

			store.in.exec("redo", undefined);
			store.in.exec("redo", undefined);
			data = store.getState().data as IRow[];
			expect(data.map(d => d.id)).to.deep.eq(testIds[2]);
			expect(data[0].name).to.eq(data[3].name);
			expect(data[6].name).to.eq(data[1].name);
		});
	});

	describe("search-rows", () => {
		test("should search rows with basic text search", () => {
			resetState();

			store.in.exec("search-rows", { search: "It" });

			let search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("It");
			for (let i = 1; i <= 6; i++) {
				expect(search.rows[i]).to.deep.equal({ name: true });
			}

			store.in.exec("search-rows", { search: "1" });

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("1");
			expect(search.rows[1]).to.deep.equal({
				id: true,
				name: true,
				type: true,
			});
			[2, 3].forEach(id => {
				expect(search.rows[id]).to.deep.equal({ type: true });
			});

			store.in.exec("search-rows", { search: "2" });

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("2");
			expect(search.rows[2]).to.deep.equal({ id: true, name: true });
			[4, 5, 6].forEach(id => {
				expect(search.rows[id]).to.deep.equal({ type: true });
			});

			store.in.exec("search-rows", { search: "Item 2" });

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("Item 2");
			expect(search.rows).to.deep.equal({ 2: { name: true } });

			store.in.exec("search-rows", { search: "items" });

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("items");
			expect(search.rows).to.deep.equal({});
		});

		test("should search rows with specific column", () => {
			resetState();

			store.in.exec("search-rows", {
				search: "item",
				columns: { name: true },
			});

			let search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("item");
			for (let i = 1; i <= 6; i++) {
				expect(search.rows[i]).to.deep.equal({ name: true });
			}

			store.in.exec("search-rows", {
				search: "item",
				columns: { type: true },
			});

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("item");
			expect(search.rows).to.deep.equal({});
		});

		test("should search rows with multiple specific columns", () => {
			resetState();

			store.in.exec("search-rows", {
				search: "t",
				columns: { name: true, type: true },
			});

			let search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("t");
			for (let i = 1; i <= 6; i++) {
				expect(search.rows[i]).to.deep.equal({
					name: true,
					type: true,
				});
			}

			store.in.exec("search-rows", {
				search: "ty",
				columns: { name: true, type: true },
			});

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("ty");
			for (let i = 1; i <= 6; i++) {
				expect(search.rows[i]).to.deep.equal({ type: true });
			}

			store.in.exec("search-rows", {
				search: "tyyy",
				columns: { name: true, type: true },
			});

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("tyyy");
			expect(search.rows).to.deep.equal({});
		});

		test("should handle case-insensitive search", () => {
			resetState();

			store.in.exec("search-rows", { search: "ITEM 1" });

			let search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("ITEM 1");
			expect(search.rows).to.deep.equal({ 1: { name: true } });

			store.in.exec("search-rows", {
				search: "TyPe 2",
				columns: { name: true, type: true },
			});

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("TyPe 2");
			[4, 5, 6].forEach(id => {
				expect(search.rows[id]).to.deep.equal({ type: true });
			});
		});

		test("should handle empty search string", () => {
			resetState();

			store.in.exec("search-rows", { search: "" });

			let search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("");
			expect(search.rows).to.deep.equal({});

			store.in.exec("search-rows", {
				search: "",
				column: { name: true },
			});

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("");
			expect(search.rows).to.deep.equal({});
		});

		test("should handle whitespace-only search", () => {
			resetState();

			store.in.exec("search-rows", { search: "  Item   " });

			let search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("  Item   ");
			for (let i = 1; i <= 6; i++) {
				expect(search.rows[i]).to.deep.equal({ name: true });
			}

			store.in.exec("search-rows", {
				search: "  pe 1   ",
				columns: { name: true, type: true },
			});

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("  pe 1   ");
			[1, 2, 3].forEach(id => {
				expect(search.rows[id]).to.deep.equal({ type: true });
			});
		});

		test("should handle data with empty values", () => {
			resetState(getData("empty"));

			store.in.exec("search-rows", { search: "em" });

			let search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("em");
			[1, 4, 5, 8].forEach(id =>
				expect(search.rows[id]).to.deep.equal({ name: true })
			);

			store.in.exec("search-rows", {
				search: "1",
				columns: { name: true, type: true },
			});

			search = store.getState().search as ISearchValue;

			expect(search.value).to.eq("1");
			expect(search.rows).to.deep.equal({
				1: { name: true, type: true },
				2: { type: true },
				3: { type: true },
			});
		});
	});

	describe("copy-row", () => {
		test("should copy row after target", () => {
			resetState();

			store.in.exec("copy-row", { id: 2, target: 5 });

			const data = store.getState().data as IRow[];

			expect(data.length).to.eq(7);
			const targetRow = data[1];
			const copiedRow = data[5];
			expect(copiedRow.id !== 2).to.eq(true);
			expect(copiedRow.name).to.eq(targetRow.name);
			expect(copiedRow.type).to.eq(targetRow.type);
		});

		test("should copy row before target", () => {
			resetState();

			store.in.exec("copy-row", { id: 4, target: 1, mode: "before" });

			const data = store.getState().data as IRow[];

			expect(data.length).to.eq(7);
			const targetRow = data[4];
			const copiedRow = data[0];
			expect(copiedRow.id !== 4).to.eq(true);
			expect(copiedRow.name).to.eq(targetRow.name);
			expect(copiedRow.type).to.eq(targetRow.type);
		});

		test("should copy row after self", () => {
			resetState();

			store.in.exec("copy-row", { id: 1, target: 1 });

			const data = store.getState().data as IRow[];

			expect(data.length).to.eq(7);
			const targetRow = data[0];
			const copiedRow = data[1];
			expect(copiedRow.id !== 1).to.eq(true);
			expect(copiedRow.name).to.eq(targetRow.name);
			expect(copiedRow.type).to.eq(targetRow.type);
		});

		test("should copy row before self", () => {
			resetState();

			store.in.exec("copy-row", { id: 1, target: 1, mode: "before" });

			const data = store.getState().data as IRow[];

			expect(data.length).to.eq(7);
			const targetRow = data[1];
			const copiedRow = data[0];
			expect(copiedRow.id !== 1).to.eq(true);
			expect(copiedRow.name).to.eq(targetRow.name);
			expect(copiedRow.type).to.eq(targetRow.type);
		});

		test("should not perform copy with a wrong ID specified", () => {
			resetState();

			store.in.exec("copy-row", {
				id: "someId",
				target: 4,
			});

			const data = store.getState().data as IRow[];

			expect(data.map(x => x.id)).to.deep.eq([1, 2, 3, 4, 5, 6]);
		});

		test("should not perform copy with a wrong target specified", () => {
			resetState();

			store.in.exec("copy-row", {
				id: 4,
				target: "someId",
			});

			const data = store.getState().data as IRow[];

			expect(data.map(x => x.id)).to.deep.eq([1, 2, 3, 4, 5, 6]);
		});

		test.skip("should copy row after target in tree mode", () => {
			resetState(getData("tree_short"));

			store.in.exec("copy-row", { id: 2, target: 5 });

			const { flatData } = store.getState();

			expect(flatData.length).to.eq(14);
			const targetRow = flatData[1];
			const copiedRow = flatData[5];
			expect(copiedRow.id !== targetRow.id).to.eq(true);
			expect(copiedRow.name).to.eq(targetRow.name);
			expect(copiedRow.type).to.eq(targetRow.type);
			expect(copiedRow.parent).to.eq(3);
			expect(flatData[3].data.length).to.eq(4);
			expect(flatData[3].data[1].id).to.eq(copiedRow.id);
		});

		test.skip("should copy row with children after target in tree mode", () => {
			resetState(getData("tree_short"));

			store.in.exec("copy-row", { id: 1, target: 10 });

			const { flatData } = store.getState();

			expect(flatData.length).to.eq(4);
			const targetRow = flatData[0];
			const copiedRow = flatData[10];
			expect(copiedRow.id !== targetRow.id).to.eq(true);
			expect(copiedRow.name).to.eq(targetRow.name);
			expect(copiedRow.type).to.eq(targetRow.type);
			expect(copiedRow.data.length).to.eq(targetRow.data.length);
			for (let i = 0; i < copiedRow.data.length; i++) {
				const tc = targetRow.data[i];
				const cc = copiedRow.data[i];
				expect(tc.id !== cc.id).to.eq(true);
				expect(tc.name).to.eq(cc.name);
				expect(tc.type).to.eq(cc.type);
				expect(cc.parent).to.eq(copiedRow.id);
			}
			expect(copiedRow.parent).to.eq(3);
			expect(flatData[3].data.length).to.eq(4);
			expect(flatData[3].data[1].id).to.eq(copiedRow.id);
		});
	});

	describe("move-column", () => {
		test("moves column right within same zone", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", { id: "col2", mode: "right" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col3", "col2", "col4", "col5"]);
		});

		test("moves column left within same zone", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", { id: "col3", mode: "left" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col3", "col2", "col4", "col5"]);
		});

		test("moves column to target position with before mode", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", {
				id: "col1",
				target: "col4",
				mode: "before",
			});

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col1", "col4", "col5"]);
		});

		test("moves column to target position with after mode", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", {
				id: "col1",
				target: "col4",
				mode: "after",
			});

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col4", "col1", "col5"]);
		});

		test("does not move if source equals target", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", {
				id: "col2",
				target: "col2",
				mode: "before",
			});

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
		});

		test("does not move if id is wrong", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", { id: "col123", mode: "right" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
		});

		test("does not move if target is wrong", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", {
				id: "col1",
				target: "col123",
				mode: "before",
			});

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
		});

		test("does not move if neither mode nor target provided", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", { id: "col2" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
		});

		test("does not move if 'before' mode is provided without target", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", { id: "col2", mode: "before" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
		});

		test("does not move first column left", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", { id: "col1", mode: "left" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
		});

		test("does not move last column right", () => {
			resetState(getData("data_columns"));

			store.in.exec("move-column", { id: "col5", mode: "right" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
		});

		test("skips hidden columns when moving right", () => {
			resetState(getData("data_columns"));
			store.in.exec("hide-column", { id: "col3", mode: true });

			store.in.exec("move-column", { id: "col2", mode: "right" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col3", "col4", "col2", "col5"]);
		});

		test("skips hidden columns when moving left", () => {
			resetState(getData("data_columns"));
			store.in.exec("hide-column", { id: "col2", mode: true });

			store.in.exec("move-column", { id: "col3", mode: "left" });

			const { columns } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col3", "col1", "col2", "col4", "col5"]);
		});

		test("moving right from left pinned zone decreases split.left", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 1 } });

			store.in.exec("move-column", { id: "col1", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
			expect(split.left).to.eq(0);
		});

		test("moving left from right pinned zone decreases split.right", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 1 } });

			store.in.exec("move-column", { id: "col5", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
			expect(split.right).to.eq(0);
		});

		test("moving left from right pinned zone across hidden does not swap columns", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 0, right: 1 } });
			store.in.exec("hide-column", { id: "col4", mode: true });

			store.in.exec("move-column", { id: "col5", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
			expect(split.right).to.eq(0);
		});

		test("moving right from left pinned zone across hidden does not swap columns", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 0 } });
			store.in.exec("hide-column", { id: "col2", mode: true });

			store.in.exec("move-column", { id: "col1", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
			expect(split.left).to.eq(0);
		});

		test("move-column event expands target split zone when crossing zones", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 1 } });

			store.in.exec("move-column", {
				id: "col1",
				target: "col5",
				mode: "after",
			});

			const { split } = store.getState();
			expect(split.left).to.eq(0);
			expect(split.right).to.eq(2);
		});

		test("moving right pinned column left across hidden pinned keeps moved column unpinned", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 0, right: 2 } });
			store.in.exec("hide-column", { id: "col4", mode: true });

			store.in.exec("move-column", { id: "col5", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col5", "col4"]);
			expect(split.right).to.eq(1);
		});

		test("moving left pinned column right across hidden pinned keeps moved column unpinned", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 2, right: 0 } });
			store.in.exec("hide-column", { id: "col2", mode: true });

			store.in.exec("move-column", { id: "col1", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col1", "col3", "col4", "col5"]);
			expect(split.left).to.eq(1);
		});

		test("moving unpinned column left into left pinned across hidden enters pinned zone", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 2, right: 0 } });
			store.in.exec("hide-column", { id: "col2", mode: true });

			store.in.exec("move-column", { id: "col3", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col3", "col2", "col4", "col5"]);
			expect(split.left).to.eq(3);
		});

		test("moving unpinned column right into right pinned across hidden enters pinned zone", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 0, right: 2 } });
			store.in.exec("hide-column", { id: "col4", mode: true });

			store.in.exec("move-column", { id: "col3", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col4", "col3", "col5"]);
			expect(split.right).to.eq(3);
		});

		// boundary cases: hidden columns on sides of split zone

		test("moving left pinned right out of split with hidden straddling the boundary unpins source", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 2, right: 0 } });
			store.in.exec("hide-column", { id: "col2", mode: true });
			store.in.exec("hide-column", { id: "col3", mode: true });

			store.in.exec("move-column", { id: "col1", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col1", "col3", "col4", "col5"]);
			expect(split.left).to.eq(1);
		});

		test("moving right pinned left out of split with hidden straddling the boundary unpins source", () => {
			// unpinned: col1, col2, col3(h); pinned-right: col4(h), col5
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 0, right: 2 } });
			store.in.exec("hide-column", { id: "col3", mode: true });
			store.in.exec("hide-column", { id: "col4", mode: true });

			store.in.exec("move-column", { id: "col5", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col5", "col4"]);
			expect(split.right).to.eq(1);
		});

		test("moving unpinned left into left pinned with hidden straddling the boundary pins source", () => {
			// pinned-left: col1; unpinned: col2(h), col3(h), col4, col5
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 0 } });
			store.in.exec("hide-column", { id: "col2", mode: true });
			store.in.exec("hide-column", { id: "col3", mode: true });

			store.in.exec("move-column", { id: "col4", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col4", "col2", "col3", "col5"]);
			expect(split.left).to.eq(2);
		});

		test("moving unpinned right into right pinned with hidden straddling the boundary pins source", () => {
			// unpinned: col1, col2, col3(h), col4(h); pinned-right: col5
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 0, right: 1 } });
			store.in.exec("hide-column", { id: "col3", mode: true });
			store.in.exec("hide-column", { id: "col4", mode: true });

			store.in.exec("move-column", { id: "col2", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col3", "col4", "col2", "col5"]);
			expect(split.right).to.eq(2);
		});

		test("moving left pinned right with long hidden chain crossing the boundary unpins source", () => {
			// pinned-left: col1, col2(h), col3(h); unpinned: col4(h), col5
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 3, right: 0 } });
			store.in.exec("hide-column", { id: "col2", mode: true });
			store.in.exec("hide-column", { id: "col3", mode: true });
			store.in.exec("hide-column", { id: "col4", mode: true });

			store.in.exec("move-column", { id: "col1", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col1", "col4", "col5"]);
			expect(split.left).to.eq(2);
		});

		test("moving right pinned left with long hidden chain crossing the boundary unpins source", () => {
			// unpinned: col1, col2(h); pinned-right: col3(h), col4(h), col5
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 0, right: 3 } });
			store.in.exec("hide-column", { id: "col2", mode: true });
			store.in.exec("hide-column", { id: "col3", mode: true });
			store.in.exec("hide-column", { id: "col4", mode: true });

			store.in.exec("move-column", { id: "col5", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col5", "col3", "col4"]);
			expect(split.right).to.eq(2);
		});

		// target mode: covering opposite-direction crossings, hidden between
		// source and target, inside-zone moves, and crossing into split zones

		test("move-column event expands right and shrinks left when crossing left to right", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 1 } });

			store.in.exec("move-column", {
				id: "col1",
				target: "col5",
				mode: "after",
			});

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col4", "col5", "col1"]);
			expect(split.left).to.eq(0);
			expect(split.right).to.eq(2);
		});

		test("move-column event with target across hidden columns moves correctly", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 1 } });
			store.in.exec("hide-column", { id: "col3", mode: true });

			store.in.exec("move-column", {
				id: "col1",
				target: "col5",
				mode: "after",
			});

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col4", "col5", "col1"]);
			expect(split.left).to.eq(0);
			expect(split.right).to.eq(2);
		});

		test("target before within left pinned zone reorders without changing split", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 2, right: 0 } });

			store.in.exec("move-column", {
				id: "col2",
				target: "col1",
				mode: "before",
			});

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col1", "col3", "col4", "col5"]);
			expect(split.left).to.eq(2);
		});

		test("target after within right pinned zone reorders without changing split", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 0, right: 2 } });

			store.in.exec("move-column", {
				id: "col4",
				target: "col5",
				mode: "after",
			});

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col5", "col4"]);
			expect(split.right).to.eq(2);
		});

		test("target moves unpinned column into left pinned zone with before mode", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 0 } });

			store.in.exec("move-column", {
				id: "col4",
				target: "col1",
				mode: "before",
			});

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col4", "col1", "col2", "col3", "col5"]);
			expect(split.left).to.eq(2);
		});

		test("target moves left pinned column into unpinned zone shrinks left split", () => {
			const initData = getData("data_columns");
			resetState({ ...initData, split: { left: 1, right: 0 } });

			store.in.exec("move-column", {
				id: "col1",
				target: "col4",
				mode: "after",
			});

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col4", "col1", "col5"]);
			expect(split?.left || 0).to.eq(0);
		});
	});

	describe("pin-column", () => {
		test("pins column to left", () => {
			resetState(getData("data_columns"));

			store.in.exec("pin-column", { id: "col2", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col1", "col3", "col4", "col5"]);
			expect(split.left).to.eq(1);
		});

		test("pins column to right", () => {
			resetState(getData("data_columns"));

			store.in.exec("pin-column", { id: "col3", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col4", "col5", "col3"]);
			expect(split.right).to.eq(1);
		});

		test("pins column to left without reorder when already first", () => {
			resetState(getData("data_columns"));

			store.in.exec("pin-column", { id: "col1", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
			expect(split.left).to.eq(1);
		});

		test("unpins column from left", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col1", mode: "left" });

			store.in.exec("pin-column", { id: "col1", mode: "unpin" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
			expect(split?.left || 0).to.eq(0);
		});

		test("unpins column from right", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col4", mode: "right" });

			store.in.exec("pin-column", { id: "col4", mode: "unpin" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col5", "col4"]);
			expect(split?.right || 0).to.eq(0);
		});

		test("pins multiple columns to left", () => {
			resetState(getData("data_columns"));

			store.in.exec("pin-column", { id: "col2", mode: "left" });
			store.in.exec("pin-column", { id: "col3", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col1", "col4", "col5"]);
			expect(split.left).to.eq(2);
		});

		test("unpins non-boundary column from left when multiple are pinned", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col2", mode: "left" });
			store.in.exec("pin-column", { id: "col3", mode: "left" });

			store.in.exec("pin-column", { id: "col2", mode: "unpin" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col3", "col2", "col1", "col4", "col5"]);
			expect(split.left).to.eq(1);
		});

		test("unpins boundary column from left when multiple are pinned", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col2", mode: "left" });
			store.in.exec("pin-column", { id: "col3", mode: "left" });

			store.in.exec("pin-column", { id: "col3", mode: "unpin" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col1", "col4", "col5"]);
			expect(split.left).to.eq(1);
		});

		test("pins multiple columns to right", () => {
			resetState(getData("data_columns"));

			store.in.exec("pin-column", { id: "col2", mode: "right" });
			store.in.exec("pin-column", { id: "col3", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col4", "col5", "col3", "col2"]);
			expect(split.right).to.eq(2);
		});

		test("unpins non-boundary column from right when multiple are pinned", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col2", mode: "right" });
			store.in.exec("pin-column", { id: "col3", mode: "right" });

			store.in.exec("pin-column", { id: "col2", mode: "unpin" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col4", "col5", "col2", "col3"]);
			expect(split.right).to.eq(1);
		});

		test("unpins boundary column from right when multiple are pinned", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col2", mode: "right" });
			store.in.exec("pin-column", { id: "col3", mode: "right" });

			store.in.exec("pin-column", { id: "col3", mode: "unpin" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col4", "col5", "col3", "col2"]);
			expect(split.right).to.eq(1);
		});

		test("moves column from left pin to right pin", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col1", mode: "left" });

			store.in.exec("pin-column", { id: "col1", mode: "right" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col2", "col3", "col4", "col5", "col1"]);
			expect(split?.left || 0).to.eq(0);
			expect(split.right).to.eq(1);
		});

		test("moves column from right pin to left pin", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col4", mode: "right" });

			store.in.exec("pin-column", { id: "col4", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col4", "col1", "col2", "col3", "col5"]);
			expect(split.left).to.eq(1);
			expect(split?.right || 0).to.eq(0);
		});

		test("does not change if already pinned left and pinning left again", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col1", mode: "left" });
			const beforeIds = store.getState().columns.map(c => c.id);
			const beforeSplitLeft = store.getState().split?.left;

			store.in.exec("pin-column", { id: "col1", mode: "left" });

			const afterIds = store.getState().columns.map(c => c.id);
			const afterSplitLeft = store.getState().split?.left;
			expect(afterIds).to.deep.eq(beforeIds);
			expect(beforeSplitLeft).to.eq(1);
			expect(afterSplitLeft).to.eq(beforeSplitLeft);
		});

		test("does not change if already pinned right and pinning right again", () => {
			resetState(getData("data_columns"));
			store.in.exec("pin-column", { id: "col4", mode: "right" });
			const beforeIds = store.getState().columns.map(c => c.id);
			const beforeSplitRight = store.getState().split?.right;

			store.in.exec("pin-column", { id: "col4", mode: "right" });

			const afterIds = store.getState().columns.map(c => c.id);
			const afterSplitRight = store.getState().split?.right;
			expect(afterIds).to.deep.eq(beforeIds);
			expect(beforeSplitRight).to.eq(1);
			expect(afterSplitRight).to.eq(beforeSplitRight);
		});

		test("does not change if unpinning already unpinned column", () => {
			resetState(getData("data_columns"));

			store.in.exec("pin-column", { id: "col2", mode: "unpin" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
			expect(split?.left || 0).to.eq(0);
		});

		test("does not pin if id is wrong", () => {
			resetState(getData("data_columns"));

			store.in.exec("pin-column", { id: "col123", mode: "left" });

			const { columns, split } = store.getState();
			const ids = columns.map(c => c.id);
			expect(ids).to.deep.eq(["col1", "col2", "col3", "col4", "col5"]);
			expect(split?.left || 0).to.eq(0);
		});
	});

	describe("editor", () => {
		function initEditable(editor: any) {
			const data = Array.from({ length: 5 }, (_, i) => ({
				id: i + 1,
				name: `Row ${i + 1}`,
			}));
			const columns = [
				{ id: "id", header: "ID" },
				{ id: "name", header: "Name", editor },
			];
			store = new DataStore(writable);
			store.init({
				data,
				columns,
				sizes: defaultSizes,
				split: { left: 0 },
			});
			return { data, columns };
		}

		test("closes editor when columns make the cell non-editable", () => {
			const { data, columns } = initEditable("text");
			store.in.exec("open-editor", { id: 1, column: "name" });
			expect(store.getState().editor).toMatchObject({
				id: 1,
				column: "name",
			});

			store.init({
				data,
				columns: [
					columns[0],
					{
						...columns[1],
						editor: (row: IRow) => (row.id === 1 ? null : "text"),
					},
				],
			});
			expect(store.getState().editor).toBe(null);
		});

		test("keeps editor when the cell stays editable", () => {
			const { data, columns } = initEditable("text");
			store.in.exec("open-editor", { id: 2, column: "name" });

			store.init({
				data,
				columns: [
					columns[0],
					{
						...columns[1],
						editor: (row: IRow) => (row.id === 1 ? null : "text"),
					},
				],
			});
			expect(store.getState().editor).toMatchObject({
				id: 2,
				column: "name",
			});
		});

		test("closes editor when row data makes the cell non-editable", () => {
			initEditable((row: IRow) => (row.locked ? null : "text"));
			store.in.exec("open-editor", { id: 1, column: "name" });
			store.in.exec("update-row", { id: 1, row: { locked: true } });
			expect(store.getState().editor).toBe(null);
		});

		test("closes editor when its column is hidden", () => {
			initEditable("text");
			store.in.exec("open-editor", { id: 1, column: "name" });
			store.in.exec("hide-column", { id: "name", mode: true });
			expect(store.getState().editor).toBe(null);
		});

		test("Tab does not open next editor when an external flag locks the cell", () => {
			let locked = false;
			initEditable((row: IRow) =>
				locked && row.id === 1 ? null : "text"
			);
			store.in.exec("open-editor", { id: 1, column: "name" });
			store.in.exec("focus-cell", { row: 1, column: "name" });

			// columns and data stay the same, so the store is not notified
			locked = true;
			expect(store.getState().editor).not.toBe(null);

			store.in.exec("hotkey", {
				key: "tab",
				event: { preventDefault: () => {}, target: null } as any,
				isInput: false,
			});
			expect(store.getState().editor).toBe(null);
		});

		test("Shift+Tab does not open prev editor when an external flag locks the cell", () => {
			let locked = false;
			initEditable((row: IRow) =>
				locked && row.id === 2 ? null : "text"
			);
			store.in.exec("open-editor", { id: 2, column: "name" });
			store.in.exec("editor", { value: "changed" });
			locked = true;

			store.in.exec("hotkey", {
				key: "shift+tab",
				event: { preventDefault: () => {}, target: null } as any,
				isInput: false,
			});
			expect(store.getState().editor).toBe(null);
			expect(store.getRow(2).name).toBe("Row 2");
		});

		test("Tab does not open next editor after the cell became non-editable", () => {
			const { data, columns } = initEditable("text");
			store.in.exec("open-editor", { id: 1, column: "name" });
			store.init({
				data,
				columns: [
					columns[0],
					{
						...columns[1],
						editor: (row: IRow) => (row.id === 1 ? null : "text"),
					},
				],
			});
			store.in.exec("hotkey", {
				key: "tab",
				event: { preventDefault: () => {}, target: null } as any,
				isInput: false,
			});
			expect(store.getState().editor).toBe(null);
		});
	});

	describe("select-row", () => {
		test("should select single row", () => {
			resetState();

			const ids = [1, 3, 6];

			let selectedRows;
			ids.forEach(id => {
				store.in.exec("select-row", { id });
				selectedRows = store.getState().selectedRows;
				expect(selectedRows).to.deep.equal([id]);
			});
		});

		test("should toggle multi select rows", () => {
			resetState();

			const ids = [1, 3, 6, 4];

			let selectedRows;
			const result: TID[] = [];
			ids.forEach(id => {
				store.in.exec("select-row", { id, toggle: true });
				result.push(id);
				selectedRows = store.getState().selectedRows;
				expect(selectedRows).to.deep.equal(result);
			});
		});

		test("should select a range of rows", () => {
			resetState();

			store.in.exec("select-row", { id: 1 });
			store.in.exec("select-row", { id: 3, range: true });

			let selectedRows = store.getState().selectedRows;
			expect(selectedRows).to.deep.equal([1, 2, 3]);

			store.in.exec("select-row", { id: 5, range: true });
			selectedRows = store.getState().selectedRows;
			expect(selectedRows).to.deep.equal([1, 2, 3, 4, 5]);
		});
	});

	describe("column spans", () => {
		/* eslint-disable vitest/expect-expect -- assertions are in expectHeader() */
		function getColumns() {
			return [
				{ id: "id" },
				{
					id: "firstName",
					header: [
						{ text: "Main client info", colspan: 5 },
						{ text: "User", colspan: 2 },
						{ text: "First Name" },
					],
					width: 50,
				},
				{
					id: "lastName",
					header: ["", "", "Last Name"],
					width: 60,
				},
				{
					id: "email",
					header: ["", { text: "Email", rowspan: 2 }],
					width: 70,
				},
				{
					id: "companyName",
					header: [
						"",
						{ text: "Company", colspan: 2 },
						{ text: "Name" },
					],
					width: 80,
				},
				{
					id: "city",
					header: ["", "", "City"],
					width: 90,
				},
			];
		}

		function expectHeader(
			id: string,
			cells: {
				text?: string;
				colspan?: number;
				width?: number;
				_hidden?: boolean;
			}[]
		) {
			const column = store.getState()._columns.find(c => c.id === id)!;
			cells.forEach(({ text, colspan, width, _hidden }, i) => {
				if (_hidden) return;
				expect(column.header[i].text).to.eq(text);
				if (colspan) expect(column.header[i].colspan).to.eq(colspan);
				expect(column.header[i].width).to.eq(width);
			});
		}

		test("normalize columns with colspans after hiding columns", () => {
			resetState({ ...getData(), columns: getColumns() });

			store.in.exec("hide-column", { id: "firstName", mode: true });
			expectHeader("lastName", [
				{ text: "Main client info", colspan: 4, width: 300 },
				{ text: "User", colspan: 1, width: 60 },
				{ text: "Last Name", width: 60 },
			]);

			store.in.exec("hide-column", { id: "lastName", mode: true });
			expectHeader("email", [
				{ text: "Main client info", colspan: 3, width: 240 },
				{ text: "Email", width: 70 },
				{ _hidden: true },
			]);

			store.in.exec("hide-column", { id: "companyName", mode: true });
			expectHeader("email", [
				{ text: "Main client info", colspan: 2, width: 160 },
				{ text: "Email", width: 70 },
				{ _hidden: true },
			]);
			expectHeader("city", [
				{ _hidden: true },
				{ text: "Company", colspan: 1, width: 90 },
				{ text: "City", width: 90 },
			]);

			store.in.exec("hide-column", { id: "city", mode: true });
			expectHeader("email", [
				{ text: "Main client info", colspan: 1, width: 70 },
				{ text: "Email", width: 70 },
				{ _hidden: true },
			]);
		});

		test("normalize columns with colspans after showing columns", () => {
			resetState({ ...getData(), columns: getColumns() });

			store.in.exec("hide-column", { id: "firstName", mode: true });
			store.in.exec("hide-column", { id: "lastName", mode: true });
			store.in.exec("hide-column", { id: "companyName", mode: true });
			store.in.exec("hide-column", { id: "city", mode: true });
			store.in.exec("hide-column", { id: "city", mode: false });

			expectHeader("email", [
				{ text: "Main client info", colspan: 2, width: 160 },
				{ text: "Email", width: 70 },
				{ _hidden: true },
			]);
			expectHeader("city", [
				{ _hidden: true },
				{ text: "Company", colspan: 1, width: 90 },
				{ text: "City", width: 90 },
			]);

			store.in.exec("hide-column", { id: "lastName", mode: false });
			expectHeader("lastName", [
				{ text: "Main client info", colspan: 3, width: 220 },
				{ text: "User", colspan: 1, width: 60 },
				{ text: "Last Name", width: 60 },
			]);

			store.in.exec("hide-column", { id: "firstName", mode: false });
			expectHeader("firstName", [
				{ text: "Main client info", colspan: 4, width: 270 },
				{ text: "User", colspan: 2, width: 110 },
				{ text: "First Name", width: 50 },
			]);

			store.in.exec("hide-column", { id: "companyName", mode: false });
			expectHeader("firstName", [
				{ text: "Main client info", colspan: 5, width: 350 },
				{ text: "User", colspan: 2, width: 110 },
				{ text: "First Name", width: 50 },
			]);
		});
	});
});
