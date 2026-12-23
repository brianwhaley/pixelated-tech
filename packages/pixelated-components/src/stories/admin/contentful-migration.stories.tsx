import React, { useState } from 'react';
import './contentful-migration.stories.css';

/**
 * INTEGRATION REFERENCE: URL Building with buildUrl
 * 
 * The Contentful Management API integrations use the buildUrl utility to construct
 * consistent, properly-formatted URLs with path segments and query parameters.
 * 
 * EXAMPLE: Building URLs for Contentful Management API
 * 
 * // List all entries in a space
 * const listUrl = buildUrl({
 *   baseUrl: 'https://api.contentful.com',
 *   pathSegments: ['spaces', spaceId, 'environments', environment, 'entries'],
 *   params: { access_token }
 * });
 * 
 * // Get specific entry by ID
 * const entryUrl = buildUrl({
 *   baseUrl: 'https://api.contentful.com',
 *   pathSegments: ['spaces', spaceId, 'environments', environment, 'entries', entryId],
 *   params: { access_token }
 * });
 * 
 * // Publish an entry
 * const publishUrl = buildUrl({
 *   baseUrl: 'https://api.contentful.com',
 *   pathSegments: ['spaces', spaceId, 'environments', environment, 'entries', entryId, 'published']
 * });
 * 
 * // Get content types
 * const ctUrl = buildUrl({
 *   baseUrl: 'https://api.contentful.com',
 *   pathSegments: ['spaces', spaceId, 'environments', env, 'content_types'],
 *   params: { access_token }
 * });
 * 
 * BENEFITS:
 * - Consistent URL construction across all Contentful integrations
 * - Automatic path segment joining with proper separators
 * - Automatic query parameter encoding
 * - Support for both direct API calls and proxy-routed requests
 * 
 * See contentful.management.ts for implementation details
 */

export default {
  title: 'Admin/Contentful Migration',
  component: ContentfulMigrationDemo,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'A demo of the Contentful content type migration interface with accordion-based 3-stage workflow.'
      }
    }
  },
  argTypes: {
    showSuccess: {
      control: 'boolean',
      description: 'Show success state',
      table: { defaultValue: { summary: 'false' } }
    },
    showError: {
      control: 'boolean',
      description: 'Show error state',
      table: { defaultValue: { summary: 'false' } }
    }
  }
};

// Mock data for demonstration
const mockContentTypes = [
  {
    sys: { id: 'blogPost', version: 1 },
    name: 'Blog Post',
    description: 'A blog post content type',
    fields: [
      { id: 'title', name: 'Title', type: 'Symbol' },
      { id: 'content', name: 'Content', type: 'RichText' },
      { id: 'author', name: 'Author', type: 'Link' }
    ]
  },
  {
    sys: { id: 'author', version: 1 },
    name: 'Author',
    description: 'Author information',
    fields: [
      { id: 'name', name: 'Name', type: 'Symbol' },
      { id: 'bio', name: 'Bio', type: 'Text' }
    ]
  },
  {
    sys: { id: 'category', version: 1 },
    name: 'Category',
    description: 'Content categories',
    fields: [
      { id: 'name', name: 'Name', type: 'Symbol' },
      { id: 'slug', name: 'Slug', type: 'Symbol' }
    ]
  }
];

interface SpaceCredentials {
  spaceId: string;
  accessToken: string;
}

function ContentfulMigrationDemo({ showSuccess = false, showError = false }) {
  const [activeAccordion, setActiveAccordion] = useState<string>('stage1');
  const [sourceCredentials, setSourceCredentials] = useState<SpaceCredentials>({ spaceId: '', accessToken: '' });
  const [destinationCredentials, setDestinationCredentials] = useState<SpaceCredentials>({ spaceId: '', accessToken: '' });
  const [contentTypes] = useState(mockContentTypes);
  const [selectedContentType, setSelectedContentType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Simulate API calls
  const validateCredentials = async (): Promise<boolean> => {
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay

    if (showError) {
      setError('Invalid credentials provided');
      setLoading(false);
      return false;
    }

    setLoading(false);
    return true;
  };

  const handleStage1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const isValid = await validateCredentials();
    if (isValid) {
      setSuccess('Credentials validated successfully!');
      setActiveAccordion('stage2');
    }
  };

  const handleStage2Submit = async () => {
    if (!selectedContentType) {
      setError('Please select a content type');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate migration delay

    if (showError) {
      setError('Migration failed: Network error');
      setLoading(false);
      return;
    }

    const selectedType = contentTypes.find(ct => ct.sys.id === selectedContentType);
    setSuccess(`Content type "${selectedType?.name}" migrated successfully!`);
    setActiveAccordion('stage3');
    setLoading(false);
  };

  const AccordionItem = ({ id, title, children, isOpen }: {
    id: string;
    title: string;
    children: React.ReactNode;
    isOpen: boolean;
  }) => (
    <div className="migration-accordion">
      <button
        onClick={() => setActiveAccordion(activeAccordion === id ? '' : id)}
        className="migration-accordion-toggle"
      >
        <div className="migration-accordion-heading">
          <h2 className="migration-heading">{title}</h2>
          <svg
            className={`migration-chevron ${isOpen ? 'migration-chevron-open' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
      {isOpen && (
        <div className="migration-accordion-content">
          {children}
        </div>
      )}
    </div>
  );

  return (
    <div className="migration-container">
      <div className="migration-header">
        <h1 className="migration-title">Contentful Content Type Migration</h1>
        <p className="migration-description">Copy content type structures from one Contentful space to another</p>
      </div>

      {(error || success) && (
        <div className={`migration-notice ${error ? 'migration-notice-error' : 'migration-notice-success'}`}>
          <div className="migration-notice-layout">
            <div className="migration-notice-icon">
              {error ? (
                <svg className="migration-icon migration-icon-error" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="migration-icon migration-icon-success" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <div className="migration-notice-message">
              <p className={`migration-notice-text ${error ? 'migration-text-error' : 'migration-text-success'}`}>
                {error || success}
              </p>
            </div>
          </div>
        </div>
      )}

      <AccordionItem
        id="stage1"
        title="Stage 1: Configure Spaces"
        isOpen={activeAccordion === 'stage1'}
      >
        <div className="migration-introduction">
          <h2 className="migration-subheading">Space Credentials</h2>
          <p className="migration-copy">Enter the Content Management API tokens and Space IDs for both source and destination spaces.</p>
        </div>
        <form onSubmit={handleStage1Submit} className="migration-form">
          <div className="migration-credentials-grid">
            <div className="migration-credentials-group">
              <h3 className="migration-group-heading">Source Space</h3>
              <div>
                <label htmlFor="source-space-id" className="migration-label">Space ID</label>
                <input
                  id="source-space-id"
                  type="text"
                  className="migration-input"
                  placeholder="Your source space ID"
                  value={sourceCredentials.spaceId}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSourceCredentials(prev => ({ ...prev, spaceId: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label htmlFor="source-access-token" className="migration-label">Access Token (CMA)</label>
                <input
                  id="source-access-token"
                  type="password"
                  className="migration-input"
                  placeholder="Your source CMA access token"
                  value={sourceCredentials.accessToken}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSourceCredentials(prev => ({ ...prev, accessToken: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="migration-credentials-group">
              <h3 className="migration-group-heading">Destination Space</h3>
              <div>
                <label htmlFor="dest-space-id" className="migration-label">Space ID</label>
                <input
                  id="dest-space-id"
                  type="text"
                  className="migration-input"
                  placeholder="Your destination space ID"
                  value={destinationCredentials.spaceId}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDestinationCredentials(prev => ({ ...prev, spaceId: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label htmlFor="dest-access-token" className="migration-label">Access Token (CMA)</label>
                <input
                  id="dest-access-token"
                  type="password"
                  className="migration-input"
                  placeholder="Your destination CMA access token"
                  value={destinationCredentials.accessToken}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDestinationCredentials(prev => ({ ...prev, accessToken: e.target.value }))}
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="migration-button migration-button-primary migration-button-wide"
          >
            {loading ? 'Validating Credentials...' : 'Validate & Continue'}
          </button>
        </form>
      </AccordionItem>

      <AccordionItem
        id="stage2"
        title="Stage 2: Select Content Type"
        isOpen={activeAccordion === 'stage2'}
      >
        <div className="migration-introduction">
          <h2 className="migration-subheading">Select Content Type to Migrate</h2>
          <p className="migration-copy">Choose a content type from the source space to copy to the destination space.</p>
        </div>
        <div className="migration-stage-content">
          <div className="migration-selection">
            <label className="migration-label">Select Content Type:</label>
            <div className="migration-content-type-list">
              {contentTypes.map((ct) => (
                <div key={ct.sys.id} className="migration-content-type">
                  <input
                    type="radio"
                    id={ct.sys.id}
                    name="contentType"
                    value={ct.sys.id}
                    checked={selectedContentType === ct.sys.id}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSelectedContentType(e.target.value)}
                    className="migration-radio"
                  />
                  <label htmlFor={ct.sys.id} className="migration-content-type-label">
                    <div className="migration-content-type-name">{ct.name}</div>
                    <div className="migration-content-type-details">
                      ID: {ct.sys.id} • {ct.fields?.length || 0} fields
                      {ct.description && ` • ${ct.description}`}
                    </div>
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="migration-actions">
            <button
              type="button"
              onClick={() => setActiveAccordion('stage1')}
              className="migration-button migration-button-secondary"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleStage2Submit}
              disabled={!selectedContentType || loading}
              className="migration-button migration-button-primary"
            >
              {loading ? 'Migrating...' : 'Migrate Content Type'}
            </button>
          </div>
        </div>
      </AccordionItem>

      <AccordionItem
        id="stage3"
        title="Stage 3: Migration Complete"
        isOpen={activeAccordion === 'stage3'}
      >
        <div className="migration-introduction">
          <h2 className="migration-subheading">Migration Results</h2>
          <p className="migration-copy">The content type has been successfully migrated to the destination space.</p>
        </div>
        <div className="migration-stage-content">
          <div className="migration-result">
            <div className="migration-notice-layout">
              <svg className="migration-icon migration-icon-success" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div className="migration-notice-message">
                <p className="migration-notice-text migration-text-success">
                  Migration completed successfully! You can now use this content type in your destination space.
                </p>
              </div>
            </div>
          </div>

          <div className="migration-actions">
            <button
              type="button"
              onClick={() => {
                setActiveAccordion('stage2');
                setSelectedContentType('');
              }}
              className="migration-button migration-button-primary"
            >
              Migrate Another Type
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveAccordion('stage1');
                setSourceCredentials({ spaceId: '', accessToken: '' });
                setDestinationCredentials({ spaceId: '', accessToken: '' });
                setSelectedContentType('');
                setError('');
                setSuccess('');
              }}
              className="migration-button migration-button-secondary"
            >
              Start Over
            </button>
          </div>
        </div>
      </AccordionItem>
    </div>
  );
}

export const Default = () => <ContentfulMigrationDemo />;

export const WithSuccess = () => (
  <ContentfulMigrationDemo showSuccess={true} />
);

export const WithError = () => (
  <ContentfulMigrationDemo showError={true} />
);

export const Stage2Active = () => {
  const [activeAccordion, setActiveAccordion] = useState('stage2');
  return <ContentfulMigrationDemo />;
};

export const Stage3Active = () => {
  const [activeAccordion, setActiveAccordion] = useState('stage3');
  return <ContentfulMigrationDemo />;
};