'use client';

import React, { useEffect, useState } from 'react';
import PropTypes, { InferProps } from 'prop-types';
import { SmartImage } from './smartimage';
import { FormEngine } from '../sitebuilder/form/formengine';
import './table.css';

const debug = false;
type TableRowAction = {
	actionType: 'button';
	text: string;
	handler?: (row: Record<string, any>, action: TableRowAction) => void;
	id?: string;
};

/* eslint-disable-next-line */
function isImageURL(url: string) {
  	const isImage = /\.(jpeg|jpg|gif|png|webp|svg|bmp)$/i.test(url);
	const isURL = () => { try { new URL(url); return true; } catch { return false; } };
	return isImage && isURL ;
}

/**
 * Table — renders a simple data table with optional client-side column sorting.
 *
 * @param {array} [props.data] - Array of row objects (each object's keys become column headers).
 * @param {string} [props.id] - DOM id for the table element (required for sortable headers to find the table).
 * @param {boolean} [props.sortable] - Enable click-to-sort on column headers when true.
 * @param {string} [props.altRowColor] - Optional alternate-row background color for zebra striping.
 */
Table.propTypes = {
/** Array of row objects; object keys become table columns. */
	data: PropTypes.array.isRequired,
	/** DOM id used for sorting and header lookups. */
	id: PropTypes.string.isRequired,
	/** Enable clickable column headers for client-side sorting. */
	sortable: PropTypes.bool,
	/** CSS color value used for alternate rows when zebra striping is desired. */
	altRowColor: PropTypes.string,
	/** Optional declarative actions rendered in a final column. */
	rowActions: PropTypes.arrayOf(PropTypes.shape({
		actionType: PropTypes.oneOf(['button']).isRequired,
		text: PropTypes.string.isRequired,
		handler: PropTypes.func,
		id: PropTypes.string,
	})),
	/** Render a FormEngine-backed search control above the table. */
	searchable: PropTypes.bool,
	/** Render client-side pagination controls. */
	pagination: PropTypes.bool,
	/** Number of rows displayed per page when pagination is enabled. */
	pageSize: PropTypes.number,
};
export type TableType = InferProps<typeof Table.propTypes>;
export function Table (props: TableType) {

	const [ tableData, setTableData ] = useState(props.data);
	const [ searchQuery, setSearchQuery ] = useState('');
	const [ currentPage, setCurrentPage ] = useState(1);

	useEffect(() => {
		setTableData(props.data);
		setCurrentPage(1);
	}, [props.data]);

	const normalizedSearchQuery = searchQuery.trim().toLowerCase();
	const filteredData = normalizedSearchQuery
		? tableData.filter((row) => Object.values(row).some((value) =>
			String(value ?? '').trim().toLowerCase().includes(normalizedSearchQuery)
		))
		: tableData;
	const rowsPerPage = props.pageSize && props.pageSize > 0 ? props.pageSize : 10;
	const totalPages = props.pagination ? Math.max(1, Math.ceil(filteredData.length / rowsPerPage)) : 1;
	const page = Math.min(currentPage, totalPages);
	const visibleData = props.pagination
		? filteredData.slice((page - 1) * rowsPerPage, page * rowsPerPage)
		: filteredData;
	const pageNumbers = [];
	if (totalPages <= 5) {
		for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) pageNumbers.push(pageNumber);
	} else {
		const firstPage = page <= 3 ? 1 : page >= totalPages - 2 ? totalPages - 4 : page - 2;
		for (let pageNumber = firstPage; pageNumber < firstPage + 5; pageNumber += 1) pageNumbers.push(pageNumber);
	}
	const showLeadingEllipsis = totalPages > 5 && pageNumbers[0] > 1;
	const showTrailingEllipsis = totalPages > 5 && pageNumbers[pageNumbers.length - 1] < totalPages;

	function submitSearch(event: React.FormEvent<HTMLFormElement>) {
		const value = new FormData(event.currentTarget).get('search')?.toString() ?? '';
		setSearchQuery(value);
		setCurrentPage(1);
	}

	function clearSearch(event: React.MouseEvent<HTMLButtonElement>) {
		event.currentTarget.form?.reset();
		setSearchQuery('');
		setCurrentPage(1);
	}

	function getNestedTableId(parentKey: string, rowIndex: number, cellIndex: number) {
		return `${props.id}-${parentKey}-${rowIndex}-${cellIndex}`;
	}

	function getHeadings (data: Array<{ [key: string]: any }>) {
		if (!data || data.length === 0 || !data[0]) {
			return null;
		}
		const headings = Object.keys(data[0]).map((key, i) => {
			return (props.sortable && props.sortable == true) 
				? <th key={i} onClick={() => { sortTable(key); }}><span>{key}</span> <span className="sort-arrow" /></th>
				: <th key={i}><span>{key}</span></th>;
		});
		if (props.rowActions?.length) headings.push(<th key="actions"><span>Actions</span></th>);
		return <tr>{headings}</tr>;
	}

	// eslint-disable-next-line
	function getRows (data: Array<{ [key: string]: any }>) {
		if (!data || data.length === 0) {
			return <tr><td colSpan={1}>{normalizedSearchQuery ? 'No matching rows.' : 'No data available.'}</td></tr>;
		}
		return data.map((obj, i) => {
			const rowStyle = (props.altRowColor && i % 2 === 1) ? { backgroundColor: props.altRowColor } : {};
			return (
				<tr key={i} style={rowStyle}>
					{getCells(obj)}
					{props.rowActions?.length ? (
						<td>
							{props.rowActions.map((action, actionIndex) => (
								action && action.actionType === 'button' ? (
									<button
										key={action.id ?? `${props.id}-row-${i}-action-${actionIndex}`}
										id={action.id ?? `${props.id}-row-${i}-action-${actionIndex}`}
										className="button"
										type="button"
										onClick={() => action.handler?.(obj, action)}
									>
										{action.text}
									</button>
								) : null
							))}
						</td>
					) : null}
				</tr>
			);
		});
	}

	function getCells (obj:{ [key: string]: any }) {
		// Use entries so we have access to the column key when rendering nested tables
		return Object.entries(obj).map(([key, value], i) => {
			// Defensive rendering: handle React nodes, images, arrays, and objects gracefully
			const myValue = (() => {
				// If it's already a React element, render it directly
				if (React.isValidElement(value)) return value;
				if (isImageURL(value)) return <SmartImage src={value} title={String(value)} alt={String(value)} />;
				if (value === null || value === undefined) return '';
				if (Array.isArray(value)) {
					if (value.length > 0 && value.every((entry) => entry && typeof entry === 'object' && !React.isValidElement(entry))) {
						return <Table id={getNestedTableId(key, i, 0)} data={value} />;
					}
					return value.join(', ');
				}
				if (typeof value === 'object') {
					const nestedRows = Object.entries(value).map(([nestedKey, nestedValue]) => ({
						field: nestedKey,
						value: nestedValue,
					}));
					return <Table id={getNestedTableId(key, i, 0)} data={nestedRows} />;
				}
				return value;
			})();
			return <td key={i} data-testid={`cell-${i}`}>{myValue}</td>;
		});
	}

	/* ========== SORT FUNCTIONS ========== */

	function getHeader(column: string){
		const table = document.getElementById(props.id) as HTMLTableElement;
		const headers = table.querySelectorAll('th');
		let myHeader = undefined;
		headers.forEach(header => {
			if (header.innerText.trim().toUpperCase() === column.trim().toUpperCase()) {
				myHeader = header as HTMLTableCellElement;
			}
		});
		return (myHeader);
	}

	function getDirection(header: HTMLTableCellElement){
		const arrow = header.querySelector('.sort-arrow');
		let oldDirection = '';
		if (arrow){
			const oldClassList = arrow.classList;
			if (oldClassList.contains('asc')) {
				oldDirection = 'asc';
			} else if (oldClassList.contains('desc')) {
				oldDirection = 'desc';
			} 
		}
		return (oldDirection);
	}

	function clearAllArrows() {
		const table = document.getElementById(props.id) as HTMLTableElement;
		const headers = table.querySelectorAll('th');
		headers.forEach(header => {
			const arrow = header.querySelector('.sort-arrow');
			if (arrow) {
				arrow.classList.remove('asc', 'desc');
			}
		});
	}

	function updateArrow(column: string, oldDirection: string) {
		const header = getHeader(column) as unknown as HTMLTableCellElement;
		const arrow = header.querySelector('.sort-arrow');
		if (arrow) {
			if (oldDirection == 'asc') {
				arrow.classList.add('desc');
			} else {
				arrow.classList.add('asc');
			}
		}
	}

	function sortTable(column: string) {
		const oldTableData = [...tableData];
		const myHeader = getHeader(column);
		if (myHeader && getDirection(myHeader) === 'asc') {
			setTableData(oldTableData.sort((a, b) => b[column].localeCompare(a[column])));
		} else {
			setTableData( oldTableData.sort((a, b) => a[column].localeCompare(b[column])) );
		}
		if (myHeader) {
			const oldDirection = getDirection(myHeader);
			clearAllArrows();
			updateArrow(column, oldDirection );
		}
		setCurrentPage(1);
	}

	return (
		<div>
			{props.searchable ? (
				<div className="table-search">
					<FormEngine
						id={`${props.id}-search-form`}
						formData={{
							fields: [
								{
									component: 'FormLabel',
									props: { id: `${props.id}-search`, label: 'Search:' },
								},
								{
									component: 'FormInput',
									props: {
										id: `${props.id}-search`,
										name: 'search',
										type: 'search',
										'aria-label': 'Search table',
									},
								},
								{
									component: 'FormButton',
									props: { id: `${props.id}-search-submit`, text: 'Search', type: 'submit' },
								},
								{
									component: 'FormButton',
									props: {
										id: `${props.id}-search-clear`,
										text: 'Clear',
										type: 'button',
										onClick: clearSearch,
									},
								},
							],
						}}
						handler={submitSearch}
					/>
				</div>
			) : null}
			<table id={props.id ?? undefined} className="pix-table">
				<thead>{getHeadings(visibleData)}</thead>
				<tbody>{getRows(visibleData)}</tbody>
			</table>
			{props.pagination && totalPages > 1 ? (
				<nav className="table-pagination" aria-label="Table pagination">
					<button type="button" aria-label="First page" disabled={page === 1} onClick={() => setCurrentPage(1)}>&lt;&lt;</button>
					<button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => setCurrentPage(page - 1)}>&lt;</button>
					{showLeadingEllipsis ? <span aria-hidden="true">...</span> : null}
					{pageNumbers.map((pageNumber) => (
						<button
							key={pageNumber}
							type="button"
							aria-label={`Page ${pageNumber}`}
							aria-current={pageNumber === page ? 'page' : undefined}
							className={pageNumber === page ? 'current' : ''}
							onClick={() => setCurrentPage(pageNumber)}
						>
							{pageNumber}
						</button>
					))}
					{showTrailingEllipsis ? <span aria-hidden="true">...</span> : null}
					<button type="button" aria-label="Next page" disabled={page === totalPages} onClick={() => setCurrentPage(page + 1)}>&gt;</button>
					<button type="button" aria-label="Last page" disabled={page === totalPages} onClick={() => setCurrentPage(totalPages)}>&gt;&gt;</button>
				</nav>
			) : null}
		</div>
	);

};

