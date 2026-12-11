const API_URL =
  process.env.NODE_ENV === "production"
    ? "https://same-boat-backend-production.up.railway.app"
    : "http://localhost:3079";

export default API_URL;
