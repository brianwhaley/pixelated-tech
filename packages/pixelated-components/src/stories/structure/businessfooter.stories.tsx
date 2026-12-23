import React from 'react';
import { BusinessFooter } from '@/components/structure/businessfooter';

export default {
  title: 'General/BusinessFooter',
  component: BusinessFooter,
};

export const Default = {
  render: () => (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <BusinessFooter />
    </div>
  ),
};
