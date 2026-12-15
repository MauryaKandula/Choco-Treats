import { ChocolateProduct } from '../types/index.ts';
import {
  INITIAL_PRODUCT_SEEDS,
  DEFAULT_BUSINESS_CONFIG,
  INITIAL_CERTIFICATES,
  ProductImageKey,
} from './catalogSeed.ts';
import heroImg from '../assets/images/hero_artisan_chocolates_1794181599740.jpg';
import nutsImg from '../assets/images/collection_nuts_chocolates_1794181600846.jpg';
import coffeeImg from '../assets/images/collection_coffee_chocolate_1794181600322.jpg';
import giftBoxImg from '../assets/images/gift_box_packaging_1794181601534.jpg';

// Authentic business photography imported from official Choco by Ammu Drive folder (WebP optimized)
import coffeeChocolatePackingImg from '../assets/images/coffee-chocolate-packing.webp';
import coffeeChocolatesImg from '../assets/images/coffee-chocolates.webp';
import dryFruitsChocolateImg from '../assets/images/dry-fruits-chocolate.webp';
import berryDarkChocolateImg from '../assets/images/berry-dark-chocolate.webp';
import berryWhiteChocolateImg from '../assets/images/berry-white-chocolate.webp';
import whiteChocolateStripsImg from '../assets/images/white-chocolate-strips.webp';

export const logoSealImg = '/assets/aistudio/IMG-20261108-WA0050_bc5ac010.jpg';
export {
  heroImg,
  nutsImg,
  coffeeImg,
  giftBoxImg,
  coffeeChocolatePackingImg,
  coffeeChocolatesImg,
  dryFruitsChocolateImg,
  berryDarkChocolateImg,
  berryWhiteChocolateImg,
  whiteChocolateStripsImg,
  DEFAULT_BUSINESS_CONFIG,
  INITIAL_CERTIFICATES,
};

export const PRODUCT_IMAGES = {
  hero: dryFruitsChocolateImg,
  legacyHero: heroImg,
  nuts: nutsImg,
  coffee: coffeeImg,
  giftBox: giftBoxImg,
  coffeeChocolatePacking: coffeeChocolatePackingImg,
  coffeeChocolates: coffeeChocolatesImg,
  dryFruitsChocolate: dryFruitsChocolateImg,
  berryDarkChocolate: berryDarkChocolateImg,
  berryWhiteChocolate: berryWhiteChocolateImg,
  whiteChocolateStrips: whiteChocolateStripsImg,
  logoWordmarkRef: '/assets/aistudio/IMG-20261108-WA0049_2c66fa76.jpg',
  logoSealRef: logoSealImg,
  flavorsNotesRef: '/assets/aistudio/image_4ddbd81e.png',
};

const IMAGE_MAP: Record<ProductImageKey, string> = {
  hero: heroImg,
  nuts: nutsImg,
  coffee: coffeeImg,
  giftBox: giftBoxImg,
  coffeeChocolatePacking: coffeeChocolatePackingImg,
  coffeeChocolates: coffeeChocolatesImg,
  dryFruitsChocolate: dryFruitsChocolateImg,
  berryDarkChocolate: berryDarkChocolateImg,
  berryWhiteChocolate: berryWhiteChocolateImg,
  whiteChocolateStrips: whiteChocolateStripsImg,
};

export const INITIAL_PRODUCTS: ChocolateProduct[] = INITIAL_PRODUCT_SEEDS.map((seed) => {
  const { imageKey, galleryKeys, ...rest } = seed;
  const primaryImage = IMAGE_MAP[imageKey] || heroImg;
  const galleryImages =
    galleryKeys && galleryKeys.length > 0
      ? galleryKeys.map((key) => IMAGE_MAP[key]).filter(Boolean)
      : [primaryImage];
  return {
    ...rest,
    image: primaryImage,
    galleryImages,
  };
});

export const PRICING_TIER_SUMMARY = [
  {
    tierName: 'Coffee Tier',
    flavors: 'Coffee Chocolate, Coffee Crunch',
    customerPrice: 15,
    bulkPrice: 12,
    unit: 'per piece',
  },
  {
    tierName: 'Classic Heritage',
    flavors: 'Milk Chocolate (Classic Creamy)',
    customerPrice: 15,
    bulkPrice: 12,
    unit: 'per piece',
  },
  {
    tierName: 'Roasted Dry Fruits',
    flavors: 'Badam (Almond), Pista (Pistachio), Cashew (Kaju)',
    customerPrice: 20,
    bulkPrice: 15,
    unit: 'per piece',
  },
  {
    tierName: 'Fruit Infusions',
    flavors: 'Raspberry Chocolate, Blueberry Chocolate',
    customerPrice: 25,
    bulkPrice: 20,
    unit: 'per piece',
  },
  {
    tierName: 'Signature Pastry',
    flavors: 'Kunafa Chocolate (Classic, Blueberry Kunafa, Raspberry Kunafa)',
    customerPrice: 30,
    bulkPrice: 25,
    unit: 'per piece',
  },
  {
    tierName: 'Bespoke 6-Pack',
    flavors: 'Custom Recipe & Themed Mould Service (6-Piece Pack)',
    customerPrice: 100,
    bulkPrice: 80,
    unit: '6-pc pack',
  },
  {
    tierName: 'Curated 12-Box',
    flavors: 'Artisan Celebration Gift Box (12 Assorted Pieces + Ribbon)',
    customerPrice: 240,
    bulkPrice: 180,
    unit: '12-pc box',
  },
];

export const WRAPPER_OPTIONS = [
  {
    id: 'bronze_metallic',
    name: 'Antique Bronze Foil',
    description: 'Classic metallic twist wrap with a rich bronze shimmer.',
    previewColor: '#C4A477',
    foilType: 'Metallic Twist',
    accentColor: '#593829',
  },
  {
    id: 'green_metallic',
    name: 'Emerald Green Foil',
    description: 'Festive shimmering jewel-toned green twist wrap.',
    previewColor: '#5B8266',
    foilType: 'Metallic Twist',
    accentColor: '#36533E',
  },
  {
    id: 'purple_metallic',
    name: 'Regal Purple Foil',
    description: 'Royal deep violet metallic twist wrap for celebrations.',
    previewColor: '#785A87',
    foilType: 'Metallic Twist',
    accentColor: '#4B3256',
  },
  {
    id: 'silver_blue_ribbon',
    name: 'Silver Foil & Sky Blue Ribbon',
    description: 'Individual silver foil wrap finished with a delicate hand-tied blue ribbon.',
    previewColor: '#D8DCE0',
    ribbonColor: '#5B9BD5',
    foilType: 'Silver Gift Wrap with Ribbon',
    accentColor: '#5B9BD5',
  },
];

export const OCCASION_OPTIONS = [
  'Birthday Celebration',
  'Wedding & Reception',
  'Anniversary',
  'Corporate Gifting',
  'Return Gifts & Favors',
  'Festive Occasion (Diwali / New Year)',
  'Personal Treat / Thoughtful Gift',
];
