'use client';

import { useEffect, useState } from 'react';

type GlobalSearchProps = {
	query: string;
	onSearch: (query: string) => void;
	onClear: () => void;
};

export default function GlobalSearch({ query, onSearch, onClear }: GlobalSearchProps) {
	const [value, setValue] = useState(query);

	useEffect(() => {
		setValue(query);
	}, [query]);

	return (
		<form
			className="alterations-global-search"
			onSubmit={(event) => {
				event.preventDefault();
				onSearch(value);
			}}
		>
			<label htmlFor="alterations-global-search-input">Search:</label>
			<input
				id="alterations-global-search-input"
				name="query"
				type="search"
				value={value}
				onChange={(event) => setValue(event.target.value)}
			/>
			<button className="button" type="submit">Search</button>
			<button
				className="button"
				type="button"
				onClick={() => {
					setValue('');
					onClear();
				}}
			>
				Clear
			</button>
		</form>
	);
}
