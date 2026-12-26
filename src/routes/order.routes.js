import express from "express";
import {
  placeOrder,
  placeOrderStrip ,
  verifyStripe,
  placeOrderRazorpay ,
  verifyRazorpay,
  allOrders,
  userOrders,
  updateStatus,
  approveAndCreateShipment,
} from "../controllers/orderController.js";
import adminAuth from "../middlewares/adminAuth.js";
import userAuth from "../middlewares/userAuth.js";
const orderRoutes = express.Router();

// Admin features
orderRoutes.get("/list", adminAuth, allOrders);
orderRoutes.post("/status", adminAuth, updateStatus);
orderRoutes.post("/approve-shipment", adminAuth, approveAndCreateShipment);
//Payment features

orderRoutes.post("/place", userAuth, placeOrder);
orderRoutes.post('/stripe',userAuth ,placeOrderStrip);
orderRoutes.post('/razorpay',userAuth ,placeOrderRazorpay);
// user features
orderRoutes.post("/userorders", userAuth, userOrders);

// verify payment
orderRoutes.post("/verifyStripe",userAuth, verifyStripe)
orderRoutes.post("/verifyRazorpay",userAuth, verifyRazorpay)

export default orderRoutes;
