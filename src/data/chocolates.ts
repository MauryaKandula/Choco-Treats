import { ChocolateProduct } from '../types/index.ts';
import {
  INITIAL_PRODUCT_SEEDS,
  ARCHIVED_LEGACY_PRODUCT_SEEDS,
  DEFAULT_BUSINESS_CONFIG,
  INITIAL_CERTIFICATES,
  ProductImageKey,
} from './catalogSeed.ts';
import heroImg from '../assets/images/hero_artisan_chocolates_1794181599740.jpg';
import nutsImg from '../assets/images/collection_nuts_chocolates_1794181600846.jpg';
import coffeeImg from '../assets/images/collection_coffee_chocolate_1794181600322.jpg';
import giftBoxImg from '../assets/images/gift_box_packaging_1794181601534.jpg';

// Authentic business photography from official Choco by Ammu Google Drive folder (WebP optimized)
import coffeeChocolatePackingImg from '../assets/images/coffee-chocolate-packing.webp';
import coffeeChocolatesImg from '../assets/images/coffee-chocolates.webp';
import dryFruitsChocolateImg from '../assets/images/dry-fruits-chocolate.webp';
import berryDarkChocolateImg from '../assets/images/berry-dark-chocolate.webp';
import berryWhiteChocolateImg from '../assets/images/berry-white-chocolate.webp';
import whiteChocolateStripsImg from '../assets/images/white-chocolate-strips.webp';
import plainChocolateLollipopImg from '../assets/images/plain-chocolate-lollipop.webp';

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
  plainChocolateLollipopImg,
  DEFAULT_BUSINESS_CONFIG,
  INITIAL_CERTIFICATES,
};

export const PRODUCT_IMAGES = {
  hero: dryFruitsChocolateImg,
  legacyHero: heroImg,
  nuts: dryFruitsChocolateImg,
  coffee: coffeeChocolatePackingImg,
  giftBox: coffeeChocolatesImg,
  coffeeChocolatePacking: coffeeChocolatePackingImg,
  coffeeChocolates: coffeeChocolatesImg,
  dryFruitsChocolate: dryFruitsChocolateImg,
  berryDarkChocolate: berryDarkChocolateImg,
  berryWhiteChocolate: berryWhiteChocolateImg,
  whiteChocolateStrips: whiteChocolateStripsImg,
  plainChocolateLollipop: plainChocolateLollipopImg,
  logoWordmarkRef: '/assets/aistudio/IMG-20261108-WA0049_2c66fa76.jpg',
  logoSealRef: logoSealImg,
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
  plainChocolateLollipop: plainChocolateLollipopImg,
};

function hydrateSeed(seed: (typeof INITIAL_PRODUCT_SEEDS)[number]): ChocolateProduct {
  const { imageKey, galleryKeys, ...rest } = seed;
  const primaryImage = IMAGE_MAP[imageKey] || dryFruitsChocolateImg;
  const galleryImages =
    galleryKeys && galleryKeys.length > 0
      ? galleryKeys.map((key) => IMAGE_MAP[key]).filter(Boolean)
      : [primaryImage];
  return {
    ...rest,
    image: primaryImage,
    galleryImages,
  };
}

export const INITIAL_PRODUCTS: ChocolateProduct[] = INITIAL_PRODUCT_SEEDS.map(hydrateSeed);
export const ARCHIVED_PRODUCTS: ChocolateProduct[] = ARCHIVED_LEGACY_PRODUCT_SEEDS.map(hydrateSeed);

export const PACK_PRICING_SUMMARY = [
  {
    product: 'Berry White Chocolate',
    pack: 'Pack of 3',
    regularPrice: '₹100',
    bulkPrice: '₹80',
  },
  {
    product: 'Berry Dark Chocolate',
    pack: 'Pack of 3',
    regularPrice: '₹100',
    bulkPrice: '₹80',
  },
  {
    product: 'Dry Fruit Chocolate',
    pack: 'Pack of 4',
    regularPrice: '₹60',
    bulkPrice: '₹50',
  },
  {
    product: 'White Chocolate Strips',
    pack: 'Pack of 6',
    regularPrice: '₹120',
    bulkPrice: '₹100',
  },
  {
    product: 'Plain Chocolate Lollipop',
    pack: 'Pack of 5',
    regularPrice: '₹100',
    bulkPrice: '₹80',
  },
  {
    product: 'Coffee Chocolate Package',
    pack: 'Pack of 10',
    regularPrice: '₹150',
    bulkPrice: 'Enquire',
  },
  {
    product: 'Coffee Chocolate / Coffee Crunch',
    pack: 'Pack of 50 (Mix/Flavour TBC)',
    regularPrice: '₹700',
    bulkPrice: '₹600',
  },
];

export const WRAPPER_OPTIONS = [
  {
    id: 'crimson_foil',
    name: 'Crimson Metallic Foil',
    description: 'Signature festive crimson twist foil wrap.',
    previewColor: '#A61C2B',
    foilType: 'Metallic Twist',
    accentColor: '#6E111B',
  },
  {
    id: 'bronze_metallic',
    name: 'Antique Bronze Foil',
    description: 'Warm bronze metallic twist wrap with understated lustre.',
    previewColor: '#C4A477',
    foilType: 'Metallic Twist',
    accentColor: '#593829',
  },
  {
    id: 'emerald_metallic',
    name: 'Emerald Green Foil',
    description: 'Celebratory jewel-toned green metallic twist wrap.',
    previewColor: '#5B8266',
    foilType: 'Metallic Twist',
    accentColor: '#36533E',
  },
  {
    id: 'pleated_tray',
    name: 'Dark Tray & Pleated Liners',
    description: 'Individual white pleated paper cups arranged in a sleek presentation tray.',
    previewColor: '#382018',
    foilType: 'Tray Presentation',
    accentColor: '#21130F',
  },
];

export const OCCASION_OPTIONS = [
  'Birthday Celebration',
  'Wedding & Reception',
  'Anniversary',
  'Corporate Gifting',
  'Return Gifts & Favours',
  'Festive Occasion',
  'Personal Gift',
];
