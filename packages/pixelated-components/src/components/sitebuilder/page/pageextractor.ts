import { parse } from '@babel/parser';

export interface ComponentData {
	component: string;
	props: Record<string, any>;
	children?: ComponentData[];
	path?: string;
}

export interface PageData {
	components: ComponentData[];
}

/**
 * Extracts PageBuilder JSON from a TSX source string
 */
export function extractPageDataFromSource(sourceCode: string, filePath: string = 'filename.tsx'): PageData {
	const ast = parse(sourceCode, {
		sourceType: 'module',
		plugins: ['jsx', 'typescript'],
	});

	const defaultExport = (ast.program.body.find(
		(statement: any) => statement.type === 'ExportDefaultDeclaration'
	) as any)?.declaration;
	if (!defaultExport || !['FunctionDeclaration', 'ArrowFunctionExpression', 'FunctionExpression'].includes(defaultExport.type)) {
		throw new Error('Could not find a default export function.');
	}

	const findReturnExpression = (node: any): any => {
		if (!node) return undefined;
		if (node.type === 'ReturnStatement') return node.argument;
		if (node.type === 'ArrowFunctionExpression' && node.body?.type !== 'BlockStatement') return node.body;
		if (node.type === 'BlockStatement') {
			for (const statement of node.body) {
				const result = findReturnExpression(statement);
				if (result) return result;
			}
			return undefined;
		}
		for (const value of Object.values(node)) {
			if (value && typeof value === 'object') {
				const result = Array.isArray(value)
					? value.map(findReturnExpression).find(Boolean)
					: findReturnExpression(value);
				if (result) return result;
			}
		}
		return undefined;
	};

	const returnExpression = findReturnExpression(defaultExport);
	if (!returnExpression) {
		throw new Error('Could not find a return statement in the default export.');
	}

	const getSource = (node: any): string => sourceCode.slice(node.start, node.end);
	const unwrapExpression = (node: any): any => {
		if (['ParenthesizedExpression', 'TSAsExpression', 'TSTypeAssertion'].includes(node?.type)) {
			return unwrapExpression(node.expression);
		}
		return node;
	};
	const getJsxName = (node: any): string => {
		if (node.type === 'JSXIdentifier') return node.name;
		if (node.type === 'JSXMemberExpression') return `${getJsxName(node.object)}.${getJsxName(node.property)}`;
		return getSource(node);
	};

	// Helper to group consecutive PageHTML components
	const coalesceChildren = (nodes: any[]): ComponentData[] => {
		const results: ComponentData[] = [];
		let currentHtmlBuffer: string[] = [];

		const flushHtml = () => {
			if (currentHtmlBuffer.length > 0) {
				results.push({
					component: 'PageHTML',
					props: { html: currentHtmlBuffer.join('\n') }
				});
				currentHtmlBuffer = [];
			}
		};

		nodes.forEach(node => {
			const processed = processNode(node);
			if (!processed) return;

			const flat = Array.isArray(processed) ? processed : [processed];
			
			flat.forEach(item => {
				if (item.component === 'PageHTML') {
					currentHtmlBuffer.push(item.props.html);
				} else {
					flushHtml();
					results.push(item);
				}
			});
		});

		flushHtml();
		return results;
	};

	// Process the JSX tree
	const processNode = (node: any): ComponentData | ComponentData[] | null => {
		if (!node) return null;

		node = unwrapExpression(node);

		if (node.type === 'JSXElement') {
			const name = getJsxName(node.openingElement.name);
			
			// Layout tags: Flatten and coalesce
			if (name === name.toLowerCase() && ['div', 'section', 'header', 'footer', 'main', 'article', 'aside'].includes(name)) {
				return coalesceChildren([...node.children]);
			}

			// Content tags: Treat as raw HTML
			if (/^[a-z]/.test(name)) {
				return {
					component: 'PageHTML',
					props: { html: getSource(node) }
				};
			}

			return {
				component: name,
				props: extractProps(node.openingElement.attributes),
				...(coalesceChildren(node.children).length > 0 ? { children: coalesceChildren(node.children) } : {}),
			};
		} else if (node.type === 'JSXSelfClosingElement') {
			const name = getJsxName(node.name);
			if (/^[a-z]/.test(name)) {
				return {
					component: 'PageHTML',
					props: { html: getSource(node) }
				};
			}
			return {
				component: name,
				props: extractProps(node.attributes)
			};
		} else if (node.type === 'JSXFragment') {
			return coalesceChildren(node.children);
		} else if (node.type === 'JSXText') {
			const text = node.value.replace(/\s+/g, ' ').trim();
			if (text) {
				return {
					component: 'PageHTML',
					props: { html: text }
				};
			}
		} else if (node.type === 'JSXExpressionContainer') {
			return {
				component: 'PageHTML',
				props: { html: `{{${node.expression ? getSource(node.expression) : 'unsupported'}}}` }
			};
		}
		return null;
	};

	const extractProps = (attributes: any): Record<string, any> => {
		const props: Record<string, any> = {};
		attributes.forEach((attr: any) => {
			if (attr.type === 'JSXAttribute') {
				const name = getJsxName(attr.name);
				let value: any = true;
				
				if (attr.value) {
					if (attr.value.type === 'StringLiteral') {
						value = attr.value.value;
					} else if (attr.value.type === 'JSXExpressionContainer') {
						const expr = attr.value.expression;
						if (expr) {
							if (expr.type === 'NumericLiteral') {
								value = Number(expr.value);
							} else if (expr.type === 'BooleanLiteral') {
								value = expr.value;
							} else {
								value = `{{${getSource(expr)}}}`;
							}
						}
					}
				}
				props[name] = value;
			}
		});
		return props;
	};

	const result = processNode(returnExpression);
	return {
		components: Array.isArray(result) ? result : (result ? [result] : [])
	};
}
