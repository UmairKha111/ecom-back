
import express from "express";
import {
  addProduct,
  listProducts,
  removeProduct,
  singleProduct,
  updateProduct,
} from "../controllers/productController.js";

import upload from "../middlewares/multer.js";
import adminAuth from "../middlewares/adminAuth.js";

const productRoutes = express.Router();

// Allowed product image fields (maximum 5)
const productImageFields = [
  { name: "image1", maxCount: 1 },
  { name: "image2", maxCount: 1 },
  { name: "image3", maxCount: 1 },
  { name: "image4", maxCount: 1 },
  { name: "image5", maxCount: 1 },
];

// Add product
productRoutes.post(
  "/add",
  adminAuth,
  upload.fields(productImageFields),
  addProduct
);

// Remove product
productRoutes.post("/remove", adminAuth, removeProduct);

// Update product with images
productRoutes.patch(
  "/update/:id",
  adminAuth,
  upload.fields(productImageFields),
  updateProduct
);

// Get single product
productRoutes.get("/single/:id", singleProduct);

// List products
productRoutes.get("/list", listProducts);

export default productRoutes;
