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

// Add product
productRoutes.post(
  "/add",
  adminAuth,
  upload.fields([
    { name: "image1", maxCount: 1 },
    { name: "image2", maxCount: 1 },
    { name: "image3", maxCount: 1 },
  ]),
  addProduct
);

// Remove product
productRoutes.post("/remove", adminAuth, removeProduct);

// Update product with images
productRoutes.patch(
  "/update/:id",
  adminAuth,
  upload.fields([
    { name: "image1", maxCount: 1 },
    { name: "image2", maxCount: 1 },
    { name: "image3", maxCount: 1 },
  ]),
  updateProduct
);

// Get single product
productRoutes.get("/single/:id", singleProduct);

// List products
productRoutes.get("/list", listProducts);

export default productRoutes;
