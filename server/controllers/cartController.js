const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

const getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id })
      .populate('items.product', 'name slug coverImage sellingPrice originalPrice stockQuantity isActive sku variants');

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    res.json({ success: true, cart });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const addToCart = async (req, res) => {
  const { productId, variantId, quantity = 1 } = req.body;

  try {
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    let itemPrice = product.sellingPrice;
    let colorName = '';
    let colorCode = '';
    let availableStock = product.stockQuantity;

    // If product has variants, require variantId
    if (product.variants && product.variants.length > 0) {
      if (!variantId) {
        return res.status(400).json({ success: false, message: 'Please select a color.' });
      }

      const variant = product.variants.id(variantId);
      if (!variant) {
        return res.status(404).json({ success: false, message: 'Selected color variant not found' });
      }

      itemPrice = variant.price || product.sellingPrice;
      colorName = variant.colorName;
      colorCode = variant.colorCode;
      availableStock = variant.stockQuantity;
    }

    if (availableStock < quantity) {
      return res.status(400).json({ success: false, message: `Only ${availableStock} items in stock.` });
    }

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    // Find index matching product AND variant
    const itemIndex = cart.items.findIndex(item => 
      item.product.toString() === productId && 
      (variantId ? (item.variantId && item.variantId.toString() === variantId.toString()) : !item.variantId)
    );

    if (itemIndex > -1) {
      const newQty = cart.items[itemIndex].quantity + Number(quantity);
      if (availableStock < newQty) {
        return res.status(400).json({ success: false, message: `Cannot add more. Max available stock is ${availableStock}.` });
      }
      cart.items[itemIndex].quantity = newQty;
      cart.items[itemIndex].price = itemPrice;
    } else {
      cart.items.push({
        product: productId,
        variantId: variantId ? new mongoose.Types.ObjectId(variantId) : undefined,
        colorName,
        colorCode,
        quantity: Number(quantity),
        price: itemPrice
      });
    }

    await cart.save();
    const updatedCart = await Cart.findOne({ user: req.user._id })
      .populate('items.product', 'name slug coverImage sellingPrice originalPrice stockQuantity isActive sku variants');

    res.json({ success: true, cart: updatedCart });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateCartItem = async (req, res) => {
  const { productId, variantId, quantity } = req.body;

  try {
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    let availableStock = product.stockQuantity;
    let itemPrice = product.sellingPrice;

    if (product.variants && product.variants.length > 0 && variantId) {
      const variant = product.variants.id(variantId);
      if (variant) {
        availableStock = variant.stockQuantity;
        itemPrice = variant.price || product.sellingPrice;
      }
    }

    if (availableStock < quantity) {
      return res.status(400).json({ success: false, message: `Only ${availableStock} items in stock.` });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    const itemIndex = cart.items.findIndex(item => 
      item.product.toString() === productId && 
      (variantId ? (item.variantId && item.variantId.toString() === variantId.toString()) : !item.variantId)
    );

    if (itemIndex > -1) {
      if (quantity <= 0) {
        cart.items.splice(itemIndex, 1);
      } else {
        cart.items[itemIndex].quantity = Number(quantity);
        cart.items[itemIndex].price = itemPrice;
      }
      await cart.save();
    } else {
      return res.status(404).json({ success: false, message: 'Item not found in cart' });
    }

    const updatedCart = await Cart.findOne({ user: req.user._id })
      .populate('items.product', 'name slug coverImage sellingPrice originalPrice stockQuantity isActive sku variants');

    res.json({ success: true, cart: updatedCart });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const removeFromCart = async (req, res) => {
  const { productId } = req.params;
  const { variantId } = req.query;

  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    cart.items = cart.items.filter(item => {
      const matchProd = item.product.toString() === productId;
      const matchVar = variantId ? (item.variantId && item.variantId.toString() === variantId.toString()) : !item.variantId;
      return !(matchProd && matchVar);
    });
    
    await cart.save();

    const updatedCart = await Cart.findOne({ user: req.user._id })
      .populate('items.product', 'name slug coverImage sellingPrice originalPrice stockQuantity isActive sku variants');

    res.json({ success: true, cart: updatedCart });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    res.json({ success: true, cart });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
};
