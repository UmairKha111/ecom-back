
import axios from "axios";

const BASE_URL =
  process.env.SHIPBHAI_BASE_URL || "https://shipbhai.com/api/v1";

const getToken = async () => {
  const { data } = await axios.post(
    `${BASE_URL}/auth/login`,
    {
      email: process.env.SHIPBHAI_EMAIL,
      app_key: process.env.SHIPBHAI_APP_KEY,
      secret_key: process.env.SHIPBHAI_SECRET_KEY,
    },
    {
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      timeout: 20000,
    }
  );

  const token =
    data?.token ||
    data?.access_token ||
    data?.data?.token ||
    data?.data?.access_token;

  if (!token) {
    throw new Error(
      data?.message ||
        "ShipBhai login did not return an access token."
    );
  }

  return token;
};

export const createShipBhaiShipment = async (order, weightGrams) => {
  if (
    !process.env.SHIPBHAI_EMAIL ||
    !process.env.SHIPBHAI_APP_KEY ||
    !process.env.SHIPBHAI_SECRET_KEY
  ) {
    throw new Error(
      "ShipBhai credentials are missing in backend .env"
    );
  }

  const token = await getToken();

  const address = order.address || {};
  const items = Array.isArray(order.items) ? order.items : [];

  const totalQty = items.reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  );

  const totalPrice = items.reduce(
    (sum, item) =>
      sum +
      Number(item.price || 0) * Number(item.quantity || 1),
    0
  );

  const fullAddress = [
    address.street,
    address.address,
    address.addressLine2,
  ]
    .filter(Boolean)
    .join(", ");

  const customerName =
    address.name ||
    [address.firstName, address.lastName]
      .filter(Boolean)
      .join(" ") ||
    "Customer";

  const isCOD =
    String(order.paymentMethod || "COD").toLowerCase() === "cod";

  const payload = {
    orders: [
      {
        ship_order_id: String(order._id),
        name: customerName,
        shipment_name: customerName,
        shipment_phone: String(address.phone || ""),
        shipment_address: fullAddress,
        shipment_city: String(address.city || ""),
        shipment_state: String(address.state || ""),
        shipment_pincode: String(
          address.pinCode || address.zipcode || ""
        ),
        shipment_weight: Number(weightGrams),
        shipment_quantity: totalQty,
        payment_type: isCOD ? "cod" : "prepaid",
        cod_amount: isCOD ? Number(order.amount || 0) : 0,
        product_name:
          items.map((item) => item.name).filter(Boolean).join(", ") ||
          "Jewellery",
        product_description:
          items.map((item) => item.name).filter(Boolean).join(", ") ||
          "Jewellery order",
        product_quantity: totalQty,
        product_price: totalPrice,
        invoice_number: String(order._id),
        invoice_date: new Date(
          order.date || Date.now()
        )
          .toISOString()
          .slice(0, 10),
      },
    ],
  };

  try {
    const { data } = await axios.post(
      `${BASE_URL}/orders/bulk`,
      payload,
      {
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        timeout: 30000,
      }
    );

    console.log("ShipBhai shipment created successfully.");

    return data;
  } catch (error) {
    console.error(
      "SHIPBHAI FULL VALIDATION ERROR:",
      JSON.stringify(
        error.response?.data || {
          message: error.message,
        },
        null,
        2
      )
    );

    console.error(
      "SHIPBHAI HTTP STATUS:",
      error.response?.status
    );

    throw error;
  }
};
