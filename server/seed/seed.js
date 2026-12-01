const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Collection = require('../models/Collection');
const Banner = require('../models/Banner');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');

// High-quality, distinct verified saree images
const UNIQUE_DEMO_IMAGES = {
  banarasiRed: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
  banarasiMaroon: 'https://images.pexels.com/photos/36125547/pexels-photo-36125547.jpeg?auto=compress&cs=tinysrgb&w=800',
  banarasiGreen: 'https://images.pexels.com/photos/35586011/pexels-photo-35586011.jpeg?auto=compress&cs=tinysrgb&w=800',
  banarasiMustard: 'https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=800&q=80',
  banarasiBlue: 'https://images.pexels.com/photos/33439042/pexels-photo-33439042.jpeg?auto=compress&cs=tinysrgb&w=800',
  banarasiJamdani: 'https://images.pexels.com/photos/33882521/pexels-photo-33882521.jpeg?auto=compress&cs=tinysrgb&w=800',
  banarasiOrganza: 'https://images.pexels.com/photos/34040143/pexels-photo-34040143.jpeg?auto=compress&cs=tinysrgb&w=800',
  kanjivaramOrange: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
  kanjivaramMint: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
  kanjivaramBlack: 'https://images.pexels.com/photos/38564077/pexels-photo-38564077.jpeg?auto=compress&cs=tinysrgb&w=800',
  kanjivaramBlue: 'https://images.pexels.com/photos/39910436/pexels-photo-39910436.jpeg?auto=compress&cs=tinysrgb&w=800',
  mysoreBlue: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80',
  tussarBeige: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80',
  paithaniMagenta: 'https://images.pexels.com/photos/34162422/pexels-photo-34162422.jpeg?auto=compress&cs=tinysrgb&w=800',
  uppadaRubyPink: 'https://images.pexels.com/photos/33078838/pexels-photo-33078838.jpeg?auto=compress&cs=tinysrgb&w=800',
  organzaPink: 'https://images.pexels.com/photos/35108811/pexels-photo-35108811.jpeg?auto=compress&cs=tinysrgb&w=800',
  organzaBlue: 'https://images.pexels.com/photos/31540068/pexels-photo-31540068.jpeg?auto=compress&cs=tinysrgb&w=800',
  chiffonPeach: 'https://images.pexels.com/photos/7589447/pexels-photo-7589447.jpeg?auto=compress&cs=tinysrgb&w=800',
  georgetteTurquoise: 'https://images.pexels.com/photos/37602133/pexels-photo-37602133.jpeg?auto=compress&cs=tinysrgb&w=800',
  chiffonRed: 'https://images.pexels.com/photos/36951188/pexels-photo-36951188.jpeg?auto=compress&cs=tinysrgb&w=800',
  designerNavy: 'https://images.pexels.com/photos/28943656/pexels-photo-28943656.jpeg?auto=compress&cs=tinysrgb&w=800',
  designerYellow: 'https://images.pexels.com/photos/34210962/pexels-photo-34210962.jpeg?auto=compress&cs=tinysrgb&w=800',
  designerIvory: 'https://images.pexels.com/photos/32244572/pexels-photo-32244572.jpeg?auto=compress&cs=tinysrgb&w=800',
  placeholder: 'https://images.pexels.com/photos/29172765/pexels-photo-29172765.jpeg?auto=compress&cs=tinysrgb&w=800'
};

const UNSPLASH_IMAGES = {
  banarasi: [UNIQUE_DEMO_IMAGES.banarasiRed, UNIQUE_DEMO_IMAGES.banarasiMustard],
  kanjivaram: [UNIQUE_DEMO_IMAGES.kanjivaramOrange, UNIQUE_DEMO_IMAGES.kanjivaramMint],
  silk: [UNIQUE_DEMO_IMAGES.mysoreBlue, UNIQUE_DEMO_IMAGES.tussarBeige],
  organza: [UNIQUE_DEMO_IMAGES.organzaPink, UNIQUE_DEMO_IMAGES.organzaBlue],
  designer: [UNIQUE_DEMO_IMAGES.designerNavy, UNIQUE_DEMO_IMAGES.designerYellow],
  placeholder: UNIQUE_DEMO_IMAGES.placeholder
};

const categoriesData = [
  {
    name: 'Banarasi Sarees',
    slug: 'banarasi-sarees',
    description: 'Exquisite silk sarees with rich golden and silver zari work, hailing from Varanasi.',
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
    displayOrder: 1
  },
  {
    name: 'Kanjivaram Sarees',
    slug: 'kanjivaram-sarees',
    description: 'Traditional heavy silk sarees woven in the temple town of Kanchipuram, Tamil Nadu.',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    displayOrder: 2
  },
  {
    name: 'Silk Sarees',
    slug: 'silk-sarees',
    description: 'Timeless pure silk sarees in vibrant colors for formal and traditional events.',
    image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=600&q=80',
    displayOrder: 3
  },
  {
    name: 'Cotton Sarees',
    slug: 'cotton-sarees',
    description: 'Comfortable, breathable pure cotton, Mulmul, and handloom cotton sarees for daily, work, and summer drapes.',
    image: 'https://images.pexels.com/photos/8229231/pexels-photo-8229231.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 4
  },
  {
    name: 'Linen Sarees',
    slug: 'linen-sarees',
    description: 'Contemporary, lightweight pure linen and linen-cotton blend sarees for effortless sophistication.',
    image: 'https://images.pexels.com/photos/28058263/pexels-photo-28058263.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 5
  },
  {
    name: 'Chanderi Sarees',
    slug: 'chanderi-sarees',
    description: 'Traditional sheer, glossy texture handwoven sarees from Chanderi, Madhya Pradesh.',
    image: 'https://images.pexels.com/photos/34651313/pexels-photo-34651313.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 6
  },
  {
    name: 'Paithani Sarees',
    slug: 'paithani-sarees',
    description: 'Heritage Maharashtrian silk sarees characterized by borders of oblique square design and peacock pallu motifs.',
    image: 'https://images.pexels.com/photos/34162422/pexels-photo-34162422.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 7
  },
  {
    name: 'Tussar Silk Sarees',
    slug: 'tussar-silk-sarees',
    description: 'Richly textured wild silk sarees with organic drape, handpainted artwork, and tribal prints.',
    image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80',
    displayOrder: 8
  },
  {
    name: 'Organza Sarees',
    slug: 'organza-sarees',
    description: 'Lightweight, sheer sarees made of fine silk or synthetic yarns with elegant floral prints.',
    image: 'https://images.pexels.com/photos/35108811/pexels-photo-35108811.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 9
  },
  {
    name: 'Chiffon & Georgette',
    slug: 'chiffon-georgette-sarees',
    description: 'Flowy, easy-to-drape sarees perfect for casual wear, office wear, and cocktail parties.',
    image: 'https://images.pexels.com/photos/7589447/pexels-photo-7589447.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 10
  },
  {
    name: 'Georgette Sarees',
    slug: 'georgette-sarees',
    description: 'Flowy, lightweight georgette sarees adorned with Bandhani prints, sequins, and Gota Patti work.',
    image: 'https://images.pexels.com/photos/37602133/pexels-photo-37602133.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 11
  },
  {
    name: 'Net & Sequin Sarees',
    slug: 'net-sequin-sarees',
    description: 'Glamorous embroidered net sarees with sequins and heavy border embellishments for evening parties.',
    image: 'https://images.pexels.com/photos/28943656/pexels-photo-28943656.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 12
  },
  {
    name: 'Printed Sarees',
    slug: 'printed-sarees',
    description: 'Artistic Kalamkari, Ajrakh, and block printed sarees in silk and cotton fabrics.',
    image: 'https://images.pexels.com/photos/15226347/pexels-photo-15226347.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 13
  },
  {
    name: 'Designer Sarees',
    slug: 'designer-sarees',
    description: 'Contemporary designer sarees with modern patterns, embroidery, and sequin work.',
    image: 'https://images.pexels.com/photos/32244572/pexels-photo-32244572.jpeg?auto=compress&cs=tinysrgb&w=800',
    displayOrder: 14
  }
];

const collectionsData = [
  {
    name: 'Wedding Collection',
    slug: 'wedding-collection',
    description: 'Grand and heavy bridal sarees adorned with intricate borders and rich fabrics to make your big day unforgettable.',
    coverImage: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1200&q=80',
    isFeatured: true,
    displayOrder: 1
  },
  {
    name: 'Festive Grandeur',
    slug: 'festive-grandeur',
    description: 'Celebrate festivals like Diwali, Sankranti, and weddings with our colorful traditional silk collections.',
    coverImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=1200&q=80',
    isFeatured: true,
    displayOrder: 2
  },
  {
    name: 'Contemporary Designer',
    slug: 'contemporary-designer',
    description: 'Modern silhouettes, party wear georgettes, and printed organzas for the contemporary woman.',
    coverImage: 'https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=600&q=80',
    bannerImage: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1200&q=80',
    isFeatured: true,
    displayOrder: 3
  }
];

const bannersData = [
  {
    desktopImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1600&q=80',
    mobileImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    heading: 'Royal Banarasi & Kanjivaram Silk',
    subtitle: 'Step into pure elegance with our handwoven silk sarees, crafted by expert weavers.',
    ctaText: 'Explore Collection',
    ctaLink: '/shop?category=silk-sarees',
    isActive: true,
    displayOrder: 1
  },
  {
    desktopImage: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1600&q=80',
    mobileImage: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
    heading: 'Exclusive Festive Offer: Flat 20% Off',
    subtitle: 'Drape yourself in beauty. Use code FESTIVE20 at checkout.',
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    isActive: true,
    displayOrder: 2
  }
];

const couponsData = [
  {
    code: 'WELCOME10',
    description: 'Flat 10% discount for new users.',
    discountType: 'percentage',
    discountValue: 10,
    minPurchase: 1000,
    maxDiscount: 500,
    expiryDate: new Date('2027-12-31'),
    usageLimit: 1000,
    isActive: true
  },
  {
    code: 'FESTIVE20',
    description: 'Flat 20% discount on orders above ₹3000.',
    discountType: 'percentage',
    discountValue: 20,
    minPurchase: 3000,
    maxDiscount: 1500,
    expiryDate: new Date('2027-12-31'),
    usageLimit: 500,
    isActive: true
  },
  {
    code: 'GANESH500',
    description: 'Flat ₹500 off on purchases of ₹5000 or more.',
    discountType: 'fixed',
    discountValue: 500,
    minPurchase: 5000,
    expiryDate: new Date('2027-12-31'),
    usageLimit: 200,
    isActive: true
  }
];

// Generates 20 high-quality product records
const createProductsData = (categoryMap, collectionMap) => {
  const cBanarasi = categoryMap['banarasi-sarees'];
  const cKanjivaram = categoryMap['kanjivaram-sarees'];
  const cSilk = categoryMap['silk-sarees'];
  const cOrganza = categoryMap['organza-sarees'];
  const cChiffon = categoryMap['chiffon-georgette-sarees'];
  const cDesigner = categoryMap['designer-sarees'];

  const collWedding = collectionMap['wedding-collection'];
  const collFestive = collectionMap['festive-grandeur'];
  const collDesigner = collectionMap['contemporary-designer'];

  return [
    // Banarasi Sarees
    {
      productId: 'P101',
      sku: 'GS-BAN-01',
      name: 'Royal Crimson Red Banarasi Silk Saree',
      slug: 'royal-crimson-red-banarasi-silk-saree',
      shortDescription: 'Classic handwoven Banarasi silk saree with gold zari jaal design all over.',
      fullDescription: 'Drape yourself in tradition with this royal crimson red Banarasi silk saree. Elaborated with a glorious floral jaal and a dense zari border, this masterwork is perfect for weddings and heritage events.',
      category: cBanarasi,
      collections: [collWedding, collFestive],
      sareeType: 'Banarasi Silk',
      fabric: 'Pure Katan Silk',
      color: 'Crimson Red',
      occasion: 'Wedding',
      pattern: 'Floral Zari Jaal',
      workType: 'Gold Zari Handwoven',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters matching silk blouse piece with zari border',
      washCare: 'Dry Clean Only',
      originalPrice: 12500,
      sellingPrice: 9999,
      stockQuantity: 15,
      lowStockThreshold: 3,
      coverImage: UNIQUE_DEMO_IMAGES.banarasiRed,
      images: [UNIQUE_DEMO_IMAGES.banarasiRed, UNIQUE_DEMO_IMAGES.banarasiMaroon],
      tags: ['wedding', 'banarasi', 'red', 'pure silk'],
      newArrival: true,
      bestSeller: true,
      featured: true,
      isActive: true,
      variants: [
        {
          colorName: 'Red',
          colorCode: '#E60000',
          sku: 'GS-BAN-01-RED',
          stockQuantity: 10,
          price: 9999,
          originalPrice: 12500,
          coverImage: UNIQUE_DEMO_IMAGES.banarasiRed,
          images: [UNIQUE_DEMO_IMAGES.banarasiRed],
          isActive: true
        },
        {
          colorName: 'Maroon',
          colorCode: '#800000',
          sku: 'GS-BAN-01-MRN',
          stockQuantity: 5,
          price: 10499,
          originalPrice: 13000,
          coverImage: UNIQUE_DEMO_IMAGES.banarasiMaroon,
          images: [UNIQUE_DEMO_IMAGES.banarasiMaroon],
          isActive: true
        },
        {
          colorName: 'Green',
          colorCode: '#008000',
          sku: 'GS-BAN-01-GRN',
          stockQuantity: 0,
          price: 9999,
          originalPrice: 12500,
          coverImage: UNIQUE_DEMO_IMAGES.banarasiGreen,
          images: [UNIQUE_DEMO_IMAGES.banarasiGreen],
          isActive: true
        }
      ]
    },
    {
      productId: 'P102',
      sku: 'GS-BAN-02',
      name: 'Golden Mustard Banarasi Brocade Saree',
      slug: 'golden-mustard-banarasi-brocade-saree',
      shortDescription: 'Glorious mustard yellow Banarasi saree featuring heritage brocade work.',
      fullDescription: 'Crafted with fine Katan silk warp and weft, this saree radiates elegance in an authentic mustard yellow hue. The gold brocade border and pallu offer a sophisticated luster.',
      category: cBanarasi,
      collections: [collFestive],
      sareeType: 'Banarasi Silk',
      fabric: 'Katan Silk',
      color: 'Mustard Yellow',
      occasion: 'Festive',
      pattern: 'Brocade Butis',
      workType: 'Zari Weaving',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters mustard yellow blouse piece',
      washCare: 'Dry Clean Only',
      originalPrice: 8500,
      sellingPrice: 6800,
      stockQuantity: 8,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.banarasiMustard,
      images: [UNIQUE_DEMO_IMAGES.banarasiMustard, UNIQUE_DEMO_IMAGES.banarasiBlue],
      tags: ['mustard', 'banarasi', 'festive', 'yellow'],
      newArrival: false,
      bestSeller: false,
      featured: true,
      isActive: true,
      variants: [
        {
          colorName: 'Mustard Yellow',
          colorCode: '#E5A93C',
          sku: 'GS-BAN-02-MST',
          stockQuantity: 5,
          price: 6800,
          originalPrice: 8500,
          coverImage: UNIQUE_DEMO_IMAGES.banarasiMustard,
          images: [UNIQUE_DEMO_IMAGES.banarasiMustard],
          isActive: true
        },
        {
          colorName: 'Royal Blue',
          colorCode: '#1034A6',
          sku: 'GS-BAN-02-RBLU',
          stockQuantity: 3,
          price: 7200,
          originalPrice: 9000,
          coverImage: UNIQUE_DEMO_IMAGES.banarasiBlue,
          images: [UNIQUE_DEMO_IMAGES.banarasiBlue],
          isActive: true
        }
      ]
    },
    {
      productId: 'P103',
      sku: 'GS-BAN-03',
      name: 'Emerald Green Banarasi Jamdani Saree',
      slug: 'emerald-green-banarasi-jamdani-saree',
      shortDescription: 'Rare Jamdani weave Banarasi saree in a deep emerald green shade.',
      fullDescription: 'A perfect blend of Bengal Jamdani artistry and Banarasi borders. Lightweight and royal, featuring beautiful floral motifs woven across the body.',
      category: cBanarasi,
      collections: [collWedding],
      sareeType: 'Banarasi Jamdani',
      fabric: 'Georgette Silk',
      color: 'Emerald Green',
      occasion: 'Wedding Reception',
      pattern: 'Floral Jamdani',
      workType: 'Handwoven Jamdani Weave',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters plain green silk blouse piece',
      washCare: 'Dry Clean Only',
      originalPrice: 15500,
      sellingPrice: 13999,
      stockQuantity: 4,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.banarasiJamdani,
      images: [UNIQUE_DEMO_IMAGES.banarasiJamdani],
      tags: ['green', 'jamdani', 'exclusive', 'emerald'],
      newArrival: true,
      bestSeller: false,
      featured: false,
      isActive: true
    },

    // Kanjivaram Sarees
    {
      productId: 'P104',
      sku: 'GS-KAN-01',
      name: 'Classic Kanchipuram Orange Bridal Saree',
      slug: 'classic-kanchipuram-orange-bridal-saree',
      shortDescription: 'Vibrant orange Kanjivaram silk saree with contrast pink korvai border.',
      fullDescription: 'A classic korvai weaving Kanjivaram. The body is colored a radiant orange, contrasted with a magenta-pink border displaying peacock, coin, and temple motifs in heavy gold zari.',
      category: cKanjivaram,
      collections: [collWedding],
      sareeType: 'Kanjivaram Silk',
      fabric: 'Mulberry Silk',
      color: 'Sunset Orange',
      occasion: 'Wedding',
      pattern: 'Coin & Temple Motifs',
      workType: 'Pure Zari Korvai Weaving',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters pink border-matching blouse piece',
      washCare: 'Dry Clean Only',
      originalPrice: 18000,
      sellingPrice: 14500,
      stockQuantity: 10,
      lowStockThreshold: 3,
      coverImage: UNIQUE_DEMO_IMAGES.kanjivaramOrange,
      images: [UNIQUE_DEMO_IMAGES.kanjivaramOrange, 'https://images.pexels.com/photos/39384370/pexels-photo-39384370.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['bridal', 'kanjivaram', 'orange', 'heavy zari'],
      newArrival: true,
      bestSeller: true,
      featured: true,
      isActive: true
    },
    {
      productId: 'P105',
      sku: 'GS-KAN-02',
      name: 'Pastel Mint Green Kanjivaram Saree',
      slug: 'pastel-mint-green-kanjivaram-saree',
      shortDescription: 'Modern pastel mint green Kanjivaram saree with silver zari embroidery.',
      fullDescription: 'Perfect for contemporary brides and bridesmaids. Features a fresh mint green silk body offset beautifully by traditional silver zari checks and floral vines.',
      category: cKanjivaram,
      collections: [collWedding, collDesigner],
      sareeType: 'Kanjivaram Silk',
      fabric: 'Pure Silk',
      color: 'Mint Green',
      occasion: 'Engagement',
      pattern: 'Silver Checks',
      workType: 'Silver Zari Weaving',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters mint green checks pattern blouse',
      washCare: 'Dry Clean Only',
      originalPrice: 14000,
      sellingPrice: 11200,
      stockQuantity: 5,
      lowStockThreshold: 1,
      coverImage: UNIQUE_DEMO_IMAGES.kanjivaramMint,
      images: [UNIQUE_DEMO_IMAGES.kanjivaramMint, 'https://images.pexels.com/photos/33225585/pexels-photo-33225585.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['mint', 'silver zari', 'kanjivaram', 'pastel'],
      newArrival: true,
      bestSeller: false,
      featured: false,
      isActive: true
    },
    {
      productId: 'P106',
      sku: 'GS-KAN-03',
      name: 'Midnight Black Kanjivaram Silk Saree',
      slug: 'midnight-black-kanjivaram-silk-saree',
      shortDescription: 'Exquisite black Kanjivaram saree with contrast gold temple borders.',
      fullDescription: 'A rare black beauty. Accentuated with an authentic gold zari temple pattern border and a rich brocade pallu, this saree stands out for evening formal events.',
      category: cKanjivaram,
      collections: [collDesigner],
      sareeType: 'Kanjivaram Silk',
      fabric: 'Pure Mulberry Silk',
      color: 'Midnight Black',
      occasion: 'Evening Party',
      pattern: 'Temple Border',
      workType: 'Gold Zari Weaving',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters plain black silk blouse with gold border',
      washCare: 'Dry Clean Only',
      originalPrice: 16000,
      sellingPrice: 13500,
      stockQuantity: 6,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.kanjivaramBlack,
      images: [UNIQUE_DEMO_IMAGES.kanjivaramBlack, 'https://images.pexels.com/photos/35568206/pexels-photo-35568206.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['black', 'kanjivaram', 'exclusive', 'gold border'],
      newArrival: false,
      bestSeller: true,
      featured: false,
      isActive: true
    },

    // Silk Sarees (General / Tussar / Mysore)
    {
      productId: 'P107',
      sku: 'GS-SLK-01',
      name: 'Mysore Crepe Silk Saree in Royal Blue',
      slug: 'mysore-crepe-silk-saree-in-royal-blue',
      shortDescription: 'Super soft, lightweight Mysore crepe silk saree with gold border.',
      fullDescription: 'Woven with highly twisted silk yarns, this Mysore crepe saree offers a butter-soft drape. The rich royal blue body is paired with minimal gold borders, ideal for elegance in office and formal gatherings.',
      category: cSilk,
      collections: [collFestive],
      sareeType: 'Crepe Silk',
      fabric: 'Mysore Crepe Silk',
      color: 'Royal Blue',
      occasion: 'Festive / Formal',
      pattern: 'Solid Plain Body',
      workType: 'Zari Border Weaving',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters royal blue matching blouse piece',
      washCare: 'Dry Clean Recommended',
      originalPrice: 6200,
      sellingPrice: 4999,
      stockQuantity: 20,
      lowStockThreshold: 5,
      coverImage: UNIQUE_DEMO_IMAGES.mysoreBlue,
      images: [UNIQUE_DEMO_IMAGES.mysoreBlue, 'https://images.pexels.com/photos/33439042/pexels-photo-33439042.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['mysore', 'crepe', 'blue', 'formal'],
      newArrival: false,
      bestSeller: true,
      featured: true,
      isActive: true
    },
    {
      productId: 'P108',
      sku: 'GS-SLK-02',
      name: 'Natural Beige Tussar Silk Saree',
      slug: 'natural-beige-tussar-silk-saree',
      shortDescription: 'Handpainted Madhubani art on pure raw Tussar silk saree.',
      fullDescription: 'Celebrate rural art with this Tussar silk saree showcasing handpainted Madhubani peacock and tree-of-life art on the pallu and borders. Natural texture and premium drape.',
      category: cSilk,
      collections: [collDesigner],
      sareeType: 'Tussar Silk',
      fabric: 'Raw Tussar Silk',
      color: 'Natural Beige',
      occasion: 'Cultural Event',
      pattern: 'Handpainted Madhubani',
      workType: 'Madhubani Painting',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters plain beige tussar blouse piece',
      washCare: 'Dry Clean Only',
      originalPrice: 7500,
      sellingPrice: 5999,
      stockQuantity: 7,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.tussarBeige,
      images: [UNIQUE_DEMO_IMAGES.tussarBeige, 'https://images.pexels.com/photos/36266701/pexels-photo-36266701.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['tussar', 'madhubani', 'handpainted', 'beige'],
      newArrival: true,
      bestSeller: false,
      featured: true,
      isActive: true
    },
    {
      productId: 'P109',
      sku: 'GS-SLK-03',
      name: 'Rich Magenta Paithani Silk Saree',
      slug: 'rich-magenta-paithani-silk-saree',
      shortDescription: 'Maharashtrian Paithani silk saree with hand-woven peacock pallu.',
      fullDescription: 'Drape in traditional Maharashtrian grandeur. This rich magenta Paithani silk saree highlights an oblique square border design and a lavish pallu featuring dual peacocks on gold zari.',
      category: cSilk,
      collections: [collWedding, collFestive],
      sareeType: 'Paithani Silk',
      fabric: 'Pure Silk',
      color: 'Magenta Pink',
      occasion: 'Wedding / Pooja',
      pattern: 'Peacock Pallu',
      workType: 'Handloom Paithani Weave',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters matching magenta blouse with zari border',
      washCare: 'Dry Clean Only',
      originalPrice: 11000,
      sellingPrice: 8999,
      stockQuantity: 6,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.paithaniMagenta,
      images: [UNIQUE_DEMO_IMAGES.paithaniMagenta, 'https://images.pexels.com/photos/33078838/pexels-photo-33078838.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['paithani', 'magenta', 'maharashtrian', 'wedding'],
      newArrival: false,
      bestSeller: false,
      featured: false,
      isActive: true
    },

    // Organza Sarees
    {
      productId: 'P110',
      sku: 'GS-ORG-01',
      name: 'Blossom Pink Floral Organza Saree',
      slug: 'blossom-pink-floral-organza-saree',
      shortDescription: 'Delicate pastel pink organza saree with digital floral prints and scalloped border.',
      fullDescription: 'Keep it modern and breezy. This pastel blossom pink organza saree features watercolor style prints, lightweight structure, and a beautifully embroidered scalloped silver border.',
      category: cOrganza,
      collections: [collDesigner],
      sareeType: 'Organza',
      fabric: 'Pure Organza Silk',
      color: 'Pastel Pink',
      occasion: 'Day Wedding / Party',
      pattern: 'Floral Digital Print',
      workType: 'Scalloped Silver Zari Border',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters matching pink satin blouse piece',
      washCare: 'Dry Clean/Hand wash carefully',
      originalPrice: 4200,
      sellingPrice: 3199,
      stockQuantity: 12,
      lowStockThreshold: 3,
      coverImage: UNIQUE_DEMO_IMAGES.organzaPink,
      images: [UNIQUE_DEMO_IMAGES.organzaPink, 'https://images.pexels.com/photos/39441913/pexels-photo-39441913.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['organza', 'pink', 'floral', 'summer'],
      newArrival: true,
      bestSeller: true,
      featured: true,
      isActive: true
    },
    {
      productId: 'P111',
      sku: 'GS-ORG-02',
      name: 'Powder Blue Embroidered Organza Saree',
      slug: 'powder-blue-embroidered-organza-saree',
      shortDescription: 'Elegant powder blue sheer organza saree with white thread embroidery.',
      fullDescription: 'Dainty and delicate. Detailed white floral thread work embroidery all over the body, finished with a subtle pearl piping border. A dream for summer day events.',
      category: cOrganza,
      collections: [collDesigner],
      sareeType: 'Organza',
      fabric: 'Sheer Organza',
      color: 'Powder Blue',
      occasion: 'Formal Lunch / Party',
      pattern: 'Embroidery Butis',
      workType: 'White Thread Work & Pearl Piping',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters blue silk blouse piece',
      washCare: 'Dry Clean Only',
      originalPrice: 4800,
      sellingPrice: 3800,
      stockQuantity: 9,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.organzaBlue,
      images: [UNIQUE_DEMO_IMAGES.organzaBlue, 'https://images.pexels.com/photos/39910436/pexels-photo-39910436.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['blue', 'organza', 'embroidery', 'pearls'],
      newArrival: false,
      bestSeller: false,
      featured: false,
      isActive: true
    },

    // Chiffon & Georgette
    {
      productId: 'P112',
      sku: 'GS-CHI-01',
      name: 'Peach Ombre Chiffon Satin Saree',
      slug: 'peach-ombre-chiffon-satin-saree',
      shortDescription: 'Stunning shaded peach ombre chiffon saree with satin borders.',
      fullDescription: 'Drape yourself in effortless style. Features a smooth shaded transition from pastel peach to warm coral. Lightweight chiffon that clings perfectly to create a flattering silhouette.',
      category: cChiffon,
      collections: [collDesigner],
      sareeType: 'Chiffon',
      fabric: 'Viscose Chiffon',
      color: 'Peach & Coral',
      occasion: 'Party / Evening Wear',
      pattern: 'Ombre Shading',
      workType: 'Satin Ribbon Border',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters coral color brocade blouse piece',
      washCare: 'Dry Clean or Gentle Hand Wash',
      originalPrice: 3500,
      sellingPrice: 2499,
      stockQuantity: 25,
      lowStockThreshold: 5,
      coverImage: UNIQUE_DEMO_IMAGES.chiffonPeach,
      images: [UNIQUE_DEMO_IMAGES.chiffonPeach, 'https://images.pexels.com/photos/13849008/pexels-photo-13849008.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['chiffon', 'peach', 'ombre', 'party'],
      newArrival: false,
      bestSeller: true,
      featured: false,
      isActive: true
    },
    {
      productId: 'P113',
      sku: 'GS-CHI-02',
      name: 'Turquoise Blue Bandhani Georgette Saree',
      slug: 'turquoise-blue-bandhani-georgette-saree',
      shortDescription: 'Traditional Rajasthani Bandhej print on pure georgette fabric.',
      fullDescription: 'Celebrate heritage prints with a modern twist. The turquoise georgette body displays tiny white Bandhani knot dots, with a shiny Gota Patti border adding ethnic flair.',
      category: cChiffon,
      collections: [collFestive],
      sareeType: 'Georgette',
      fabric: 'Pure Georgette',
      color: 'Turquoise Blue',
      occasion: 'Festive / Haldi-Mehendi',
      pattern: 'Bandhani Print',
      workType: 'Gota Patti Border',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters red georgette blouse with border',
      washCare: 'Dry Clean Only',
      originalPrice: 5500,
      sellingPrice: 4200,
      stockQuantity: 14,
      lowStockThreshold: 4,
      coverImage: UNIQUE_DEMO_IMAGES.georgetteTurquoise,
      images: [UNIQUE_DEMO_IMAGES.georgetteTurquoise, 'https://images.pexels.com/photos/33439042/pexels-photo-33439042.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['bandhani', 'georgette', 'gota patti', 'blue'],
      newArrival: true,
      bestSeller: false,
      featured: true,
      isActive: true
    },

    // Designer Sarees
    {
      productId: 'P114',
      sku: 'GS-DES-01',
      name: 'Midnight Navy Sequin Designer Saree',
      slug: 'midnight-navy-sequin-designer-saree',
      shortDescription: 'Full sequin mesh designer saree, perfect for cocktail parties.',
      fullDescription: 'Dazzle the room. Navy blue net saree fully embroidered with small shimmering sequins that catch the light beautifully. Complemented by a solid satin underside.',
      category: cDesigner,
      collections: [collDesigner],
      sareeType: 'Sequin Saree',
      fabric: 'Net / Sequin Mesh',
      color: 'Navy Blue',
      occasion: 'Cocktail / Party',
      pattern: 'Allover Sequins',
      workType: 'Sequin Embroidery',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters navy blue velvet blouse piece',
      washCare: 'Dry Clean Only',
      originalPrice: 6999,
      sellingPrice: 4999,
      stockQuantity: 18,
      lowStockThreshold: 3,
      coverImage: UNIQUE_DEMO_IMAGES.designerNavy,
      images: [UNIQUE_DEMO_IMAGES.designerNavy, 'https://images.pexels.com/photos/37602133/pexels-photo-37602133.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['sequin', 'party', 'navy blue', 'designer'],
      newArrival: true,
      bestSeller: true,
      featured: true,
      isActive: true
    },
    {
      productId: 'P115',
      sku: 'GS-DES-02',
      name: 'Sunshine Yellow Gota Patti Saree',
      slug: 'sunshine-yellow-gota-patti-saree',
      shortDescription: 'Bright yellow georgette saree featuring intricate Rajasthani Gota Patti designs.',
      fullDescription: 'Specially designed for Haldi and festive celebrations. Decorated with hand-worked Gota Patti leaves and floral patterns along the border and pallu.',
      category: cDesigner,
      collections: [collFestive],
      sareeType: 'Designer Georgette',
      fabric: 'Georgette',
      color: 'Sunshine Yellow',
      occasion: 'Haldi Ceremony',
      pattern: 'Gota Patti Work',
      workType: 'Handmade Gota Embroidery',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters yellow silk border-work blouse',
      washCare: 'Dry Clean Only',
      originalPrice: 7200,
      sellingPrice: 5800,
      stockQuantity: 11,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.designerYellow,
      images: [UNIQUE_DEMO_IMAGES.designerYellow, 'https://images.pexels.com/photos/38130866/pexels-photo-38130866.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['yellow', 'haldi', 'gota patti', 'festive'],
      newArrival: false,
      bestSeller: false,
      featured: false,
      isActive: true
    },

    // More mix to hit 20 products
    {
      productId: 'P116',
      sku: 'GS-BAN-04',
      name: 'Pastel Lilac Banarasi Organza Saree',
      slug: 'pastel-lilac-banarasi-organza-saree',
      shortDescription: 'Modern pastel lilac organza saree with classic Banarasi silver zari weaves.',
      fullDescription: 'Lightweight organza fabric meets the grandeur of Banarasi silver borders. Features delicate coin buttis and a grand silver brocade pallu.',
      category: cBanarasi,
      collections: [collDesigner],
      sareeType: 'Banarasi Organza',
      fabric: 'Organza Silk',
      color: 'Lilac Purple',
      occasion: 'Brunch / Festive',
      pattern: 'Coin Buttis',
      workType: 'Silver Zari Weaving',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters plain lilac silk blouse piece',
      washCare: 'Dry Clean Only',
      originalPrice: 9500,
      sellingPrice: 7999,
      stockQuantity: 5,
      lowStockThreshold: 1,
      coverImage: UNIQUE_DEMO_IMAGES.banarasiOrganza,
      images: [UNIQUE_DEMO_IMAGES.banarasiOrganza, 'https://images.pexels.com/photos/31652284/pexels-photo-31652284.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['lilac', 'organza', 'banarasi', 'silver'],
      newArrival: true,
      bestSeller: false,
      featured: false,
      isActive: true
    },
    {
      productId: 'P117',
      sku: 'GS-KAN-04',
      name: 'Peacock Blue Traditional Kanjivaram Saree',
      slug: 'peacock-blue-traditional-kanjivaram-saree',
      shortDescription: 'Deep peacock blue Kanjivaram saree with golden checks and rudraksha borders.',
      fullDescription: 'A heritage drape. Features traditional checks in gold thread all over the deep blue body, bordered by heavy rudraksha and temple patterns.',
      category: cKanjivaram,
      collections: [collWedding, collFestive],
      sareeType: 'Kanjivaram Silk',
      fabric: 'Pure Silk',
      color: 'Peacock Blue',
      occasion: 'Wedding',
      pattern: 'Traditional Checks',
      workType: 'Gold Zari Korvai Weaving',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters rich gold border blouse',
      washCare: 'Dry Clean Only',
      originalPrice: 17500,
      sellingPrice: 14999,
      stockQuantity: 8,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.kanjivaramBlue,
      images: [UNIQUE_DEMO_IMAGES.kanjivaramBlue, 'https://images.pexels.com/photos/31540068/pexels-photo-31540068.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['blue', 'kanjivaram', 'checks', 'wedding'],
      newArrival: false,
      bestSeller: true,
      featured: false,
      isActive: true
    },
    {
      productId: 'P118',
      sku: 'GS-SLK-04',
      name: 'Ruby Pink Uppada Silk Saree',
      slug: 'ruby-pink-uppada-silk-saree',
      shortDescription: 'Lightweight Uppada Jamdani silk saree in warm ruby pink color.',
      fullDescription: 'Woven using the traditional jamdani technique in Andhra Pradesh. Features an ultra-lightweight drape, rich gold border, and artistic floral creepers on the pallu.',
      category: cSilk,
      collections: [collFestive],
      sareeType: 'Uppada Silk',
      fabric: 'Pure Uppada Silk',
      color: 'Ruby Pink',
      occasion: 'Festive / Ceremony',
      pattern: 'Jamdani Floral',
      workType: 'Gold Zari Handwoven',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters matching pink border blouse',
      washCare: 'Dry Clean Only',
      originalPrice: 10500,
      sellingPrice: 8500,
      stockQuantity: 6,
      lowStockThreshold: 2,
      coverImage: UNIQUE_DEMO_IMAGES.uppadaRubyPink,
      images: [UNIQUE_DEMO_IMAGES.uppadaRubyPink, 'https://images.pexels.com/photos/35108811/pexels-photo-35108811.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['uppada', 'pink', 'silk', 'festive'],
      newArrival: false,
      bestSeller: false,
      featured: false,
      isActive: true
    },
    {
      productId: 'P119',
      sku: 'GS-DES-03',
      name: 'Ivory Floral Chikankari Georgette Saree',
      slug: 'ivory-floral-chikankari-georgette-saree',
      shortDescription: 'Stunning ivory designer saree with hand-worked Lucknowi Chikankari.',
      fullDescription: 'Showcases the classic elegance of Lucknow. Georgette base embellished with intricate shadow-work floral Chikankari embroidery and light silver sequins.',
      category: cDesigner,
      collections: [collWedding, collDesigner],
      sareeType: 'Chikankari Saree',
      fabric: 'Georgette',
      color: 'Ivory White',
      occasion: 'Reception / Party',
      pattern: 'Lucknowi Chikankari',
      workType: 'Hand Embroidery with Sequins',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters white embroidered blouse piece',
      washCare: 'Dry Clean Only',
      originalPrice: 12800,
      sellingPrice: 9999,
      stockQuantity: 4,
      lowStockThreshold: 1,
      coverImage: UNIQUE_DEMO_IMAGES.designerIvory,
      images: [UNIQUE_DEMO_IMAGES.designerIvory, 'https://images.pexels.com/photos/33240047/pexels-photo-33240047.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['chikankari', 'ivory', 'white', 'designer'],
      newArrival: true,
      bestSeller: false,
      featured: true,
      isActive: true
    },
    {
      productId: 'P120',
      sku: 'GS-CHI-03',
      name: 'Ruby Red Chiffon Bandhani Print Saree',
      slug: 'ruby-red-chiffon-bandhani-print-saree',
      shortDescription: 'Elegant ruby red chiffon saree with classic Rajasthani Bandhej print.',
      fullDescription: 'Flowy, lightweight chiffon, displaying a traditional red Bandhani dye pattern. Perfect for festivals, poojas, and family gatherings.',
      category: cChiffon,
      collections: [collFestive],
      sareeType: 'Chiffon',
      fabric: 'Chiffon',
      color: 'Ruby Red',
      occasion: 'Festive / Pooja',
      pattern: 'Bandhani Print',
      workType: 'Gota Patti Border',
      sareeLength: '5.5 meters',
      blousePiece: true,
      blouseDetails: '0.8 meters red georgette blouse',
      washCare: 'Gentle Hand Wash',
      originalPrice: 3200,
      sellingPrice: 2200,
      stockQuantity: 30,
      lowStockThreshold: 5,
      coverImage: UNIQUE_DEMO_IMAGES.chiffonRed,
      images: [UNIQUE_DEMO_IMAGES.chiffonRed, 'https://images.pexels.com/photos/36098435/pexels-photo-36098435.jpeg?auto=compress&cs=tinysrgb&w=800'],
      tags: ['red', 'bandhani', 'pooja', 'chiffon'],
      newArrival: false,
      bestSeller: true,
      featured: false,
      isActive: true
    }
  ];
};

const seedDatabase = async () => {
  const isForce = process.argv.includes('--force');

  try {
    const existingBannersCount = await Banner.countDocuments();
    const shouldKeepBanners = existingBannersCount > 0 && !isForce;

    // 1. Clear database
    console.log('Cleaning database records (preserving custom data if existing)...');
    await User.deleteMany();
    await Product.deleteMany();
    await Category.deleteMany();
    await Collection.deleteMany();
    if (!shouldKeepBanners) {
      await Banner.deleteMany();
    }
    await Coupon.deleteMany();
    await Review.deleteMany();
    await Order.deleteMany();
    await Cart.deleteMany();
    await Wishlist.deleteMany();
    console.log('Database cleaned.');

    // 2. Seed Users
    console.log('Seeding admin & customer users...');
    const admin = await User.create({
      name: 'Ganesh Admin',
      email: 'admin@ganeshsarees.com',
      password: 'adminpassword123',
      phone: '9876543210',
      role: 'admin'
    });

    const customer = await User.create({
      name: 'Rahul Sharma',
      email: 'customer@test.com',
      password: 'customerpassword123',
      phone: '9876543211',
      role: 'customer',
      addresses: [
        {
          street: '102, Shanti Vihar, Lane 4, MG Road',
          city: 'Mumbai',
          state: 'Maharashtra',
          pinCode: '400001',
          country: 'India',
          isDefault: true
        }
      ]
    });
    console.log(`Users seeded. Admin: ${admin.email}, Customer: ${customer.email}`);

    // 3. Seed Categories
    console.log('Seeding categories...');
    const createdCategories = await Category.insertMany(categoriesData);
    const categoryMap = {};
    createdCategories.forEach(cat => {
      categoryMap[cat.slug] = cat._id;
    });
    console.log(`Seeded ${createdCategories.length} categories.`);

    // 4. Seed Collections
    console.log('Seeding collections...');
    const createdCollections = await Collection.insertMany(collectionsData);
    const collectionMap = {};
    createdCollections.forEach(coll => {
      collectionMap[coll.slug] = coll._id;
    });
    console.log(`Seeded ${createdCollections.length} collections.`);

    // 5. Seed Banners
    if (!shouldKeepBanners) {
      console.log('Seeding default banners...');
      const createdBanners = await Banner.insertMany(bannersData);
      console.log(`Seeded ${createdBanners.length} banners.`);
    } else {
      console.log(`Preserved ${existingBannersCount} existing user banners.`);
    }

    // 6. Seed Coupons
    console.log('Seeding coupons...');
    const createdCoupons = await Coupon.insertMany(couponsData);
    console.log(`Seeded ${createdCoupons.length} coupons.`);

    // 7. Seed Products (connecting Category and Collection IDs)
    console.log('Seeding products...');
    const productsData = createProductsData(categoryMap, collectionMap);
    const createdProducts = await Product.insertMany(productsData);
    console.log(`Seeded ${createdProducts.length} products.`);

    // 8. Associate products to collections (updates products list in Collection schema)
    console.log('Syncing products back into collections...');
    for (const product of createdProducts) {
      if (product.collections && product.collections.length > 0) {
        await Collection.updateMany(
          { _id: { $in: product.collections } },
          { $addToSet: { products: product._id } }
        );
      }
    }

    // 9. Add a couple of reviews for premium look
    console.log('Seeding sample reviews...');
    const reviewProd = createdProducts[0];
    await Review.create({
      user: customer._id,
      product: reviewProd._id,
      rating: 5,
      comment: 'Absolutely gorgeous saree! The pure katan silk texture is extremely rich and heavy. Exceeded my expectations.'
    });

    await Review.create({
      user: customer._id,
      product: createdProducts[3]._id, // orange kanjivaram
      rating: 4,
      comment: 'Very beautiful wedding saree. Drape is soft. Delivery was fast.'
    });

    // Update reviewsCount and rating average on products
    reviewProd.reviewsCount = 1;
    reviewProd.ratings = 5;
    await reviewProd.save();

    const kanjivaramProd = createdProducts[3];
    kanjivaramProd.reviewsCount = 1;
    kanjivaramProd.ratings = 4;
    await kanjivaramProd.save();

    console.log('Database Seeding Completed Successfully! 🎉');
    process.exit(0);
  } catch (error) {
    console.error('Database seeding failed:', error);
    process.exit(1);
  }
};

connectDB().then(() => {
  seedDatabase();
});
