import { Table } from "@/components/elements/table";
import requestData from "@/data/requests.json";
import '@/css/pixelated.global.css';


export default {
	title: 'General/Table',
	component: Table
};

export const Table_Playground = {
	args: {
		data: requestData,
		id: "requestData",
		sortable: true,
		altRowColor: "#f7f7f7",
		searchable: true,
		pagination: true,
		pageSize: 5,
	}
};
