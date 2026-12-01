const mongoose = require('C:\\Users\\rloka\\.gemini\\antigravity\\scratch\\ganesh-sarees\\server\\node_modules\\mongoose');
const dotenv = require('C:\\Users\\rloka\\.gemini\\antigravity\\scratch\\ganesh-sarees\\server\\node_modules\\dotenv');

dotenv.config({ path: 'C:\\Users\\rloka\\.gemini\\antigravity\\scratch\\ganesh-sarees\\server\\.env' });
const Product = require('C:\\Users\\rloka\\.gemini\\antigravity\\scratch\\ganesh-sarees\\server\\models\\Product');

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const products = await Product.find({});
    
    console.log('Total Products in DB:', products.length);
    
    products.forEach(p => {
      const hasVars = p.variants && p.variants.length > 0;
      const qty = hasVars
        ? p.variants.reduce((acc, v) => v.isActive ? acc + v.stockQuantity : acc, 0)
        : p.stockQuantity;
        
      console.log(`Product: ${p.name} | SKU: ${p.sku} | qty: ${qty} | isActive: ${p.isActive}`);
    });

    mongoose.connection.close();
  } catch (err) {
    console.error(err);
    mongoose.connection.close();
  }
}

run();
