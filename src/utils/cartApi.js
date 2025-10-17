import axiosClient from "./axiosClient";

const cartApi = {
  getCart: () => axiosClient.get("/carts"),
  addToCart: (id, quantity = 1) => axiosClient.post("/carts/add", { id, quantity }),
  updateQuantity: (id, quantity) => axiosClient.post("/carts/update", { id, quantity }),
  getCartSummary: () => axiosClient.get("/carts/summary"),
};

export default cartApi;
