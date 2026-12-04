import { disconnectDmSocket } from "./dmSocket";

export const logoutUser = () => {
  disconnectDmSocket();

  localStorage.removeItem("token");
  localStorage.removeItem("userId");

  window.dispatchEvent(new Event("auth:logout"));

  if (window.location.pathname !== "/") {
    window.location.replace("/");
  }
};
