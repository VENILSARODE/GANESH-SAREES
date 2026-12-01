# Ganesh Sarees - Full-Stack E-Commerce Platform

Ganesh Sarees is a premium, production-ready full-stack e-commerce application designed for an Indian saree store. It features a complete inventory management system, dynamic category/collection sorting, homepage banner slide controls, search filters, wishlist, cart, checkout, and custom payment integrations.

---

## Technical Stack
- **Frontend**: React.js (Vite), Tailwind CSS, Lucide icons, Axios, React Router.
- **Backend**: Node.js, Express.js REST APIs.
- **Database**: MongoDB & Mongoose.
- **Authentication**: JSON Web Tokens (JWT) & bcrypt.
- **Payment Gateway**: Razorpay (signature-verified checkout) & COD fallback.
- **File Uploads**: Multer local storage uploads, extensible to Cloudinary.

---

## Project Structure
```text
ganesh-sarees/
├── client/          # React Vite Frontend code
└── server/          # Node Express Backend code
```

---

## Quick Start Guide

### 1. Installation
Install project dependencies in both `client/` and `server/` directories:
```bash
# In root /ganesh-sarees
cd server
npm install

cd ../client
npm install
```

### 2. Configure MongoDB
Ensure MongoDB is running locally on port `27017` or obtain a MongoDB Atlas URI string.
Update the connection string in `server/.env`:
```env
MONGO_URI=mongodb://localhost:27017/ganesh-sarees
```

### 3. Environment Variables Setup
Create `.env` files in both directories based on the `.env.example` templates:

**Server `.env` (`server/.env`):**
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/ganesh-sarees
JWT_SECRET=supersecretganeshsareeskey12345
RAZORPAY_KEY_ID=rzp_test_placeholder_id
RAZORPAY_KEY_SECRET=placeholder_secret_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
CLIENT_URL=http://localhost:5173
SERVER_URL=http://localhost:5000
ADMIN_REGISTER_KEY=ganesh_sarees_admin_secret_key_123
```

**Client `.env` (`client/.env`):**
```env
VITE_RAZORPAY_KEY_ID=rzp_test_placeholder_id
```

### 4. Seed Database
Populate the database with 20 sample sarees, categories, collections, and banners:
```bash
cd server
npm run seed
```

### 5. Running the Application
Run both servers concurrently.

**Start Backend Server:**
```bash
cd server
npm start
```
*(Runs on http://localhost:5000)*

**Start Frontend Client:**
```bash
cd client
npm run dev
```
*(Runs on http://localhost:5173)*

---

## Operating Instructions

### 6. Create the First Admin Account
You can register an Admin account directly from the UI:
1. Navigate to `/register` in the browser.
2. Click **"Register as Store Admin"** checkmark box.
3. Supply Name, Email, Password, and the Admin Secret Registration Key (value of `ADMIN_REGISTER_KEY` from `.env`, default is `ganesh_sarees_admin_secret_key_123`).
4. Click Register. You will be automatically redirected to the **Admin Dashboard**.

Alternatively, seeding database creates a default admin: `admin@ganeshsarees.com` with password `adminpassword123`.

### 7. Add a New Product
1. Log in to the Admin Portal, click **Products** in the sidebar.
2. Click **"+ Add Saree"** button.
3. Fill out specifications (SKU, Product ID, Name, Fabric, Color, Prices).
4. Assign Category and appropriate Collections.
5. Click **"Publish Saree"** to save.

### 8. Upload / Change Product Images
- During Product creation or editing, use the **Saree Cover Image** and **Saree Gallery Images** file selectors.
- Uploaded files are saved locally under `server/uploads/products/` in development and serve dynamically.
- In Edit mode, click the `X` button on any saved gallery image to delete it.

### 9. Add Future Inventory
1. Click **Inventory** in the Admin Sidebar.
2. Find the product you want to update.
3. Enter the new stock count number in the input box.
4. Click **"Update"**. Stock values are verified at checkout.

### 10. Create a New Collection
1. Click **Collections** in the Sidebar.
2. Click **"+ Add Collection"**.
3. Set name, display order, upload cover and banner images.
4. Check products in list to link them, and save.

### 11. Update Homepage Banners
1. Click **Banners** in Sidebar.
2. Click **"+ Add Banner"** or click Edit on existing slide.
3. Upload Desktop & Mobile images, set heading texts, subtitle, and CTA redirection links (e.g. `/shop?category=banarasi-sarees`), then save.

### 12. Configure Razorpay Payments
1. Create a Razorpay account, navigate to **Settings &rarr; API Keys** in test mode.
2. Set your `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `server/.env`.
3. Set VITE_RAZORPAY_KEY_ID in `client/.env`.
4. Online payments will automatically use the active API configuration. If keys are missing, the UI falls back to simulated payment testing.

### 13. Configure Cloudinary
To host images on Cloudinary:
1. Set the env keys: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `server/.env`.
2. Un-comment the Cloudinary upload block inside `server/services/uploadService.js`.
3. Images will immediately upload to Cloudinary instead of local disk.

### 14. Deployment
- **Backend**: Can be deployed to Heroku, Render, AWS, or digital ocean. Ensure env variables are configured.
- **Frontend**: Can be built using `npm run build` and hosted on Vercel, Netlify, or AWS S3.
- **Database**: Use MongoDB Atlas cloud hosting database.
