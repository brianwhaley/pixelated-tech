import globals from "globals";
import eslint from '@eslint/js';
import reactPlugin from 'eslint-plugin-react';
// import reactHooksPlugin from 'eslint-plugin-react-hooks';
import importPlugin from 'eslint-plugin-import';
import a11yPlugin from 'eslint-plugin-jsx-a11y';
import pixelatedPlugin from '../../shared/eslint-plugin/pixelated-eslint-plugin.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default [
	{
		ignores: [
			'src/scripts/**', 
			'dist/scripts/**',
			'**/*.{ts,tsx,mts,mtsx,cts,ctsx}',
		],
	},
	{
		files: ['**/*.{js,jsx,mjs,mjsx,cjs,cjsx}'],
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node,
			},
		},
		plugins: {
			react: reactPlugin,
			import: importPlugin,
			'jsx-a11y': a11yPlugin,
			'pixelated': pixelatedPlugin,
		},
		rules: {
			...eslint.configs.recommended.rules,
			...reactPlugin.configs.recommended.rules,
			...a11yPlugin.configs.recommended.rules,
			"indent": ["error", "tab"],
				"no-tabs": "off",
				"semi": ["error", "always"],
				'no-unused-vars': 'off',
				"@next/next/no-img-element": "off",
				"@next/next/no-html-link-for-pages": "off",
				// '@typescript-eslint/explicit-function-return-type': 'off',
				// Disable rules that conflict with propTypes + InferProps pattern
				'react/prop-types': 'off', // We use our own propTypes system
				'react/display-name': 'off',
				...pixelatedPlugin.configs.recommended.rules,
				'pixelated/enforce-single-h1': 'off',
			},
		settings: {
			react: {
				version: 'detect',
			},
		},
	},
	{ 
		ignores: [
			".storybook/",
			"dist/", 
			"node_modules/", 
			"scripts/",
			"coverage/",
			"storybook-static/",
			"/*", 
			"!/src",
			"src/stories/",
			"src/tests/",
			"*.config.*",
			"**/*example*",
			"**/*Example*",
		],
	}
];
