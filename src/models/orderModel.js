import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  items: { type: Array, required: true },
  amount: { type: Number, required: true },
  address: { type: Object, required: true },
  status: { type: String, required: true },
  paymentMethod: { type: String, required: true },
  payment: { type: Boolean, required: true, default: false },
  date: { type: Number, required: true },
  shipment: {
    status: { type: String, enum: ["pending", "created", "failed"], default: "pending" },
    weightGrams: { type: Number, default: null },
    shipBhaiOrderId: { type: String, default: null },
    awbNumber: { type: String, default: null },
    trackingUrl: { type: String, default: null },
    response: { type: mongoose.Schema.Types.Mixed, default: null },
    error: { type: String, default: null },
    createdAt: { type: Date, default: null }
  },
});

const orderModel =
  mongoose.models.order || mongoose.model("order", orderSchema);

export default orderModel;
