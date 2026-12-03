
import axios from "axios";

const API = axios.create({
    baseURL: "https://clinic-appointment-backend-dakw.onrender.com/api",
    headers: {
        "Content-Type": "application/json"
    }
});

// Attach saved JWT token to protected API requests
API.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Handle expired or invalid login sessions
API.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
        }

        return Promise.reject(error);
    }
);

export default API;
