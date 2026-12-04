import api from "../../utils/axios";

export const verifyPayment = async (payload) => {
  const { data } = await api.post("/api/billing/verify-payment", payload);
  return data;
};