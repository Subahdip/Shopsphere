
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { connectDB } from "./config/db.js";
import Product from "./models/Product.js";
import User from "./models/User.js";

const products = [
  {
    name: "Premium Wireless Headphones",
    slug: "premium-wireless-headphones",
    description: "Premium wireless headphones with immersive sound and comfortable ear cushions.",
    category: "Audio",
    price: 4999,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
    sizes: [],
    stock: 25,
    featured: true,
  },
  {
    name: "Flagship Smartphone",
    slug: "flagship-smartphone",
    description: "A powerful smartphone with an advanced camera and stunning display.",
    category: "Mobile",
    price: 24999,
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=85",
    sizes: [],
    stock: 20,
    featured: true,
  },
  {
    name: "Ultra Slim Laptop",
    slug: "ultra-slim-laptop",
    description: "A lightweight laptop designed for productivity and everyday performance.",
    category: "Laptop",
    price: 64999,
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=85",
    sizes: [],
    stock: 12,
    featured: true,
  },
  {
    name: "Mechanical Gaming Keyboard",
    slug: "mechanical-gaming-keyboard",
    description: "A responsive mechanical keyboard for gaming and productivity.",
    category: "Accessories",
    price: 2999,
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=85",
    sizes: [],
    stock: 30,
    featured: false,
  },
  {
    name: "Portable Bluetooth Speaker",
    slug: "portable-bluetooth-speaker",
    description: "A compact Bluetooth speaker with rich, balanced sound.",
    category: "Audio",
    price: 3499,
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85",
    sizes: [],
    stock: 18,
    featured: true,
  },
  {
    name: "Premium Smartwatch",
    slug: "premium-smartwatch",
    description: "A modern smartwatch with a sleek design and smart features.",
    category: "Accessories",
    price: 5999,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85",
    sizes: [],
    stock: 22,
    featured: false,
  },
];

try {
  await connectDB();

  // Insert or update demo products without deleting existing products.
  for (const product of products) {
    await Product.updateOne(
      { slug: product.slug },
      { $set: product },
      { upsert: true, runValidators: true }
    );
  }

  const email = (
    process.env.ADMIN_EMAIL || "admin@shopsphere.local"
  ).toLowerCase();

  const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";

  await User.updateOne(
    { email },
    {
      $set: {
        name: process.env.ADMIN_NAME || "ShopSphere Admin",
        password: await bcrypt.hash(password, 12),
        role: "admin",
      },
    },
    { upsert: true }
  );

  console.log(`Successfully seeded ${products.length} products.`);
  console.log(`Admin login: ${email}`);
} catch (err) {
  console.error("Seeding failed:", err);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

