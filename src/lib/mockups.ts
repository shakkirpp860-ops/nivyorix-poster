import type { MockupId } from '../types';

export interface ProductMockupItem {
  id: MockupId;
  label: string;
  imageUrl: string | null; // null for procedurally rendered HD Gift Box
  labelZone: {
    x: number; // fraction of image box width (center)
    y: number; // fraction of image box height (center)
    w: number; // max width fraction
    h: number; // max height fraction
    inkColor: string;
    subColor: string;
    backingColor?: string;
    backingBorder?: string;
    fontStyle: 'serif' | 'sans' | 'bold';
  };
}

export const PRODUCT_MOCKUPS: ReadonlyArray<ProductMockupItem> = [
  {
    id: 'perfume-bottle',
    label: 'Perfume Bottle',
    imageUrl: '/src/assets/images/sample_perfume_product_1798634426635.jpg',
    labelZone: {
      x: 0.5,
      y: 0.57,
      w: 0.28,
      h: 0.14,
      inkColor: '#2B2118',
      subColor: '#6B5844',
      backingColor: 'rgba(250, 245, 235, 0.88)',
      backingBorder: 'rgba(180, 145, 90, 0.65)',
      fontStyle: 'serif',
    },
  },
  {
    id: 'hair-oil',
    label: 'Hair Oil Bottle',
    imageUrl: '/src/assets/images/mockup_hair_oil_1798878115608.jpg',
    labelZone: {
      x: 0.5,
      y: 0.60,
      w: 0.19,
      h: 0.17,
      inkColor: '#2C221A',
      subColor: '#6E5A44',
      fontStyle: 'serif',
    },
  },
  {
    id: 'shampoo',
    label: 'Shampoo Bottle',
    imageUrl: '/src/assets/images/mockup_shampoo_1798878117114.jpg',
    labelZone: {
      x: 0.5,
      y: 0.58,
      w: 0.19,
      h: 0.22,
      inkColor: '#1F2933',
      subColor: '#4B5E54',
      fontStyle: 'sans',
    },
  },
  {
    id: 'soap-bar',
    label: 'Soap Bar',
    imageUrl: '/src/assets/images/mockup_soap_bar_1798878117656.jpg',
    labelZone: {
      x: 0.5,
      y: 0.50,
      w: 0.34,
      h: 0.14,
      inkColor: '#2C251D',
      subColor: '#6D6254',
      fontStyle: 'serif',
    },
  },
  {
    id: 'cream-jar',
    label: 'Cream Jar',
    imageUrl: '/src/assets/images/mockup_cream_jar_1798878116905.jpg',
    labelZone: {
      x: 0.5,
      y: 0.58,
      w: 0.30,
      h: 0.14,
      inkColor: '#2A2622',
      subColor: '#6B635B',
      fontStyle: 'serif',
    },
  },
  {
    id: 'coffee-pouch',
    label: 'Coffee Pouch',
    imageUrl: '/src/assets/images/mockup_coffee_pouch_1798878119048.jpg',
    labelZone: {
      x: 0.5,
      y: 0.53,
      w: 0.25,
      h: 0.24,
      inkColor: '#F5EFE6',
      subColor: '#D6C4AB',
      fontStyle: 'bold',
    },
  },
  {
    id: 'honey-jar',
    label: 'Honey Jar',
    imageUrl: '/src/assets/images/mockup_honey_jar_1798878117892.jpg',
    labelZone: {
      x: 0.5,
      y: 0.52,
      w: 0.28,
      h: 0.18,
      inkColor: '#3B2810',
      subColor: '#7A5622',
      backingColor: 'rgba(255, 250, 238, 0.92)',
      backingBorder: 'rgba(184, 134, 48, 0.72)',
      fontStyle: 'serif',
    },
  },
  {
    id: 'gift-box',
    label: 'Gift Box',
    imageUrl: null,
    labelZone: {
      x: 0.5,
      y: 0.62,
      w: 0.38,
      h: 0.18,
      inkColor: '#FEF3C7',
      subColor: '#FDE68A',
      fontStyle: 'serif',
    },
  },
];

export function findMockup(id: MockupId | null | undefined): ProductMockupItem | null {
  if (!id) return null;
  return PRODUCT_MOCKUPS.find((m) => m.id === id) || null;
}
