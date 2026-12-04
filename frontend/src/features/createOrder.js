import api from "../../utils/axios";

export const createOrder = async (payload) => {
  const { data } = await api.post("/api/billing/create-order", payload);
  return data;
};
