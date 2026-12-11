import { useEffect } from "react";
import { useDispatch } from "react-redux";

import { fetchInitialAppData, resetAppData } from "../appDataSlice";

function AppDataInitializer() {
  const dispatch = useDispatch();

  useEffect(() => {
    const initialize = () => {
      if (localStorage.getItem("token")) {
        dispatch(fetchInitialAppData());
      } else {
        dispatch(resetAppData());
      }
    };

    initialize();

    const handleLogin = () => {
      dispatch(resetAppData());
      initialize();
    };

    const handleLogout = () => {
      dispatch(resetAppData());
    };

    window.addEventListener("auth:login", handleLogin);
    window.addEventListener("auth:logout", handleLogout);

    return () => {
      window.removeEventListener("auth:login", handleLogin);
      window.removeEventListener("auth:logout", handleLogout);
    };
  }, [dispatch]);

  return null;
}

export default AppDataInitializer;
