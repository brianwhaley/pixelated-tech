import React from 'react';
import { renderWithConfig } from '../test/test-utils';
import { generateSameAs, SchemaBook } from '@/components/foundation/schema';

describe('SchemaBook component', () => {
  it('flattens categorized partner URLs for sameAs data', () => {
    const sameAs = generateSameAs({
      name: 'Test Site',
      description: 'A test site',
      url: 'https://example.com',
      partners: {
        company: [{ name: 'Company Partner', url: 'https://example.com/company' }],
        books: [{ name: 'Book Partner', url: 'https://example.com/book' }],
      },
    });

    expect(sameAs).toEqual([
      'https://example.com/company',
      'https://example.com/book',
    ]);
  });

  it('renders a JSON-LD script tag for a book', () => {
    const book = {
      name: 'Test Book',
      description: 'A description',
      genre: ['Fiction', 'Mystery'],
      isFamilyFriendly: 'true',
    };

    const { container } = renderWithConfig(<SchemaBook book={book} />);
    const script = container.querySelector('script[type="application/ld+json"]');

    expect(script).not.toBeNull();
    expect(script?.textContent).toContain('Test Book');
    expect(script?.textContent).toContain('Fiction');
    expect(script?.textContent).toContain('Mystery');
    expect(script?.textContent).toContain('true');
  });

  it('accepts genre as an array of strings', () => {
    const book = {
      name: 'Genre Array Book',
      genre: ['History', 'Biography'],
    };

    const { container } = renderWithConfig(<SchemaBook book={book} />);
    const script = container.querySelector('script[type="application/ld+json"]');
    const schema = script?.textContent ? JSON.parse(script.textContent) : null;

    expect(schema).toBeDefined();
    expect(Array.isArray(schema.genre)).toBe(true);
    expect(schema.genre).toEqual(['History', 'Biography']);
  });

  it('serializes an array description as a schema-compatible string', () => {
    const book = {
      name: 'Paragraph Book',
      description: ['First paragraph.', 'Second paragraph.'],
    };

    const { container } = renderWithConfig(<SchemaBook book={book} />);
    const script = container.querySelector('script[type="application/ld+json"]');
    const schema = script?.textContent ? JSON.parse(script.textContent) : null;

    expect(schema.description).toBe('First paragraph.  Second paragraph.');
  });

  it('normalizes isFamilyFriendly string values into boolean', () => {
    const book = {
      name: 'Family Friendly Book',
      isFamilyFriendly: 'yes',
    };

    const { container } = renderWithConfig(<SchemaBook book={book} />);
    const script = container.querySelector('script[type="application/ld+json"]');
    const schema = script?.textContent ? JSON.parse(script.textContent) : null;

    expect(schema).toBeDefined();
    expect(schema.isFamilyFriendly).toBe(true);
  });

  it('includes variant ASIN values in the JSON-LD schema', () => {
    const book = {
      name: 'ASIN Book',
      variants: [
        {
          bookFormat: 'Paperback',
          asin: 'B0TEST1234',
          isbn: '1234567890',
          offerURL: 'https://example.com/book',
          price: '19.99',
        },
      ],
    };

    const { container } = renderWithConfig(<SchemaBook book={book} />);
    const script = container.querySelector('script[type="application/ld+json"]');
    const schema = script?.textContent ? JSON.parse(script.textContent) : null;

    expect(schema).toBeDefined();
    expect(schema.workExample).toBeDefined();
    expect(Array.isArray(schema.workExample)).toBe(true);
    expect(schema.workExample[0].asin).toBe('B0TEST1234');
  });

  it('includes sameAs on the book when present', () => {
    const book = {
      name: 'SameAs Book',
      sameAs: [
        'https://example.com/book-page',
        'https://goodreads.com/book/show/12345',
      ],
    };

    const { container } = renderWithConfig(<SchemaBook book={book} />);
    const script = container.querySelector('script[type="application/ld+json"]');
    const schema = script?.textContent ? JSON.parse(script.textContent) : null;

    expect(schema).toBeDefined();
    expect(schema.sameAs).toEqual([
      'https://example.com/book-page',
      'https://goodreads.com/book/show/12345',
    ]);
  });
});
