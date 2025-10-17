import axiosClient from "./axiosClient";

const productApi = {
  getAll: () => axiosClient.get("/products"),
  getFeaturedProducts: ()=> axiosClient.get("/products/featured"),
  getBySlug: (slug) => axiosClient.get(`/products/${slug}`),
};

export default productApi;
