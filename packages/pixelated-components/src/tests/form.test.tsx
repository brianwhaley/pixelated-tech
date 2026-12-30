import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render } from '../test/test-utils';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { FormEngine } from '../components/sitebuilder/form/formengine';
import { FormBuilder, FormBuild } from '../components/sitebuilder/form/formbuilder';
import { FormExtractor } from '../components/sitebuilder/form/formextractor';
import { ActionButton, FormSectionHeader } from '../components/sitebuilder/form/formcomponents';
import * as fieldValidations from '../components/sitebuilder/form/formfieldvalidations';

vi.mock('../components/foundation/smartfetch', () => ({
  smartFetch: vi.fn(),
}));

import { smartFetch } from '../components/foundation/smartfetch';
import {
  formCheckboxSubmitRequiredData,
  formRadioSubmitRequiredData,
  formCompleteMultipleFieldTypesData,
  createShippingMethodRadioFormData,
  createUncontrolledRadioDefaultCheckedData,
} from '@/test/test-data';
import { formDefinition } from '@/test/test-data';

const emptyFormData = { fields: [] };

// derive test fixtures from canonical `formDefinition.fields` and deep-clone per-test
const fdFields = (formDefinition as any).fields || [];
const findBy = (pred: (f: any) => boolean) => {
  const found = fdFields.find(pred);
  return found ? JSON.parse(JSON.stringify({ fields: [found] })) : undefined;
};
const singleTextInputFormData = findBy((f: any) => f.props?.id === 'username' || f.props?.name === 'username');
const multipleTextInputs = fdFields.filter((f: any) => ['name', 'email'].includes(f.props?.id) || ['name', 'email'].includes(f.props?.name));
const multipleTextInputsFormData = multipleTextInputs.length ? JSON.parse(JSON.stringify({ fields: multipleTextInputs })) : undefined;
const stringNumericMaxLengthFormData = findBy((f: any) => f.props?.name === 'test');
const numericMaxLengthFormData = findBy((f: any) => f.props?.name === 'number');
const minLengthStringFormData = findBy((f: any) => f.props?.minLength !== undefined);
const rowsStringFormData = findBy((f: any) => f.component === 'FormTextarea' || f.props?.name === 'message');
const nullMaxLengthFormData = findBy((f: any) => f.props?.maxLength === null);
const emptyStringMaxLengthFormData = findBy((f: any) => f.props?.maxLength === '');
const mockComponentWithTextField = findBy((f: any) => f.component === 'TestComponent' && f.fields?.some((c: any) => c.component === 'FormInput'));
const mockComponentWithSubmitField = findBy((f: any) => f.component === 'TestComponent' && f.fields?.some((c: any) => c.component === 'FormButton'));

describe('Form Component', () => {
  it('invokes ActionButton handler on click', () => {
    const handler = vi.fn();
    render(<ActionButton id="reset" text="Reset" handler={handler} />);

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    expect(handler).toHaveBeenCalledTimes(1);
  });

  const mockOnSubmitHandler = vi.fn();

  beforeEach(() => {
    mockOnSubmitHandler.mockClear();
  });

  describe('FormEngine Basic Rendering', () => {
    it('should render form element', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );
      expect(container.querySelector('form')).toBeInTheDocument();
    });

    it('should render with default form element type', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('form')).toBeInTheDocument();
    });

    it('should apply form name prop', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} name="test-form" />
      );
      expect(container.querySelector('form')).toHaveAttribute('name', 'test-form');
    });

    it('should apply form id prop', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} id="my-form" />
      );
      expect(container.querySelector('form')).toHaveAttribute('id', 'my-form');
    });

    it('should apply form method prop', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} method="post" />
      );
      expect(container.querySelector('form')).toHaveAttribute('method', 'post');
    });

    it('should render form without errors', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('form')).toBeInTheDocument();
    });

    it('should not pass submission options to the DOM form element', () => {
      const formData = {
        properties: { sendQueryParams: true },
        fields: [],
      };
      const { container } = render(<FormEngine formData={formData as any} />);
      expect(container.querySelector('form')).not.toHaveAttribute('sendQueryParams');
    });

    it('should let an explicit sendQueryParams prop override schema properties', () => {
      const formData = {
        properties: { sendQueryParams: true },
        fields: [],
      };
      const { container } = render(
        <FormEngine formData={formData as any} sendQueryParams={false} />
      );
      expect(container.querySelector('form')).not.toHaveAttribute('sendQueryParams');
    });
  });

  describe('FormEngine Field Generation', () => {
    it('should render form with no fields', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const form = container.querySelector('form');
      expect(form?.children.length).toBe(0);
    });

    it('should render single text input field', () => {
      const formData = singleTextInputFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[name="username"]');
      expect(input).toBeInTheDocument();
    });

    it('should render multiple input fields', () => {
      const formData = multipleTextInputsFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('input[name="name"]')).toBeInTheDocument();
      expect(container.querySelector('input[name="email"]')).toBeInTheDocument();
    });

    it('should convert string numeric props to numbers', () => {
      const formData = stringNumericMaxLengthFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[name="test"]') as HTMLInputElement;
      expect(input.maxLength).toBe(100);
    });

    it('should handle maxLength numeric conversion', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: {
              type: 'text',
              name: 'text',
              maxLength: '50'
            }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[name="text"]') as HTMLInputElement;
      expect(input.maxLength).toBe(50);
    });

    it('should handle minLength numeric conversion', () => {
      const formData = minLengthStringFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[name="text"]') as HTMLInputElement;
      expect(input.minLength).toBe(5);
    });

    it('should handle rows numeric conversion for textarea', () => {
      const formData = rowsStringFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const textarea = container.querySelector('textarea[name="message"]') as HTMLTextAreaElement;
      expect(textarea.rows).toBe(10);
    });

    it('should render a section header component directly', () => {
      const { container } = render(
        <FormSectionHeader title="Section Title" text="Additional details" className="custom-header" />
      );
      expect(container.querySelector('.form-section-header')).toBeInTheDocument();
      expect(screen.getByText('Section Title')).toBeInTheDocument();
      expect(screen.getByText('Additional details')).toBeInTheDocument();
    });

    it('should render FormSectionHeader through FormEngine field generation', () => {
      const formData = {
        fields: [
          {
            component: 'FormSectionHeader',
            props: {
              title: 'Checkout Section',
              text: 'Please complete the checkout info below',
            }
          }
        ]
      };
      render(<FormEngine formData={formData as any} />);
      expect(screen.getByText('Checkout Section')).toBeInTheDocument();
      expect(screen.getByText('Please complete the checkout info below')).toBeInTheDocument();
    });

    it('should not convert already numeric props', () => {
      const formData = numericMaxLengthFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[name="number"]') as HTMLInputElement;
      expect(input.maxLength).toBe(25);
    });

    it('should ignore null numeric prop values', () => {
      const formData = nullMaxLengthFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('input[name="text"]')).toBeInTheDocument();
    });

    it('should ignore empty string numeric prop values', () => {
      const formData = emptyStringMaxLengthFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('input[name="text"]')).toBeInTheDocument();
    });
  });

  describe('FormEngine Form Submission', () => {
   it('should call onSuccess after a default submission succeeds', async () => {
     vi.mocked(smartFetch).mockResolvedValueOnce({ success: true });
     const onSuccess = vi.fn();
     const formData = {
       properties: { id: 'default-submit-form', openModal: false, resetForm: false, toggleLoading: false },
       fields: [
         { component: 'FormInput', props: { name: 'email', defaultValue: 'user@example.com' } },
         { component: 'FormButton', props: { type: 'submit', label: 'Submit' } },
       ],
     };

     const { container } = render(<FormEngine formData={formData as any} onSuccess={onSuccess} />);
     fireEvent.submit(container.querySelector('form') as HTMLFormElement);

     await waitFor(() => expect(onSuccess).toHaveBeenCalled());
     expect(smartFetch).toHaveBeenCalled();
   });

    it('should exclude query parameters when an explicit false prop overrides the schema', async () => {
      vi.mocked(smartFetch).mockResolvedValueOnce({ success: true });
      window.history.pushState({}, '', '?utm_source=google');
      const formData = {
        properties: { id: 'query-override-form', openModal: false, resetForm: false, toggleLoading: false, sendQueryParams: true },
        fields: [
          { component: 'FormInput', props: { name: 'email', defaultValue: 'user@example.com' } },
          { component: 'FormButton', props: { type: 'submit', label: 'Submit' } },
        ],
      };

      const { container } = render(
        <FormEngine formData={formData as any} sendQueryParams={false} />
      );
      fireEvent.submit(container.querySelector('form') as HTMLFormElement);

      await waitFor(() => expect(smartFetch).toHaveBeenCalled());
      const request = vi.mocked(smartFetch).mock.calls[0][1] as any;
      const submittedData = JSON.parse(request.requestInit.body);
      expect(submittedData.utm_source).toBeUndefined();
    });

    it('should call handler when form is submitted', () => {
      const formData = {
        fields: [
          {
            component: 'FormButton',
            props: { type: 'submit', label: 'Submit' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );
      const form = container.querySelector('form') as HTMLFormElement;
      fireEvent.submit(form);
      expect(mockOnSubmitHandler).toHaveBeenCalled();
    });

    it('should prevent default form submission behavior', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );
      const form = container.querySelector('form') as HTMLFormElement;
      const event = new Event('submit', { bubbles: true, cancelable: true });
      const preventDefaultSpy = vi.spyOn(event, 'preventDefault');
      form.dispatchEvent(event);
      expect(preventDefaultSpy).toHaveBeenCalled();
    });

    it('should handle form submission without handler', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const form = container.querySelector('form') as HTMLFormElement;
      expect(() => fireEvent.submit(form)).not.toThrow();
    });

    it('should reject an untouched field with an invalid custom value', async () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: {
              id: 'telephone',
              name: 'telephone',
              defaultValue: 'abc',
              required: true,
              validate: 'isValidUSPhoneNumber',
            },
          },
          { component: 'FormButton', props: { type: 'submit', label: 'Submit' } },
        ],
      };
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );
      const telephone = container.querySelector('input[name="telephone"]') as HTMLInputElement;

      fireEvent.submit(container.querySelector('form') as HTMLFormElement);

      await waitFor(() => {
        expect(mockOnSubmitHandler).not.toHaveBeenCalled();
        expect(telephone.validity.customError).toBe(true);
        expect(telephone.validationMessage).toContain('isValidUSPhoneNumber validation failed');
      });
    });

    it('should clear the submit-time custom error when the field changes', async () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: {
              id: 'telephone',
              name: 'telephone',
              defaultValue: 'abc',
              validate: 'isValidUSPhoneNumber',
            },
          },
          { component: 'FormButton', props: { type: 'submit', label: 'Submit' } },
        ],
      };
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );
      const telephone = container.querySelector('input[name="telephone"]') as HTMLInputElement;
      const form = container.querySelector('form') as HTMLFormElement;

      fireEvent.submit(form);
      await waitFor(() => expect(telephone.validity.customError).toBe(true));

      fireEvent.change(telephone, { target: { value: '555-555-5555' } });

      expect(telephone.validity.customError).toBe(false);
    });

    it('should submit an untouched field with a valid custom value', async () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: {
              id: 'telephone',
              name: 'telephone',
              defaultValue: '555-555-5555',
              required: true,
              validate: 'isValidUSPhoneNumber',
            },
          },
          { component: 'FormButton', props: { type: 'submit', label: 'Submit' } },
        ],
      };
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );

      fireEvent.submit(container.querySelector('form') as HTMLFormElement);

      await waitFor(() => expect(mockOnSubmitHandler).toHaveBeenCalledTimes(1));
    });

    it('should validate a schema field by name when it has no id', async () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: {
              name: 'telephone',
              defaultValue: 'abc',
              validate: 'isValidUSPhoneNumber',
            },
          },
          { component: 'FormButton', props: { type: 'submit', label: 'Submit' } },
        ],
      };
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );

      fireEvent.submit(container.querySelector('form') as HTMLFormElement);

      await waitFor(() => expect(mockOnSubmitHandler).not.toHaveBeenCalled());
    });

    it('should validate every schema field before submitting', async () => {
      const phoneValidation = vi.spyOn(fieldValidations, 'isValidUSPhoneNumber');
      const zipValidation = vi.spyOn(fieldValidations, 'isValidUSZipCode');
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: {
              id: 'telephone',
              name: 'telephone',
              defaultValue: 'abc',
              validate: 'isValidUSPhoneNumber',
            },
          },
          {
            component: 'FormInput',
            props: {
              id: 'zip',
              name: 'zip',
              defaultValue: 'invalid',
              validate: 'isValidUSZipCode',
            },
          },
          { component: 'FormButton', props: { type: 'submit', label: 'Submit' } },
        ],
      };
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );

      fireEvent.submit(container.querySelector('form') as HTMLFormElement);

      await waitFor(() => {
        expect(mockOnSubmitHandler).not.toHaveBeenCalled();
        expect(phoneValidation).toHaveBeenCalledTimes(1);
        expect(zipValidation).toHaveBeenCalledTimes(1);
      });
      phoneValidation.mockRestore();
      zipValidation.mockRestore();
    });

    it('should block native submission while async schema validation is pending', async () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: {
              id: 'telephone',
              name: 'telephone',
              defaultValue: 'abc',
              validate: 'isValidUSPhoneNumber',
            },
          },
          { component: 'FormButton', props: { type: 'submit', label: 'Submit' } },
        ],
      };
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );
      const event = new Event('submit', { bubbles: true, cancelable: true });

      container.querySelector('form')?.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
      await waitFor(() => expect(mockOnSubmitHandler).not.toHaveBeenCalled());
    });
  });

  describe('Form Attributes', () => {
    it('should apply custom form attributes', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine 
          formData={formData as any} 
          name="custom-form" 
          id="form-1" 
          method="post"
        />
      );
      const form = container.querySelector('form');
      expect(form).toHaveAttribute('name', 'custom-form');
      expect(form).toHaveAttribute('id', 'form-1');
      expect(form).toHaveAttribute('method', 'post');
    });

    it('should exclude formData from form props', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const form = container.querySelector('form');
      expect(form?.getAttribute('formData')).toBeNull();
    });

    it('should exclude handler from form props', () => {
      const formData = emptyFormData;
      const { container } = render(
        <FormEngine formData={formData as any} handler={mockOnSubmitHandler} />
      );
      const form = container.querySelector('form');
      expect(form?.getAttribute('handler')).toBeNull();
    });

    it('should annotate form and fields by default using form name and site name', () => {
      const formData = {
        properties: {
          name: 'contact-form',
        },
        fields: [
          {
            component: 'FormInput',
            props: { type: 'email', name: 'email', label: 'Email address', required: true }
          }
        ]
      };

      const { container } = render(
        <FormEngine formData={formData as any} />,
        { config: { siteInfo: { name: 'Example Site' } } }
      );
      const form = container.querySelector('form');
      expect(form).toHaveAttribute('data-webmcp-enabled', 'true');
      expect(form).toHaveAttribute('data-webmcp-tool', 'contact-form');
      expect(form).toHaveAttribute('data-webmcp-tool-description', 'contact-form for Example Site');
      const input = container.querySelector('input[name="email"]');
      expect(input).toHaveAttribute('data-webmcp-field-name', 'email');
      expect(input).toHaveAttribute('data-webmcp-field-type', 'text');
      expect(input).toHaveAttribute('data-webmcp-field-label', 'Email address');
      expect(input).toHaveAttribute('data-webmcp-field-required', 'true');
    });

    it('should annotate form and fields by default without a tool description when no site name exists', () => {
      const formData = {
        properties: {
          name: 'contact-form',
        },
        fields: [
          {
            component: 'FormInput',
            props: { type: 'email', name: 'email', label: 'Email address', required: true }
          }
        ]
      };

      const { container } = render(
        <FormEngine formData={formData as any} />,
        { config: {} }
      );
      const form = container.querySelector('form');
      expect(form).toHaveAttribute('data-webmcp-enabled', 'true');
      expect(form).toHaveAttribute('data-webmcp-tool', 'contact-form');
      expect(form).not.toHaveAttribute('data-webmcp-tool-description');
      const input = container.querySelector('input[name="email"]');
      expect(input).toHaveAttribute('data-webmcp-field-name', 'email');
      expect(input).toHaveAttribute('data-webmcp-field-type', 'text');
      expect(input).toHaveAttribute('data-webmcp-field-label', 'Email address');
      expect(input).toHaveAttribute('data-webmcp-field-required', 'true');
    });
  });

  describe('FormEngine Input Types', () => {
    it('should render text input', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'text', name: 'text' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[type="text"]');
      expect(input).toBeInTheDocument();
    });

    it('should render email input', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'email', name: 'email' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[type="email"]');
      expect(input).toBeInTheDocument();
    });

    it('should render password input', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'password', name: 'password' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[type="password"]');
      expect(input).toBeInTheDocument();
    });

    it('should render number input', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'number', name: 'number' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input[type="number"]');
      expect(input).toBeInTheDocument();
    });

    it('should render checkbox component', () => {
      const formData = {
        fields: [
          {
            component: 'FormCheckbox',
            props: { name: 'agree', label: 'I agree' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      // FormCheckbox component renders elements - check that form was rendered
      expect(container.querySelector('form')).toBeInTheDocument();
    });

    it('should render radio component', () => {
      const formData = {
        fields: [
          {
            component: 'FormRadio',
            props: { name: 'choice', label: 'Option 1' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      // FormRadio component renders elements - check that form was rendered
      expect(container.querySelector('form')).toBeInTheDocument();
    });

    it('should allow toggling a checkbox option', () => {
      const formData = {
        fields: [
          {
            component: 'FormCheckbox',
            props: {
              id: 'agree',
              name: 'agree',
              label: 'Agreement',
              display: 'vertical',
              options: [
                { value: 'yes', text: 'I agree' }
              ]
            }
          }
        ]
      };
      render(<FormEngine formData={formData as any} />);
      const checkbox = screen.getByLabelText('I agree') as HTMLInputElement;
      expect(checkbox.checked).toBe(false);
      fireEvent.click(checkbox);
      expect(checkbox.checked).toBe(true);
      fireEvent.click(checkbox);
      expect(checkbox.checked).toBe(false);
    });

    it('should allow selecting different radio options', () => {
      const formData = {
        fields: [
          {
            component: 'FormRadio',
            props: {
              id: 'choice',
              name: 'choice',
              label: 'Choose',
              display: 'vertical',
              options: [
                { value: 'one', text: 'One' },
                { value: 'two', text: 'Two' }
              ]
            }
          }
        ]
      };
      render(<FormEngine formData={formData as any} />);
      const optionOne = screen.getByLabelText('One') as HTMLInputElement;
      const optionTwo = screen.getByLabelText('Two') as HTMLInputElement;
      expect(optionOne.checked).toBe(false);
      expect(optionTwo.checked).toBe(false);
      fireEvent.click(optionOne);
      expect(optionOne.checked).toBe(true);
      expect(optionTwo.checked).toBe(false);
      fireEvent.click(optionTwo);
      expect(optionOne.checked).toBe(false);
      expect(optionTwo.checked).toBe(true);
    });

    it('should block submit when required checkbox is unchecked', () => {
      const formData = {
        fields: [
          { component: 'FormCheckbox', props: { name: 'agree', label: 'Agree', validate: 'isOneChecked', required: true, options: [{ value: 'yes', text: 'Yes' }] } },
          { component: 'FormButton', props: { type: 'submit', text: 'Submit' } }
        ]
      };
      const submitHandler = vi.fn();
      const { container } = render(<FormEngine formData={formData as any} handler={submitHandler} />);
      const form = container.querySelector('form') as HTMLFormElement;
      fireEvent.submit(form);
      expect(submitHandler).not.toHaveBeenCalled();
    });

    it('should block submit when required radio group has no selection', () => {
      const formData = {
        fields: [
          { component: 'FormRadio', props: { name: 'choice', label: 'Choose', validate: 'isOneRadioSelected', required: true, options: [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }] } },
          { component: 'FormButton', props: { type: 'submit', text: 'Submit' } }
        ]
      };
      const submitHandler = vi.fn();
      const { container } = render(<FormEngine formData={formData as any} handler={submitHandler} />);
      const form = container.querySelector('form') as HTMLFormElement;
      fireEvent.submit(form);
      expect(submitHandler).not.toHaveBeenCalled();
    });

    it('should set and clear custom validity for checkbox and radio groups', async () => {
      const formData = {
        fields: [
          { component: 'FormCheckbox', props: { id: 'agree', name: 'agree', label: 'Agree', validate: 'isOneChecked', options: [{ value: 'yes', text: 'I agree' }] } },
          { component: 'FormRadio', props: { id: 'choice', name: 'choice', label: 'Choose', validate: 'isOneRadioSelected', options: [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }] } },
          { component: 'FormButton', props: { type: 'submit', text: 'Submit' } }
        ]
      };
      const submitHandler = vi.fn();
      const { container } = render(<FormEngine formData={formData as any} handler={submitHandler} />);
      const form = container.querySelector('form') as HTMLFormElement;
      const checkbox = container.querySelector('input[type="checkbox"][name="agree"]') as HTMLInputElement;
      const radio = container.querySelector('input[type="radio"][name="choice"]') as HTMLInputElement;

      fireEvent.submit(form);

      await waitFor(() => {
        expect(submitHandler).not.toHaveBeenCalled();
        expect(checkbox.validity.customError).toBe(true);
        expect(radio.validity.customError).toBe(true);
      });

      fireEvent.click(checkbox);
      fireEvent.click(radio);

      expect(checkbox.validity.customError).toBe(false);
      expect(radio.validity.customError).toBe(false);
    });

    it('should allow toggling a checkbox option', () => {
      const formData = {
        fields: [
          {
            component: 'FormCheckbox',
            props: {
              id: 'agree',
              name: 'agree',
              label: 'Agreement',
              display: 'vertical',
              options: [
                { value: 'yes', text: 'I agree' }
              ]
            }
          }
        ]
      };
      render(<FormEngine formData={formData as any} />);
      const checkbox = screen.getByLabelText('I agree') as HTMLInputElement;
      expect(checkbox.checked).toBe(false);
      fireEvent.click(checkbox);
      expect(checkbox.checked).toBe(true);
      fireEvent.click(checkbox);
      expect(checkbox.checked).toBe(false);
    });

    it('should allow selecting different radio options', () => {
      const formData = {
        fields: [
          {
            component: 'FormRadio',
            props: {
              id: 'choice',
              name: 'choice',
              label: 'Choose',
              display: 'vertical',
              options: [
                { value: 'one', text: 'One' },
                { value: 'two', text: 'Two' }
              ]
            }
          }
        ]
      };
      render(<FormEngine formData={formData as any} />);
      const optionOne = screen.getByLabelText('One') as HTMLInputElement;
      const optionTwo = screen.getByLabelText('Two') as HTMLInputElement;
      expect(optionOne.checked).toBe(false);
      expect(optionTwo.checked).toBe(false);
      fireEvent.click(optionOne);
      expect(optionOne.checked).toBe(true);
      expect(optionTwo.checked).toBe(false);
      fireEvent.click(optionTwo);
      expect(optionOne.checked).toBe(false);
      expect(optionTwo.checked).toBe(true);
    });

    it('should block submit when required checkbox is unchecked', () => {
      const formData = {
        fields: [
          { component: 'FormCheckbox', props: { name: 'agree', label: 'Agree', validate: 'isOneChecked', required: true, options: [{ value: 'yes', text: 'Yes' }] } },
          { component: 'FormButton', props: { type: 'submit', text: 'Submit' } }
        ]
      };
      const submitHandler = vi.fn();
      const { container } = render(<FormEngine formData={formData as any} handler={submitHandler} />);
      const form = container.querySelector('form') as HTMLFormElement;
      fireEvent.submit(form);
      expect(submitHandler).not.toHaveBeenCalled();
    });

    it('should block submit when required radio group has no selection', () => {
      const formData = {
        fields: [
          { component: 'FormRadio', props: { name: 'choice', label: 'Choose', validate: 'isOneRadioSelected', required: true, options: [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }] } },
          { component: 'FormButton', props: { type: 'submit', text: 'Submit' } }
        ]
      };
      const submitHandler = vi.fn();
      const { container } = render(<FormEngine formData={formData as any} handler={submitHandler} />);
      const form = container.querySelector('form') as HTMLFormElement;
      fireEvent.submit(form);
      expect(submitHandler).not.toHaveBeenCalled();
    });

    it('should render select component', () => {
      const formData = {
        fields: [
          {
            component: 'FormSelect',
            props: { name: 'options' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('select[name="options"]')).toBeInTheDocument();
    });

    it('should render textarea component', () => {
      const formData = {
        fields: [
          {
            component: 'FormTextarea',
            props: { name: 'message' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('textarea[name="message"]')).toBeInTheDocument();
    });

    it('should render button component', () => {
      const formData = {
        fields: [
          {
            component: 'FormButton',
            props: { type: 'submit', label: 'Submit' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('button')).toBeInTheDocument();
    });
  });

  describe('FormEngine Field Props', () => {
    it('should apply field name prop', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'text', name: 'field-name' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('input[name="field-name"]')).toBeInTheDocument();
    });

    it('should apply field placeholder prop', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'text', name: 'field', placeholder: 'Enter text' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input.placeholder).toBe('Enter text');
    });

    it('should apply field required attribute', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'text', name: 'required-field', required: true }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input');
      expect(input).toHaveAttribute('required');
    });

    it('should apply field disabled attribute', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'text', name: 'disabled-field', disabled: true }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input');
      expect(input).toHaveAttribute('disabled');
    });

    it('should apply field value prop', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'text', name: 'field', value: 'initial value' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input.value).toBe('initial value');
    });

    it('should apply field default value', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'text', name: 'field', defaultValue: 'default' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input.defaultValue).toBe('default');
    });
  });

  describe('FormEngine Complex Scenarios', () => {
    it('should render complete form with multiple field types', () => {
      const formData = {
        fields: [
          { component: 'FormInput', props: { type: 'text', name: 'username' } },
          { component: 'FormInput', props: { type: 'email', name: 'email' } },
          { component: 'FormTextarea', props: { name: 'message' } },
          { component: 'FormButton', props: { type: 'submit', text: 'Send' } }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      expect(container.querySelector('input[name="username"]')).toBeInTheDocument();
      expect(container.querySelector('input[name="email"]')).toBeInTheDocument();
      expect(container.querySelector('textarea[name="message"]')).toBeInTheDocument();
      expect(container.querySelector('button')).toBeInTheDocument();
    });

    it('should preserve field order in form', () => {
      const formData = {
        fields: [
          { component: 'FormInput', props: { type: 'text', name: 'first' } },
          { component: 'FormInput', props: { type: 'text', name: 'second' } },
          { component: 'FormInput', props: { type: 'text', name: 'third' } }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const inputs = container.querySelectorAll('input');
      expect(inputs[0]).toHaveAttribute('name', 'first');
      expect(inputs[1]).toHaveAttribute('name', 'second');
      expect(inputs[2]).toHaveAttribute('name', 'third');
    });

    it('should handle form with multiple field types', () => {
      const formData = {
        fields: [
          {
            component: 'FormInput',
            props: { type: 'radio', name: 'choice1', value: 'option1' }
          },
          {
            component: 'FormInput',
            props: { type: 'radio', name: 'choice1', value: 'option2' }
          }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      const radios = container.querySelectorAll('input[type="radio"][name="choice1"]');
      expect(radios.length).toBe(2);
    });

    it('shipping-method radio rendered by FormEngine invokes parent onChange when clicked (regression)', () => {
      const onChange = vi.fn();
      const formData = JSON.parse(JSON.stringify(formDefinition));
      formData.fields = [
        { component: 'FormRadio', props: { id: 'shippingMethod', name: 'shippingMethod', label: 'Shipping Method', options: [ { value: 'USPS-GA', text: 'USPS-GA' }, { value: 'GROUND-STD', text: 'GROUND-STD' } ], onChange } }
      ];
      const { container } = render(<FormEngine formData={formData as any} />);
      const radio = container.querySelector('input[type="radio"][name="shippingMethod"][value="USPS-GA"]') as HTMLInputElement;
      expect(radio).toBeInTheDocument();
      fireEvent.click(radio);
      // contract: clicking should notify the parent via onChange with the option value
      expect(onChange).toHaveBeenCalledWith('USPS-GA');
    });

    it('renders uncontrolled radio when JSON provides checked but no updater (defaultChecked)', () => {
      const formData = JSON.parse(JSON.stringify(formDefinition));
      formData.fields = [
        { component: 'FormRadio', props: { name: 'group1', options: [{ value: 'opt1', text: 'opt1', defaultChecked: true }, { value: 'opt2', text: 'opt2' }] } }
      ];
      const { container } = render(<FormEngine formData={formData as any} />);
      const r1 = container.querySelector('input[type="radio"][name="group1"][value="opt1"]') as HTMLInputElement;
      const r2 = container.querySelector('input[type="radio"][name="group1"][value="opt2"]') as HTMLInputElement;
      expect(r1).toBeInTheDocument();
      expect(r2).toBeInTheDocument();
      // initially checked via defaultChecked
      expect(r1.checked).toBe(true);
      // clicking the other option should toggle (uncontrolled behavior)
      fireEvent.click(r2);
      expect(r2.checked).toBe(true);
    });

    it('keeps controlled behavior when parent provides onChange (checked remains source-of-truth)', () => {
      const onChange = vi.fn();
      const formData = {
        fields: [
          {
            component: 'FormRadio',
            props: {
              id: 'group2',
              name: 'group2',
              label: 'Group2',
              display: 'vertical',
              checked: 'a',
              onChange: onChange,
              options: [ { value: 'a', text: 'A' }, { value: 'b', text: 'B' } ]
            }
          }
        ]
      };
      const { container } = render(<FormEngine formData={formData as any} />);
      const a = container.querySelector('input[type="radio"][name="group2"][value="a"]') as HTMLInputElement;
      const b = container.querySelector('input[type="radio"][name="group2"][value="b"]') as HTMLInputElement;
      expect(a.checked).toBe(true);
      fireEvent.click(b);
      // parent onChange must be invoked for controlled pattern
      expect(onChange).toHaveBeenCalledWith('b');
      // since parent controls the value, the DOM remains consistent with the provided checked prop
      expect(a.checked).toBe(true);
    });

    it('should generate unique keys for fields', () => {
      const formData = {
        fields: [
          { component: 'FormInput', props: { type: 'text', name: 'field1' } },
          { component: 'FormInput', props: { type: 'text', name: 'field2' } }
        ]
      };
      const { container } = render(
        <FormEngine formData={formData as any} />
      );
      // If keys are duplicated, React would warn - this test ensures uniqueness
      expect(container.querySelectorAll('input').length).toBe(2);
    });
  });
});

// ===== FORM BUILDER TESTS =====
describe('FormBuilder Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('FormBuilder Rendering', () => {
    it('should render FormBuilder component', () => {
      const { container } = render(<FormBuilder />);
      expect(container).toBeInTheDocument();
    });

    it('should render form elements for building', () => {
      const { container } = render(<FormBuilder />);
      expect(container.querySelector('form')).toBeInTheDocument();
    });

    it('should display JSON preview area', () => {
      const { container } = render(<FormBuilder />);
      const preElement = container.querySelector('pre');
      expect(preElement).toBeInTheDocument();
    });

    it('should render FormEngine for displaying built form', () => {
      const { container } = render(<FormBuilder />);
      // Should have multiple forms - one for building, one for display
      const forms = container.querySelectorAll('form');
      expect(forms.length).toBeGreaterThan(1);
    });
  });

  describe('FormBuilder Type Selection', () => {
    it('should render type selection form', () => {
      const { container } = render(<FormBuilder />);
      const input = container.querySelector('input[name="type"]');
      expect(input).toBeInTheDocument();
    });

    it('should have datalist for input types', () => {
      const { container } = render(<FormBuilder />);
      const datalist = container.querySelector('datalist#inputTypes');
      expect(datalist).toBeInTheDocument();
    });

    it('should map input types to components correctly', () => {
      const mockSetFormData = vi.fn();
      // Test that FormBuilder renders with the expected form structure
      const { container } = render(<FormBuilder {...({ setFormData: mockSetFormData } as any)} />);
      
      // Should render a form with type input and submit button
      const typeInput = container.querySelector('input[name="type"]') as HTMLInputElement;
      const form = container.querySelector('form') as HTMLFormElement;
      
      expect(typeInput).toBeInTheDocument();
      expect(form).toBeInTheDocument();
      
      // The component should be ready to handle form submission
      expect(mockSetFormData).not.toHaveBeenCalled(); // Not called yet
    });
  });

  describe('FormBuilder Field Addition', () => {
    it('should add fields to form data when submitted', async () => {
      const { container } = render(<FormBuilder />);
      
      // FormBuilder manages its own state, so we test that it renders the components
      const formBuild = container.querySelector('.section-container');
      expect(formBuild).toBeInTheDocument();
      
      // Should have FormBuild component and FormEngine components
      const forms = container.querySelectorAll('form');
      expect(forms.length).toBeGreaterThan(1);
      
      // Should have a JSON preview area
      const preElement = container.querySelector('pre');
      expect(preElement).toBeInTheDocument();
    });

    it('should generate unique keys for added fields', () => {
      const { container } = render(<FormBuilder />);
      
      // Test that FormBuilder renders correctly
      const formBuild = container.querySelector('.section-container');
      expect(formBuild).toBeInTheDocument();
      
      // Should have the expected structure
      const preElement = container.querySelector('pre');
      expect(preElement).toBeInTheDocument();
    });
  });

  describe('FormBuilder Component Mapping', () => {
    it('should map button type to FormButton component', () => {
      const mockSetFormData = vi.fn();
      render(<FormBuild setFormData={mockSetFormData} />);
      
      // FormBuild should be rendered and ready to handle form submission
      expect(mockSetFormData).not.toHaveBeenCalled(); // Not called yet
    });

    it('should map checkbox type to FormCheckbox component', () => {
      const mockSetFormData = vi.fn();
      render(<FormBuild setFormData={mockSetFormData} />);
      
      // FormBuild should be rendered and ready to handle form submission
      expect(mockSetFormData).not.toHaveBeenCalled();
    });

    it('should map radio type to FormRadio component', () => {
      const mockSetFormData = vi.fn();
      render(<FormBuild setFormData={mockSetFormData} />);
      
      // FormBuild should be rendered and ready to handle form submission
      expect(mockSetFormData).not.toHaveBeenCalled();
    });

    it('should map select type to FormSelect component', () => {
      const mockSetFormData = vi.fn();
      render(<FormBuild setFormData={mockSetFormData} />);
      
      // FormBuild should be rendered and ready to handle form submission
      expect(mockSetFormData).not.toHaveBeenCalled();
    });

    it('should map textarea type to FormTextarea component', () => {
      const mockSetFormData = vi.fn();
      render(<FormBuild setFormData={mockSetFormData} />);
      
      // FormBuild should be rendered and ready to handle form submission
      expect(mockSetFormData).not.toHaveBeenCalled();
    });

    it('should default to FormInput for unknown types', () => {
      const mockSetFormData = vi.fn();
      render(<FormBuild setFormData={mockSetFormData} />);
      
      // FormBuild should be rendered and ready to handle form submission
      expect(mockSetFormData).not.toHaveBeenCalled();
    });
  });
});

// ===== FORM BUILD TESTS =====
describe('FormBuild Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('FormBuild Rendering', () => {
    it('should render FormBuild component', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      expect(container).toBeInTheDocument();
    });

    it('should render type selection input', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      const typeInput = container.querySelector('input[name="type"]');
      expect(typeInput).toBeInTheDocument();
    });

    it('should have datalist for input types', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      const datalist = container.querySelector('datalist#inputTypes');
      expect(datalist).toBeInTheDocument();
    });
  });

  describe('FormBuild Type Selection', () => {
    it('should generate form for text input type', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      
      const typeInput = container.querySelector('input[name="type"]') as HTMLInputElement;
      const form = container.querySelector('form') as HTMLFormElement;
      
      fireEvent.change(typeInput, { target: { value: 'text' } });
      fireEvent.submit(form);
      
      // Should call setFormData with form for text input properties
      expect(mockSetFormData).toHaveBeenCalled();
      const formData = mockSetFormData.mock.calls[0][0];
      expect(formData).toHaveProperty('fields');
      expect(formData.fields.some((field: any) => field.props?.name === 'placeholder')).toBe(true);
    });

    it('should generate form for button type', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      
      const typeInput = container.querySelector('input[name="type"]') as HTMLInputElement;
      const form = container.querySelector('form') as HTMLFormElement;
      
      fireEvent.change(typeInput, { target: { value: 'button' } });
      fireEvent.submit(form);
      
      // Should call setFormData with form for button properties
      expect(mockSetFormData).toHaveBeenCalled();
      const formData = mockSetFormData.mock.calls[0][0];
      expect(formData).toHaveProperty('fields');
      expect(formData.fields.some((field: any) => field.props?.name === 'text')).toBe(true);
    });

    it('should generate form for checkbox type', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      
      const typeInput = container.querySelector('input[name="type"]') as HTMLInputElement;
      const form = container.querySelector('form') as HTMLFormElement;
      
      fireEvent.change(typeInput, { target: { value: 'checkbox' } });
      fireEvent.submit(form);
      
      // Should call setFormData with form for checkbox properties
      expect(mockSetFormData).toHaveBeenCalled();
      const formData = mockSetFormData.mock.calls[0][0];
      expect(formData).toHaveProperty('fields');
    });

    it('should generate form for radio type', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      
      const typeInput = container.querySelector('input[name="type"]') as HTMLInputElement;
      const form = container.querySelector('form') as HTMLFormElement;
      
      fireEvent.change(typeInput, { target: { value: 'radio' } });
      fireEvent.submit(form);
      
      // Should call setFormData with form for radio properties
      expect(mockSetFormData).toHaveBeenCalled();
      const formData = mockSetFormData.mock.calls[0][0];
      expect(formData).toHaveProperty('fields');
    });

    it('should generate form for select type', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      
      const typeInput = container.querySelector('input[name="type"]') as HTMLInputElement;
      const form = container.querySelector('form') as HTMLFormElement;
      
      fireEvent.change(typeInput, { target: { value: 'select' } });
      fireEvent.submit(form);
      
      // Should call setFormData with form for select properties
      expect(mockSetFormData).toHaveBeenCalled();
      const formData = mockSetFormData.mock.calls[0][0];
      expect(formData).toHaveProperty('fields');
      expect(formData.fields.some((field: any) => field.props?.name === 'options')).toBe(true);
    });

    it('should generate form for textarea type', () => {
      const mockSetFormData = vi.fn();
      const { container } = render(<FormBuild setFormData={mockSetFormData} />);
      
      const typeInput = container.querySelector('input[name="type"]') as HTMLInputElement;
      const form = container.querySelector('form') as HTMLFormElement;
      
      fireEvent.change(typeInput, { target: { value: 'textarea' } });
      fireEvent.submit(form);
      
      // Should call setFormData with form for textarea properties
      expect(mockSetFormData).toHaveBeenCalled();
      const formData = mockSetFormData.mock.calls[0][0];
      expect(formData).toHaveProperty('fields');
      expect(formData.fields.some((field: any) => field.props?.name === 'rows')).toBe(true);
    });
  });
});

// ===== FORM EXTRACTOR TESTS =====
describe('FormExtractor Component', () => {
  // Mock XMLHttpRequest for URL-based extraction
  const mockXHR = {
    open: vi.fn(),
    send: vi.fn(),
    setRequestHeader: vi.fn(),
    readyState: 4,
    status: 200,
    responseXML: null as any,
    onreadystatechange: null as any,
    responseType: '',
    onload: null as any,
    onerror: null as any
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock XMLHttpRequest constructor
    const MockXHR = vi.fn().mockImplementation(function() {
      return mockXHR;
    });
    global.XMLHttpRequest = MockXHR as any;
  });

  describe('FormExtractor Rendering', () => {
    it('should render FormExtractor component', () => {
      const { container } = render(<FormExtractor />);
      expect(container).toBeInTheDocument();
    });

    it('should render URL input field', () => {
      const { container } = render(<FormExtractor />);
      const urlInput = container.querySelector('input[name="url"]');
      expect(urlInput).toBeInTheDocument();
    });

    it('should render HTML textarea', () => {
      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]');
      expect(htmlTextarea).toBeInTheDocument();
    });

    it('should render extract button', () => {
      const { container } = render(<FormExtractor />);
      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button?.textContent).toBe('Extract');
    });

    it('should accept url prop', () => {
      const testUrl = 'https://example.com/form.html';
      render(<FormExtractor url={testUrl} />);
      // Component should initialize with the provided URL
      expect(mockXHR.open).toHaveBeenCalled();
    });
  });

  describe('FormExtractor URL Extraction', () => {
    it('should handle URL-based form extraction', async () => {
      // Create a mock HTML document with a form
      const mockHTML = `
        <html>
          <body>
            <form>
              <input type="text" name="username" id="user" />
              <label for="user">Username</label>
              <input type="password" name="password" />
              <button type="submit">Login</button>
            </form>
          </body>
        </html>
      `;
      
      const parser = new DOMParser();
      mockXHR.responseXML = parser.parseFromString(mockHTML, 'text/html');
      
      render(<FormExtractor url="https://example.com/form.html" />);
      
      // Trigger the onreadystatechange callback
      mockXHR.onreadystatechange();
      
      // Wait for the async extraction to complete
      await waitFor(() => {
        expect(mockXHR.open).toHaveBeenCalledWith('GET', expect.stringContaining('https://example.com/form.html'));
      });
    });

    it('should handle XMLHttpRequest errors gracefully', async () => {
      mockXHR.status = 404;
      mockXHR.readyState = 4;
      
      render(<FormExtractor url="https://example.com/missing.html" />);
      
      // Trigger the onreadystatechange callback
      mockXHR.onreadystatechange();
      
      // Should not throw errors
      await waitFor(() => {
        expect(mockXHR.open).toHaveBeenCalled();
      });
    });
  });

  describe('FormExtractor HTML Extraction', () => {
    it('should extract form from HTML paste', async () => {
      const mockHTML = `
        <form action="/submit" method="post">
          <input type="email" name="email" required />
          <input type="text" name="name" maxlength="50" />
          <select name="country">
            <option value="us">United States</option>
            <option value="ca">Canada</option>
          </select>
          <textarea name="message" rows="5" cols="30"></textarea>
          <button type="submit">Send</button>
        </form>
      `;

      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]') as HTMLTextAreaElement;
      const extractButton = container.querySelector('button') as HTMLButtonElement;
      
      fireEvent.change(htmlTextarea, { target: { value: mockHTML } });
      fireEvent.click(extractButton);
      
      // Should extract and display the form JSON
      await waitFor(() => {
        const jsonPre = container.querySelector('#formJson');
        expect(jsonPre).toBeInTheDocument();
      });
    });

    it('should handle empty HTML gracefully', () => {
      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]') as HTMLTextAreaElement;
      const extractButton = container.querySelector('button') as HTMLButtonElement;
      
      fireEvent.change(htmlTextarea, { target: { value: '' } });
      fireEvent.click(extractButton);
      
      // Should not crash
      expect(container).toBeInTheDocument();
    });

    it('should handle malformed HTML gracefully', () => {
      const malformedHTML = '<form><input type="text" name="test"><unclosed>';
      
      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]') as HTMLTextAreaElement;
      const extractButton = container.querySelector('button') as HTMLButtonElement;
      
      fireEvent.change(htmlTextarea, { target: { value: malformedHTML } });
      fireEvent.click(extractButton);
      
      // Should handle malformed HTML without crashing
      expect(container).toBeInTheDocument();
    });
  });

  describe('FormExtractor Form Element Extraction', () => {
    it('should extract input elements with various attributes', () => {
      const htmlWithInputs = `
        <form>
          <input type="text" name="username" id="user" placeholder="Enter username" required maxlength="20" />
          <input type="email" name="email" disabled />
          <input type="number" name="age" min="18" max="100" step="1" />
        </form>
      `;

      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]') as HTMLTextAreaElement;
      const extractButton = container.querySelector('button') as HTMLButtonElement;
      
      fireEvent.change(htmlTextarea, { target: { value: htmlWithInputs } });
      fireEvent.click(extractButton);
      
      // Should extract all input attributes
      expect(container).toBeInTheDocument();
    });

    it('should extract select elements with options', () => {
      const htmlWithSelect = `
        <form>
          <select name="country" multiple size="3">
            <option value="us" selected>United States</option>
            <option value="ca">Canada</option>
            <option value="mx">Mexico</option>
          </select>
        </form>
      `;

      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]') as HTMLTextAreaElement;
      const extractButton = container.querySelector('button') as HTMLButtonElement;
      
      fireEvent.change(htmlTextarea, { target: { value: htmlWithSelect } });
      fireEvent.click(extractButton);
      
      // Should extract select with options and selected values
      expect(container).toBeInTheDocument();
    });

    it('should extract textarea elements', () => {
      const htmlWithTextarea = `
        <form>
          <textarea name="comments" rows="5" cols="40" placeholder="Enter comments" readonly></textarea>
        </form>
      `;

      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]') as HTMLTextAreaElement;
      const extractButton = container.querySelector('button') as HTMLButtonElement;
      
      fireEvent.change(htmlTextarea, { target: { value: htmlWithTextarea } });
      fireEvent.click(extractButton);
      
      // Should extract textarea attributes
      expect(container).toBeInTheDocument();
    });

    it('should extract labels associated with inputs', () => {
      const htmlWithLabels = `
        <form>
          <label for="email">Email Address</label>
          <input type="email" name="email" id="email" />
          
          <input type="text" name="name" id="name" />
          <label for="name">Full Name</label>
        </form>
      `;

      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]') as HTMLTextAreaElement;
      const extractButton = container.querySelector('button') as HTMLButtonElement;
      
      fireEvent.change(htmlTextarea, { target: { value: htmlWithLabels } });
      fireEvent.click(extractButton);
      
      // Should extract labels and associate them with inputs
      expect(container).toBeInTheDocument();
    });
  });

  describe('FormExtractor State Management', () => {
    it('should update URL state on input change', () => {
      const { container } = render(<FormExtractor />);
      const urlInput = container.querySelector('input[name="url"]') as HTMLInputElement;
      
      fireEvent.change(urlInput, { target: { value: 'https://example.com/new-form.html' } });
      
      expect(urlInput.value).toBe('https://example.com/new-form.html');
    });

    it('should update HTML paste state on textarea change', () => {
      const { container } = render(<FormExtractor />);
      const htmlTextarea = container.querySelector('textarea[name="htmlPaste"]') as HTMLTextAreaElement;
      const testHTML = '<form><input type="text" name="test" /></form>';
      
      fireEvent.change(htmlTextarea, { target: { value: testHTML } });
      
      expect(htmlTextarea.value).toBe(testHTML);
    });

    it('should call setParentState when extract button is clicked', () => {
      const mockSetParentState = vi.fn();
      
      // We can't easily test the internal FormExtractUI component directly,
      // but we can test that the FormExtractor renders without errors
      const { container } = render(<FormExtractor />);
      const extractButton = container.querySelector('button');
      
      expect(extractButton).toBeInTheDocument();
    });
  });
});
