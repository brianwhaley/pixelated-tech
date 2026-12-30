import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '../test/test-utils';
import { mockPageEngineData } from '../test/test-data';
import { screen, fireEvent } from '@testing-library/react';

const captured = vi.hoisted(() => ({ formEngineProps: null as Record<string, unknown> | null }));

vi.mock('../components/sitebuilder/page/lib/componentMap', () => ({
  componentMap: {
    TestComponent: ({ label }: any) => <div>{typeof label === 'string' ? label : JSON.stringify(label)}</div>,
    Callout: ({ title }: any) => <div>{title}</div>,
    LayoutWrapper: ({ label, children }: any) => <div>{label}{children}</div>,
    FormEngine: (props: Record<string, unknown>) => {
      captured.formEngineProps = props;
      return <div>Form engine</div>;
    },
    Table: (props: Record<string, unknown>) => <button onClick={(props.rowActions as Array<{ handler: () => void }>)[0]?.handler}>Run row action</button>,
    ActionButton: ({ text }: any) => <button>{text}</button>,
  },
  layoutComponents: ['LayoutWrapper'],
  isLayoutComponent: (name: string) => name === 'LayoutWrapper',
}));

import { PageEngine, PageDataProvider } from '../components/sitebuilder/page/components/PageEngine';

describe('PageEngine', () => {
  it('renders the shared page engine fixture', () => {
    render(<PageEngine pageData={{ components: mockPageEngineData.components.slice(0, 1) }} />);

    expect(screen.getByText('Test Callout')).toBeInTheDocument();
  });

  it('renders a known component from componentMap', () => {
    render(
      <PageEngine pageData={{ components: [{ component: 'TestComponent', props: { label: 'Hello World' } }] }} />
    );

    expect(screen.getByText('Hello World')).toBeInTheDocument();
  });

  it('resolves shared form components from the default registry', () => {
    render(
      <PageEngine
        pageData={{
          components: [
            { component: 'FormEngine', props: {} },
            { component: 'ActionButton', props: { text: 'Reset fixture data' } },
          ],
        }}
      />
    );

    expect(screen.getByText('Form engine')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset fixture data' })).toBeInTheDocument();
  });

  it('resolves named form handlers from the explicit handlers registry', () => {
    const submitHandler = vi.fn();

    render(<PageEngine
      handlers={{ saveForm: submitHandler }}
      pageData={{
        components: [{ component: 'FormEngine', props: { handler: 'saveForm' } }],
      }}
    />);

    expect(captured.formEngineProps?.handler).toBe(submitHandler);
    expect(captured.formEngineProps?.onClick).toBeUndefined();
  });

  it('resolves nested generic handlers without knowing the component contract', () => {
    const rowHandler = vi.fn();

    render(
      <PageEngine
        handlers={{ rowHandler }}
        pageData={{
          components: [{
            component: 'Table',
            props: { rowActions: [{ label: 'Run', handler: 'rowHandler' }] },
          }],
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run row action' }));
    expect(rowHandler).toHaveBeenCalled();
  });

  it('renders unknown component fallback when componentMap is missing', () => {
    render(
      <PageEngine pageData={{ components: [{ component: 'MissingComponent', props: { label: 'Nope' } }] }} />
    );

    expect(screen.getByText('Unknown component: MissingComponent')).toBeInTheDocument();
  });

  it('shows edit controls when editMode is enabled and invokes callbacks', () => {
    const onEditComponent = vi.fn();
    const onSelectComponent = vi.fn();
    const onDeleteComponent = vi.fn();
    const onMoveUp = vi.fn();
    const onMoveDown = vi.fn();

    render(
      <PageEngine
        pageData={{ components: [{ component: 'LayoutWrapper', props: { label: 'Container' } }] }}
        editMode={true}
        onEditComponent={onEditComponent}
        onSelectComponent={onSelectComponent}
        onDeleteComponent={onDeleteComponent}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
      />
    );

    expect(screen.getByText('Container')).toBeInTheDocument();
    expect(screen.getByTitle('Move up')).toBeInTheDocument();
    expect(screen.getByTitle('Move down')).toBeInTheDocument();
    expect(screen.getByTitle('Edit properties')).toBeInTheDocument();
    expect(screen.getByTitle('Add child component')).toBeInTheDocument();
    expect(screen.getByTitle('Delete component')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Move up'));
    fireEvent.click(screen.getByTitle('Move down'));
    fireEvent.click(screen.getByTitle('Edit properties'));
    fireEvent.click(screen.getByTitle('Add child component'));
    fireEvent.click(screen.getByTitle('Delete component'));

    expect(onMoveUp).toHaveBeenCalled();
    expect(onMoveDown).toHaveBeenCalled();
    expect(onEditComponent).toHaveBeenCalled();
    expect(onSelectComponent).toHaveBeenCalled();
    expect(onDeleteComponent).toHaveBeenCalled();
  });

  it('renders nested child components and marks selected component in edit mode', () => {
    const onSelectComponent = vi.fn();

    render(
      <PageEngine
        pageData={{
          components: [
            {
              component: 'LayoutWrapper',
              props: { label: 'Container' },
              children: [
                { component: 'TestComponent', props: { label: 'Nested' } }
              ]
            }
          ]
        }}
        editMode={true}
        selectedPath="root[0]"
        onSelectComponent={onSelectComponent}
      />
    );

    expect(screen.getByText('Nested')).toBeInTheDocument();
    const addChildButton = screen.getByTitle('Add child component');
    expect(addChildButton).toBeInTheDocument();

    fireEvent.click(addChildButton);
    expect(onSelectComponent).toHaveBeenCalledWith(expect.objectContaining({ component: 'LayoutWrapper' }), 'root[0]');

    const selectedWrapper = document.querySelector('.pagebuilder-component-wrapper.selected');
    expect(selectedWrapper).toBeInTheDocument();
  });

  it('resolves exact token paths from page data context', () => {
    render(
      <PageDataProvider siteConfig={{ siteInfo: { name: 'Pixelated Inc.' } }}>
        <PageEngine
          pageData={{
            components: [
              {
                component: 'TestComponent',
                props: { label: '{{siteInfo.name}}' },
              },
            ],
          }}
        />
      </PageDataProvider>
    );

    expect(screen.getByText('Pixelated Inc.')).toBeInTheDocument();
  });

  it('resolves exact token paths containing hyphens', () => {
    render(
      <PageDataProvider data={{ forms: { 'garment-update': { fields: [] } } }}>
        <PageEngine
          pageData={{
            components: [
              {
                component: 'TestComponent',
                props: { label: '{{forms.garment-update}}' },
              },
            ],
          }}
        />
      </PageDataProvider>
    );

    expect(screen.getByText('{"fields":[]}')).toBeInTheDocument();
  });

  it('replaces missing token values with undefined placeholder text', () => {
    render(
      <PageDataProvider siteConfig={{ siteInfo: { name: 'Pixelated Inc.' } }}>
        <PageEngine
          pageData={{
            components: [
              {
                component: 'TestComponent',
                props: { label: 'Value: {{siteInfo.missing}}' },
              },
            ],
          }}
        />
      </PageDataProvider>
    );

    expect(screen.getByText(/\[undefined: siteInfo\.missing\]/)).toBeInTheDocument();
  });
});
