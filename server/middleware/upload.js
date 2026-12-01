const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist
const createFolderIfNotExist = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = 'uploads/';
    const fieldname = file.fieldname;

    if (
      fieldname === 'productImages' ||
      fieldname === 'coverImage' ||
      fieldname === 'images' ||
      fieldname.startsWith('variantCover_') ||
      fieldname.startsWith('variantImages_')
    ) {
      folder = 'uploads/products/';
    } else if (fieldname === 'collectionCover' || fieldname === 'collectionBanner') {
      folder = 'uploads/collections/';
    } else if (fieldname === 'bannerDesktop' || fieldname === 'bannerMobile') {
      folder = 'uploads/banners/';
    } else if (fieldname === 'categoryImage') {
      folder = 'uploads/categories/';
    }

    const fullPath = path.join(__dirname, '..', folder);
    createFolderIfNotExist(fullPath);
    cb(null, fullPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const filetypes = /jpeg|jpg|png|webp/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Images only (jpeg, jpg, png, webp)!'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter
});

module.exports = upload;
