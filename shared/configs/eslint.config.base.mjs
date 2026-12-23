import globals from "globals";
import eslint from "@eslint/js";
import pluginNext from "@next/eslint-plugin-next";
import jsonPlugin from "@eslint/json";
import a11yPlugin from "eslint-plugin-jsx-a11y";
import pixelatedPlugin from "../eslint-plugin/pixelated-eslint-plugin.js";

/**
 * Base ESLint configuration shared by all apps in the monorepo
 * Each app passes its own __dirname for correct tsconfigRootDir resolution
 */
export function getBaseESLintConfig(__dirname) {
	return [
		{
			ignores: [
				".next/**",
				"**/.next/**",
				"**/package-lock.json",
				"build/**",
				"certificates/",
				"coverage/**",
				"dist/**",
				"node_modules/**",
				"next-env.d.ts",
				"**/eslint.config.*",
				"**/scripts/**",
				"**/*.{ts,tsx,mts,mtsx,cts,ctsx}",
			],
		},
		{
			files: ["**/*.{js,jsx,mjs,mjsx,cjs,cjsx}"],
			languageOptions: {
				globals: {
					...globals.browser,
					...globals.node,
				},
				parserOptions: {
					ecmaVersion: "latest",
					sourceType: "module",
					jsx: true,
				},
			},
			plugins: {
				"@next/next": pluginNext,
				"jsx-a11y": a11yPlugin,
				"pixelated": pixelatedPlugin,
			},
			rules: {
				...eslint.configs.recommended.rules,
				...pluginNext.configs.recommended.rules,
				"indent": ["error", "tab"],
				"no-tabs": "off",
				"semi": ["error", "always"],
				"no-unused-vars": "off",
				"@next/next/no-img-element": "off",
				"@next/next/no-html-link-for-pages": "off",
				...pixelatedPlugin.configs.recommended.rules,
				"pixelated/no-secret-literals": "error",
				"pixelated/prop-types-inferprops": "warn",
				"pixelated/required-faq": "off",
			},
		},
		{
			files: ["**/*.json"],
			language: "json/jsonc",
			plugins: {
				json: jsonPlugin,
				pixelated: pixelatedPlugin,
			},
			rules: {
				...jsonPlugin.configs.recommended.rules,
				'pixelated/strict-pronoun-resolution': 'warn',
			},
		},
		{
			files: ["scripts/**/*.js", "src/app/api/**/*.js"],
			rules: {
				"no-require-imports": "off",
			},
		},
	];
}
