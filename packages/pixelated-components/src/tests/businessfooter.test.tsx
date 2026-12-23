import { describe, it, expect } from 'vitest';
import { render, createMockConfig } from '../test/test-utils';
import { screen } from '@testing-library/react';
import { BusinessFooter, BusinessFooterMap } from '@/components/structure/businessfooter';
import type { SiteInfo } from '@/components/config/config.types';
import { pixelatedConfigFail } from '../test/test-data';

const googleMapsApiKey = pixelatedConfigFail.integrations!.googleMaps!.apiKey;

const siteInfo: SiteInfo = {
  name: 'Manning Metalworks',
  description: 'Custom metal fabrication in Morris County, NJ.',
  url: 'https://www.manningmetalworks.com',
  email: 'manningmetalworks@gmail.com',
  telephone: '(973) 906-0441',
  address: {
    streetAddress: '24 West Hanover Avenue',
    addressLocality: 'Morris Plains',
    addressRegion: 'NJ',
    postalCode: '07950',
    addressCountry: 'US',
  },
  openingHours: [
    { day: 'Mon', open: '09:00', close: '17:00' },
    { day: 'Tue', open: '09:00', close: '17:00' },
    { day: 'Sat', closed: true },
    { day: 'Sun', closed: true },
  ],
};

describe('BusinessFooter', () => {
  it('renders site contact info and a Google Maps link', () => {
    render(<BusinessFooter />, { config: { siteInfo } });

    expect(screen.getByText('Manning Metalworks')).toBeTruthy();
    expect(screen.getByText('24 West Hanover Avenue')).toBeTruthy();
    expect(screen.getByRole('link', { name: /24 West Hanover Avenue/ })).toHaveAttribute(
      'href',
      expect.stringContaining('https://www.google.com/maps/search/?api=1&query=')
    );
    expect(screen.getByRole('link', { name: '(973) 906-0441' })).toHaveAttribute('href', 'tel:(973) 906-0441');
    expect(screen.getByRole('link', { name: 'manningmetalworks@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:manningmetalworks@gmail.com'
    );
  });

  it('renders opening hours in traditional AM/PM format and a static map image', () => {
    render(<BusinessFooter />, {
      config: createMockConfig({
        siteInfo,
        integrations: {
          googleMaps: { apiKey: googleMapsApiKey },
        },
      }),
    });

    expect(screen.getByText('Mon: 9:00 AM - 5:00 PM')).toBeTruthy();
    expect(screen.getByText('Sat: Closed')).toBeTruthy();
    const map = screen.getByAltText('Map showing business location');
    expect(map).toHaveAttribute('src', expect.stringContaining('https://maps.googleapis.com/maps/api/staticmap'));
    expect(map).toHaveAttribute('loading', 'lazy');
  });

  it('renders opening hours additional info when provided', () => {
    render(<BusinessFooter />, {
      config: createMockConfig({
        siteInfo: {
          ...siteInfo,
          openingHoursAdditionalInfo: 'Closed on weekends and major holidays.',
        },
      }),
    });

    expect(screen.getByText('Closed on weekends and major holidays.')).toBeTruthy();
  });

  it('renders address additional info when provided', () => {
    render(<BusinessFooter />, {
      config: createMockConfig({
        siteInfo: {
          ...siteInfo,
          addressAdditionalInfo: 'Suite 203, located in the Atrium Building',
        },
      }),
    });

    expect(screen.getByText('Suite 203, located in the Atrium Building')).toBeTruthy();
  });

  it('renders Google Maps with an API key when provided', () => {
    render(<BusinessFooter />, {
      config: createMockConfig({
        siteInfo,
        integrations: {
          googleMaps: { apiKey: googleMapsApiKey },
        },
      }),
    });

    const map = screen.getByAltText('Map showing business location');
    expect(map).toHaveAttribute('src', expect.stringContaining(`key=${googleMapsApiKey}`));
  });

  it('renders the iframe map only when explicitly requested', () => {
    render(<BusinessFooterMap variant="iframe" />, {
      config: createMockConfig({
        siteInfo,
        integrations: {
          googleMaps: { apiKey: googleMapsApiKey },
        },
      }),
    });

    expect(screen.getByTitle('Business location map')).toHaveAttribute(
      'src',
      expect.stringContaining('/maps/embed/v1/place')
    );
  });

  it('handles string based opening hours', () => {
    render(<BusinessFooter />, {
      config: createMockConfig({
        siteInfo: {
          ...siteInfo,
          openingHours: 'Open 24/7' as any,
        },
      }),
    });
    expect(screen.getByText('Open 24/7')).toBeTruthy();
  });

  it('handles invalid time format in opening hours gracefully', () => {
    render(<BusinessFooter />, {
      config: createMockConfig({
        siteInfo: {
          ...siteInfo,
          openingHours: [
            { day: 'Mon', open: 'invalid', close: 'time' }
          ],
        },
      }),
    });
    // Should display the raw invalid string if Date parsing fails
    expect(screen.getByText('Mon: invalid - time')).toBeTruthy();
  });

  it('handles missing address gracefully', () => {
    const { container } = render(<BusinessFooter />, {
      config: createMockConfig({
        siteInfo: {
          ...siteInfo,
          address: undefined,
        },
      }),
    });
    expect(screen.queryByTitle('Business location map')).not.toBeInTheDocument();
    expect(screen.getByText('Map unavailable')).toBeTruthy();
  });

  it('returns null if siteInfo is missing', () => {
    const { container } = render(<BusinessFooter />, { config: {} as any });
    expect(container.firstChild).toBeNull();
  });
});
