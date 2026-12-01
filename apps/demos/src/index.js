import { mount } from "svelte";
import Demos from "./common/Index.svelte";

import {
	Willow as Grid_Willow,
	WillowDark as Grid_WillowDark,
} from "@svar-ui/svelte-grid";
import {
	Willow as Filter_Willow,
	WillowDark as Filter_WillowDark,
} from "@svar-ui/svelte-filter";
import {
	Willow as Comments_Willow,
	WillowDark as Comments_WillowDark,
} from "@svar-ui/svelte-comments";
import { WillowIcon, WillowDarkIcon } from "./assets/icons/index";

mount(Demos, {
	target: document.querySelector("#wx_demo_area") || document.body,
	props: {
		publicName: "DataGrid",
		productTag: "grid",
		productLink: "datagrid",
		skins: [
			{
				id: "willow",
				label: "Willow",
				components: [Grid_Willow, Filter_Willow, Comments_Willow],
				icon: WillowIcon,
			},
			{
				id: "willow-dark",
				label: "Dark",
				components: [
					Grid_WillowDark,
					Filter_WillowDark,
					Comments_WillowDark,
				],
				icon: WillowDarkIcon,
			},
		],
	},
});
