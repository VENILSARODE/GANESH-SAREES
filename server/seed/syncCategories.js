const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const Category = require('../models/Category');
const Product = require('../models/Product');

const newCategories = [
  {
    name: 'Cotton Sarees',
    slug: 'cotton-sarees',
    description: 'Comfortable, breathable pure cotton, Mulmul, and handloom cotton sarees for daily, work, and summer drapes.',
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
    displayOrder: 4
  },
  {
    name: 'Linen Sarees',
    slug: 'linen-sarees',
    description: 'Contemporary, lightweight pure linen and linen-cotton blend sarees for effortless sophistication.',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    displayOrder: 5
  },
  {
    name: 'Chanderi Sarees',
    slug: 'chanderi-sarees',
    description: 'Traditional sheer, glossy texture handwoven sarees from Chanderi, Madhya Pradesh.',
    image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=600&q=80',
    displayOrder: 6
  },
  {
    name: 'Paithani Sarees',
    slug: 'paithani-sarees',
    description: 'Heritage Maharashtrian silk sarees characterized by borders of oblique square design and peacock pallu motifs.',
    image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80',
    displayOrder: 7
  },
  {
    name: 'Tussar Silk Sarees',
    slug: 'tussar-silk-sarees',
    description: 'Richly textured wild silk sarees with organic drape, handpainted artwork, and tribal prints.',
    image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=600&q=80',
    displayOrder: 8
  },
  {
    name: 'Georgette Sarees',
    slug: 'georgette-sarees',
    description: 'Flowy, lightweight georgette sarees adorned with Bandhani prints, sequins, and Gota Patti work.',
    image: 'https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=600&q=80',
    displayOrder: 11
  },
  {
    name: 'Net & Sequin Sarees',
    slug: 'net-sequin-sarees',
    description: 'Glamorous embroidered net sarees with sequins and heavy border embellishments for evening parties.',
    image: 'https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=600&q=80',
    displayOrder: 12
  },
  {
    name: 'Printed Sarees',
    slug: 'printed-sarees',
    description: 'Artistic Kalamkari, Ajrakh, and block printed sarees in silk and cotton fabrics.',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    displayOrder: 13
  }
];

const sync = async () => {
  await connectDB();

  let cottonCatId = null;

  for (const cat of newCategories) {
    const existing = await Category.findOne({ slug: cat.slug });
    if (!existing) {
      const created = await Category.create(cat);
      console.log(`Created Category: ${cat.name}`);
      if (cat.slug === 'cotton-sarees') cottonCatId = created._id;
    } else {
      console.log(`Category already exists: ${cat.name}`);
      if (cat.slug === 'cotton-sarees') cottonCatId = existing._id;
    }
  }

  if (cottonCatId) {
    // Re-assign product P201 / GS-CT-201 or any product named 'cotton' to Cotton Sarees category
    const result = await Product.updateMany(
      { $or: [{ name: /cotton/i }, { sku: /CT/i }] },
      { $set: { category: cottonCatId } }
    );
    console.log(`Updated ${result.modifiedCount} cotton product(s) to Cotton Sarees category.`);
  }

  process.exit(0);
};

sync().catch(err => {
  console.error(err);
  process.exit(1);
});
