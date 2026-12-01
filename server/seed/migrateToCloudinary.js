const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load environment variables from server/.env
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const cloudinary = require('../config/cloudinary');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Collection = require('../models/Collection');
const Banner = require('../models/Banner');

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.error('✗ MONGO_URI is missing in environment variables.');
    process.exit(1);
  }
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✓ MongoDB Atlas Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`✗ MongoDB Atlas connection error: ${error.message}`);
    process.exit(1);
  }
};

/**
 * Determine structured Cloudinary folder path based on local relative folder.
 * Structured Cloudinary Hierarchy:
 * - ganesh-sarees/banners
 * - ganesh-sarees/collections
 * - ganesh-sarees/categories
 * - ganesh-sarees/products
 * - ganesh-sarees/misc
 */
const getCloudinaryFolder = (relativeSubFolder) => {
  const normalized = relativeSubFolder.toLowerCase().trim();
  if (normalized.includes('banner')) return 'ganesh-sarees/banners';
  if (normalized.includes('collection')) return 'ganesh-sarees/collections';
  if (normalized.includes('category') || normalized.includes('categories')) return 'ganesh-sarees/categories';
  if (normalized.includes('product')) return 'ganesh-sarees/products';
  return 'ganesh-sarees/misc';
};

/**
 * Recursively find all files in a directory.
 */
const getAllFiles = (dirPath, arrayOfFiles = []) => {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
    } else {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
};

const runMigration = async () => {
  console.log('\n🚀 Starting Cloudinary Migration & Folder Structuring...\n');
  await connectDB();

  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    console.log('⚠️ No uploads folder found at:', uploadsDir);
    process.exit(0);
  }

  const allLocalFiles = getAllFiles(uploadsDir);
  console.log(`📁 Found ${allLocalFiles.length} local image files in server/uploads/`);

  // Map to store relative path -> Cloudinary result { url, publicId }
  const urlMap = {};
  const stats = {
    banners: 0,
    collections: 0,
    categories: 0,
    products: 0,
    misc: 0,
    failed: 0
  };

  // 1. Upload all local files to Cloudinary in structured folders
  for (const absolutePath of allLocalFiles) {
    // Relative path e.g. "/uploads/products/coverImage-123.jpg" or "\uploads\banners\bannerDesktop.jpg"
    const relativeFromRoot = path.relative(path.join(__dirname, '..'), absolutePath);
    // Normalize to forward slashes with leading slash e.g. "/uploads/products/coverImage-123.jpg"
    const relativeUrl = '/' + relativeFromRoot.split(path.sep).join('/');

    const subDirName = path.dirname(relativeFromRoot); // e.g. "uploads/products" or "uploads\banners"
    const targetFolder = getCloudinaryFolder(subDirName);

    // Extract filename without extension for public_id
    const parsedFile = path.parse(absolutePath);
    const cleanPublicId = parsedFile.name.replace(/[^\w-]/g, '_');

    console.log(`📤 Uploading: ${relativeUrl}  ->  Cloudinary Folder: [${targetFolder}]`);

    try {
      const uploadResult = await cloudinary.uploader.upload(absolutePath, {
        folder: targetFolder,
        public_id: cleanPublicId,
        overwrite: true,
        resource_type: 'image'
      });

      const cloudinaryData = {
        url: uploadResult.secure_url,
        publicId: uploadResult.public_id
      };

      urlMap[relativeUrl] = cloudinaryData;

      // Update folder stats
      if (targetFolder.includes('banners')) stats.banners++;
      else if (targetFolder.includes('collections')) stats.collections++;
      else if (targetFolder.includes('categories')) stats.categories++;
      else if (targetFolder.includes('products')) stats.products++;
      else stats.misc++;

      console.log(`   ✅ Success: ${uploadResult.secure_url}`);
    } catch (err) {
      console.error(`   ❌ Failed to upload ${relativeUrl}:`, err.message);
      stats.failed++;
    }
  }

  console.log('\n--- 🔄 Updating MongoDB Database References ---');

  // Helper to replace local url with Cloudinary object
  const resolveImage = (img) => {
    if (!img) return img;
    if (typeof img === 'string') {
      if (urlMap[img]) return urlMap[img];
    } else if (typeof img === 'object' && img.url) {
      if (urlMap[img.url]) return urlMap[img.url];
    }
    return img;
  };

  // 2. Update Banner models
  let updatedBanners = 0;
  const banners = await Banner.find({});
  for (const b of banners) {
    let modified = false;
    const newDesktop = resolveImage(b.desktopImage);
    const newMobile = resolveImage(b.mobileImage);

    if (newDesktop !== b.desktopImage) {
      b.desktopImage = newDesktop;
      modified = true;
    }
    if (newMobile !== b.mobileImage) {
      b.mobileImage = newMobile;
      modified = true;
    }

    if (modified) {
      await b.save();
      updatedBanners++;
    }
  }
  console.log(`✅ Updated ${updatedBanners} Banner document(s) in MongoDB.`);

  // 3. Update Collection models
  let updatedCollections = 0;
  const collections = await Collection.find({});
  for (const c of collections) {
    let modified = false;
    const newCover = resolveImage(c.coverImage);
    const newBanner = resolveImage(c.bannerImage);

    if (newCover !== c.coverImage) {
      c.coverImage = newCover;
      modified = true;
    }
    if (newBanner !== c.bannerImage) {
      c.bannerImage = newBanner;
      modified = true;
    }

    if (modified) {
      await c.save();
      updatedCollections++;
    }
  }
  console.log(`✅ Updated ${updatedCollections} Collection document(s) in MongoDB.`);

  // 4. Update Category models
  let updatedCategories = 0;
  const categories = await Category.find({});
  for (const cat of categories) {
    const newImage = resolveImage(cat.image);
    if (newImage !== cat.image) {
      cat.image = newImage;
      await cat.save();
      updatedCategories++;
    }
  }
  console.log(`✅ Updated ${updatedCategories} Category document(s) in MongoDB.`);

  // 5. Update Product models
  let updatedProducts = 0;
  const products = await Product.find({});
  for (const p of products) {
    let modified = false;

    // Cover Image
    const newCover = resolveImage(p.coverImage);
    if (newCover !== p.coverImage) {
      p.coverImage = newCover;
      modified = true;
    }

    // Gallery Images
    if (p.images && p.images.length > 0) {
      const newGallery = p.images.map(img => resolveImage(img));
      if (JSON.stringify(newGallery) !== JSON.stringify(p.images)) {
        p.images = newGallery;
        modified = true;
      }
    }

    // Variants
    if (p.variants && p.variants.length > 0) {
      for (const v of p.variants) {
        const vCover = resolveImage(v.coverImage);
        if (vCover !== v.coverImage) {
          v.coverImage = vCover;
          modified = true;
        }
        if (v.images && v.images.length > 0) {
          const vGallery = v.images.map(img => resolveImage(img));
          if (JSON.stringify(vGallery) !== JSON.stringify(v.images)) {
            v.images = vGallery;
            modified = true;
          }
        }
      }
    }

    if (modified) {
      await p.save();
      updatedProducts++;
    }
  }
  console.log(`✅ Updated ${updatedProducts} Product document(s) in MongoDB.`);

  console.log('\n==================================================');
  console.log('🎉 Cloudinary Upload & Migration Complete!');
  console.log('==================================================');
  console.log('Structured Cloudinary Folder Upload Breakdown:');
  console.log(` - ganesh-sarees/banners     : ${stats.banners} images`);
  console.log(` - ganesh-sarees/collections : ${stats.collections} images`);
  console.log(` - ganesh-sarees/categories  : ${stats.categories} images`);
  console.log(` - ganesh-sarees/products    : ${stats.products} images`);
  console.log(` - ganesh-sarees/misc        : ${stats.misc} images`);
  console.log(` - Failed Uploads            : ${stats.failed}`);
  console.log('==================================================\n');

  mongoose.connection.close();
  process.exit(0);
};

runMigration();
