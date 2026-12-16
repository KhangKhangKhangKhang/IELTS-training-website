import axios from "axios";
import Cookies from "js-cookie";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const API = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

const refreshClient = axios.create({ baseURL });
let refreshRequest;

export function refreshAccessToken() {
  const refreshToken = Cookies.get("refreshToken");
  if (!refreshToken) return Promise.resolve(null);
  if (!refreshRequest) {
    refreshRequest = refreshClient
      .post("/auth/reset-token", { token: refreshToken })
      .then(({ data }) => {
        const token = data?.data?.access_token;
        if (!token || Cookies.get("refreshToken") !== refreshToken) return null;
        Cookies.set("accessToken", token);
        return token;
      })
      .catch((error) => {
        if (
          [400, 401].includes(error.response?.status) &&
          Cookies.get("refreshToken") === refreshToken
        ) {
          Cookies.remove("accessToken");
          Cookies.remove("user");
          Cookies.remove("refreshToken");
        }
        throw error;
      })
      .finally(() => {
        refreshRequest = undefined;
      });
  }
  return refreshRequest;
}

API.interceptors.request.use((config) => {
  const token = Cookies.get("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (error.response?.status !== 401 || !config || config._retry || config.skipAuthRefresh) {
      throw error;
    }

    const refreshed = await refreshAccessToken().catch(() => null);
    if (!refreshed) throw error;
    config._retry = true;
    return API(config);
  },
);

export default API;
