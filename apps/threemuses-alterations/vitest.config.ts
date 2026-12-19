import { createAppVitestConfig } from '../../shared/configs/vitest.config.base.ts';

const baseConfig = createAppVitestConfig(__dirname);

export default {
	...baseConfig,
	test: {
		...baseConfig.test,
		coverage: {
			...baseConfig.test?.coverage,
			include: ['src/app/alterations/prototype-state.ts'],
		},
	},
};
