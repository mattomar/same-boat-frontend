import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthForm from "../components/authForm";
import {
  Container,
  Typography,
  CircularProgress,
  Box,
  Alert,
} from "@mui/material";
import { jwtDecode } from "jwt-decode";
import { logIn, getBanStatus } from "../utils/api";

const Login = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async (e, formData) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
const data = await logIn({
  ...formData,
  email: formData.email.trim().toLowerCase(),
});

localStorage.setItem("token", data.token);
localStorage.setItem("userId", data.user.id);
localStorage.setItem("username", data.user.username);

      // Tell SocketContext to reconnect with the new JWT.
      window.dispatchEvent(new Event("auth:login"));

      const status = await getBanStatus();

      navigate(status.banned ? "/banned" : "/");
    } catch (err) {
      setError(typeof err === "string" ? err : err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };
  const handleDemoLogin = () => {
    // These must match the account you create in your database.
    return {
      email: "demo@sameboat.app",
      password: "12345678",
    };
  };

  return (
    <Container maxWidth="sm">
      <Box mt={10}>
        <Typography variant="h4" align="center" gutterBottom color="#fff">
          Welcome Back
        </Typography>

        <AuthForm
          type="login"
          onSubmit={handleLogin}
          onDemoLogin={handleDemoLogin}
          disabled={loading}
          error={error}
        />

        {loading && (
          <Box display="flex" justifyContent="center" mt={2}>
            <CircularProgress />
          </Box>
        )}

        {error && (
          <Box mt={2}>
            <Alert severity="error">{error}</Alert>
          </Box>
        )}
      </Box>
    </Container>
  );
};

export default Login;
