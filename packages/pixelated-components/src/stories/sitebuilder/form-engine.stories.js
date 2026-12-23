import React from 'react';
import { FormEngine } from '../../components/sitebuilder/form/formengine';
import data from '@/data/form.json';
import '@/css/pixelated.global.css';

/**
 * FormEngine with JSON-driven submission behavior
 * 
 * The form data includes a `properties` section that defines:
 * - name, id: Form identity
 * - toggleLoading, openModal, resetForm: Behavior flags
 * 
 * FormEngine handles the default submission lifecycle internally.
 */
export const FormEngineWithJSONProperties = {
	render: () => (
		<FormEngine 
			formData={data}
		/>
	),
};

export default {
	title: 'SiteBuilder/Form',
	component: FormEngine,
};


