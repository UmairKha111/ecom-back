
import { v2 as cloudinary } from "cloudinary";
import productModel from "../models/productModel.js";

const MAX_IMAGES = 5;

/**
 * Get all uploaded product images from Multer
 */
const getUploadedImages = (files = {}) => {
  return [
    ...(files.image1 || []),
    ...(files.image2 || []),
    ...(files.image3 || []),
    ...(files.image4 || []),
    ...(files.image5 || []),
  ];
};

/**
 * Controller for add product
 * @POST : /api/product/add
 */
export const addProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      category,
      subCategory,
      sizes,
      bestseller,
    } = req.body;

    const images = getUploadedImages(req.files);

    if (images.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one product image",
      });
    }

    if (images.length > MAX_IMAGES) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${MAX_IMAGES} product images are allowed`,
      });
    }

    const imageUrls = await Promise.all(
      images.map(async (item) => {
        const result = await cloudinary.uploader.upload(item.path, {
          resource_type: "image",
        });

        return result.secure_url;
      })
    );

    const productData = {
      name,
      description,
      category,
      price: Number(price),
      subCategory,
      bestseller: bestseller === "true",
      sizes: JSON.parse(sizes),
      image: imageUrls,
      date: Date.now(),
    };

    const product = new productModel(productData);
    await product.save();

    return res.status(201).json({
      success: true,
      message: "Product added successfully",
      product,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Controller for list products
 * @GET : /api/product/list
 */
export const listProducts = async (req, res) => {
  try {
    const products = await productModel
      .find({})
      .select("name price image category subCategory bestseller sizes createdAt")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      products,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Controller for remove product
 * @POST : /api/product/remove
 */
export const removeProduct = async (req, res) => {
  try {
    const product = await productModel.findByIdAndDelete(req.body.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product removed successfully",
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Controller for update product
 * @PATCH : /api/product/update/:id
 */
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, subCategory, price, existingImages } = req.body;

    const product = await productModel.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Update text fields only when provided
    if (name !== undefined) product.name = name;
    if (category !== undefined) product.category = category;
    if (subCategory !== undefined) product.subCategory = subCategory;

    if (price !== undefined) {
      const numericPrice = Number(price);

      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid product price",
        });
      }

      product.price = numericPrice;
    }

    // Get newly uploaded images (image1 to image5)
    const newFiles = getUploadedImages(req.files);

    // Check whether frontend has sent existing images
    const imagesAreBeingUpdated = existingImages !== undefined;

    let retainedImages = Array.isArray(product.image)
      ? [...product.image]
      : [];

    if (imagesAreBeingUpdated) {
      let parsedImages;

      try {
        parsedImages = JSON.parse(existingImages);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid existing images data",
        });
      }

      if (!Array.isArray(parsedImages)) {
        return res.status(400).json({
          success: false,
          message: "Existing images must be an array",
        });
      }

      // Only allow URLs that already belong to this product
      const currentImages = new Set(product.image || []);

      if (
        parsedImages.some(
          (url) => typeof url !== "string" || !currentImages.has(url)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product image selected",
        });
      }

      // Remove duplicate URLs
      retainedImages = [...new Set(parsedImages)];
    }

    // Calculate final image count
    const finalImageCount = retainedImages.length + newFiles.length;

    if (imagesAreBeingUpdated || newFiles.length > 0) {
      if (finalImageCount === 0) {
        return res.status(400).json({
          success: false,
          message: "Please keep at least one product image",
        });
      }

      if (finalImageCount > MAX_IMAGES) {
        return res.status(400).json({
          success: false,
          message: `Maximum ${MAX_IMAGES} product images are allowed`,
        });
      }

      // Upload new images to Cloudinary after validation
      const uploadedImageUrls = await Promise.all(
        newFiles.map(async (file) => {
          const result = await cloudinary.uploader.upload(file.path, {
            resource_type: "image",
          });

          return result.secure_url;
        })
      );

      product.image = [...retainedImages, ...uploadedImageUrls];
    }

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Controller for single product info
 * @GET : /api/product/single/:id
 */
export const singleProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await productModel.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      product,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
