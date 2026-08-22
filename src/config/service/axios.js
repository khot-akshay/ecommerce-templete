import axios from "axios";
import { server } from "../index";
import { toast } from "react-toastify";

const axiosInstance = axios.create({
  baseURL: `${server}`,
});

axiosInstance.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined" && !window.navigator.onLine) {
      toast.error("No internet connection. Please check your network.");
      return Promise.reject(new Error("Offline"));
    }
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => {

    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default axiosInstance;