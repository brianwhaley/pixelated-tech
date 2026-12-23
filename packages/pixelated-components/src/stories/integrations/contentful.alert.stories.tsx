import React from 'react';
import { ContentfulAlerts } from '../../components/integrations/contentful.alert.components';

export default {
	title: 'Integrations/Contentful',
	component: ContentfulAlerts,
};

export const ContentfulAlertsStory: any = {
	render: (args: any) => <ContentfulAlerts {...args} />,
};
ContentfulAlertsStory.args = {
	alertContentType: 'alert',
};
