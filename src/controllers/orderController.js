import crypto from "crypto";
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Stripe from "stripe";
import Razorpay from "razorpay";
import { createShipBhaiShipment } from "../services/shipBhai.service.js";
/* Global variables */
const origin = process.env.FRONTEND_URL;
const currency = "INR";
const deliveryCharge = 10;

/*  --- gateway initialize ---- */
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const razorpayInstance = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});
/**
 controller for Placing orders using COD Method
 @POST :/api/order/place
 */
const placeOrder = async (req, res) => {
  try {
    const { items, amount, address } = req.body;
    const userId = req.userId;

    // order create karo
    await orderModel.create({
      userId,
      items,
      amount,
      address,
      status: "Order Placed",
      paymentMethod: "COD",
      payment: false,
      date: Date.now(),
    });

    // cart clear karo order place hone ke baad
    await userModel.findByIdAndUpdate(userId, { cartData: {} });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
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
 controller for Placing orders using Stripe Method
 @POST :/api/order/stripe
 */
const placeOrderStrip = async (req, res) => {
  try {
    const { items, amount, address } = req.body;
    const userId = req.userId;

    const newOrder = await orderModel.create({
      userId,
      items,
      amount,
      address,
      status: "Order Placed",
      paymentMethod: "Stripe",
      payment: false,
      date: Date.now(),
    });

    const line_items = items.map((item) => ({
      price_data: {
        currency: currency,
        product_data: {
          name: item.name,
        },
        unit_amount: item.price * 100,
      },
      quantity: item.quantity,
    }));

    line_items.push({
      price_data: {
        currency: currency,
        product_data: {
          name: "Delivery Charge",
        },
        unit_amount: deliveryCharge * 100,
      },
      quantity: 1,
    });

    const session = await stripe.checkout.sessions.create({
      success_url: `${origin}/verify?success=true&orderId=${newOrder._id}`,
      cancel_url: `${origin}/verify?success=false&orderId=${newOrder._id}`,
      line_items,
      mode: "payment",
    });

    return res.status(201).json({
      success: true,
      session_url: session.url,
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
controller for verify stripePayment
@POST : /api/order/verifyStripe
  * */
const verifyStripe = async (req, res) => {
  const { orderId, success } = req.body;
  const userId = req.userId;
  try {
    if (success === "true") {
      await orderModel.findByIdAndUpdate(orderId, { payment: true });
      // cart clear karo order place hone ke baad
      await userModel.findByIdAndUpdate(userId, { cartData: {} });
      res.status(200).json({
        success: true,
      });
    } else {
      await orderModel.findByIdAndDelete(orderId);
      res.status(200).json({ success: false });
    }
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
  controller for Placing orders using Razorpay Method
  @POST :/api/order/razorpay
 */
const placeOrderRazorpay = async (req, res) => {
  try {
    const { items, amount, address } = req.body;
    const userId = req.userId;

    const newOrder = await orderModel.create({
      userId,
      items,
      amount,
      address,
      status: "Order Placed",
      paymentMethod: "Razorpay",
      payment: false,
      date: Date.now(),
    });

    const options = {
      amount: amount * 100,
      currency: currency,
      receipt: newOrder._id.toString(),
    };

    const order = await razorpayInstance.orders.create(options);

    return res.status(201).json({
      success: true,
      order,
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
  controller for verify Razorpay Payment
  @POST :/api/order/verifyRazorpay
 */
const verifyRazorpay = async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, signature } = req.body;
  const userId = req.userId;

  try {
    // signature verify ...
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpayOrderId + "|" + razorpayPaymentId)
      .digest("hex");

    if (generatedSignature === signature) {
      const order = await razorpayInstance.orders.fetch(razorpayOrderId);
      await orderModel.findByIdAndUpdate(order.receipt, { payment: true });
      await userModel.findByIdAndUpdate(userId, { cartData: {} });

      return res.status(200).json({ success: true });
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Payment verification failed" });
    }
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 controller for All Orders -- Admin Panel
 @GET :/api/order/list
 */
const allOrders = async (req, res) => {
  try {
    const orders = await orderModel.find({});
    return res.status(200).json({
      success: true,
      orders,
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
 controller for User Orders -- Frontend
 @POST :/api/order/userorders
 */
const userOrders = async (req, res) => {
  try {
    const userId = req.userId;
    const orders = await orderModel.find({ userId });
    return res.status(200).json({
      success: true,
      orders,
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
 controller for Update Order Status -- Admin Panel
 @POST :/api/order/status
 */
const updateStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;
    await orderModel.findByIdAndUpdate(orderId, { status });
    return res.status(200).json({
      success: true,
      message: "Status updated",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


/** Admin approves an order and creates its ShipBhai shipment. */
const approveAndCreateShipment = async (req, res) => {
  try {
    const { orderId, weightGrams } = req.body;
    if (!orderId || !Number.isFinite(Number(weightGrams)) || Number(weightGrams) <= 0) {
      return res.status(400).json({ success: false, message: "Valid orderId and parcel weight in grams are required." });
    }
    const order = await orderModel.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });
    if (order.shipment?.status === "created") {
      return res.status(409).json({ success: false, message: "Shipment already created for this order." });
    }
    const response = await createShipBhaiShipment(order, Number(weightGrams));
    const raw = JSON.stringify(response || {});
    const awb = response?.awb_number || response?.awb || response?.data?.awb_number || response?.data?.awb || null;
    const tracking = response?.tracking_url || response?.trackingUrl || response?.data?.tracking_url || null;
    const shipId = response?.order_id || response?.data?.order_id || String(order._id);
    order.shipment = { status: "created", weightGrams: Number(weightGrams), shipBhaiOrderId: String(shipId), awbNumber: awb ? String(awb) : null, trackingUrl: tracking, response, error: null, createdAt: new Date() };
    order.status = "Approved";
    await order.save();
    return res.status(200).json({ success: true, message: "Shipment created successfully.", order });
  } catch (error) {
    console.error("ShipBhai shipment error:", error?.response?.data || error.message);
    const { orderId, weightGrams } = req.body;
    if (orderId) await orderModel.findByIdAndUpdate(orderId, { shipment: { status: "failed", weightGrams: Number(weightGrams) || null, error: error?.response?.data?.message || error.message } }).catch(() => {});
    return res.status(502).json({ success: false, message: error?.response?.data?.message || error.message || "ShipBhai shipment creation failed." });
  }
};

export {
  approveAndCreateShipment,
  placeOrder,
  placeOrderStrip,
  verifyStripe,
  placeOrderRazorpay,
  verifyRazorpay,
  allOrders,
  userOrders,
  updateStatus,
};
