import api from "./client";

/**
 * Fetch aggregated Seller Dashboard data
 */
export async function getSellerDashboard() {
  const res = await api.get("/seller-dashboard");
  return res?.data || res || {};
}

