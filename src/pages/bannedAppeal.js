import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Typography,
  Box,
  Alert,
  TextField,
  Button,
  CircularProgress,
} from "@mui/material";
import { getBanStatus, submitModerationAppeal } from "../utils/api";

const BannedAppeal = () => {
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    try {
      const data = await getBanStatus();

      if (!data.banned) {
        navigate("/");
        return;
      }

      setInfo(data);
    } catch (err) {
      setError(err.error || err.message || "Could not load ban details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, []);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      await submitModerationAppeal(info.moderationLogId, explanation);
      setExplanation("");
      await load();
    } catch (err) {
      setError(err.error || err.message || "Could not send appeal");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    navigate("/login");
  };

  if (loading && !info) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#0e0e2c",
        }}
      >
        <CircularProgress sx={{ color: "#4fbc90" }} />
      </Box>
    );
  }

  const appeal = info?.appeal;

  return (
    <Container
      maxWidth={false}
      sx={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        py: { xs: 4, sm: 8 },
        px: 2,
        backgroundColor: "#0e0e2c",
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 600,
          p: { xs: 3, sm: 4 },
          borderRadius: 4,
          backgroundColor: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.12)",
          boxShadow: "0 8px 30px rgba(0,0,0,0.3)",
          color: "white",
        }}
      >
        <Typography variant="h4" gutterBottom fontWeight={700}>
          Your account is banned
        </Typography>

        {info && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {info.reason
              ? `Reason: ${info.reason}`
              : "Your account has been banned by a moderator."}
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {appeal ? (
          <Box>
            <Alert
              severity={
                appeal.status === "pending"
                  ? "info"
                  : appeal.status === "accepted"
                    ? "success"
                    : "warning"
              }
            >
              {appeal.status === "pending" && "Your appeal is being reviewed."}

              {appeal.status === "accepted" &&
                "Your appeal was accepted. Your account ban has been lifted. Please log in again."}

              {appeal.status === "rejected" &&
                "Your appeal was reviewed and rejected."}
            </Alert>

            {appeal.adminResponse && (
              <Typography sx={{ mt: 2, color: "#c8c8e0" }}>
                <strong>Admin response:</strong> {appeal.adminResponse}
              </Typography>
            )}
          </Box>
        ) : (
          info?.moderationLogId && (
            <Box>
              <Typography sx={{ mb: 2, color: "#c8c8e0" }}>
                You can submit an appeal explaining why you believe this
                moderation action should be reviewed.
              </Typography>

              <TextField
                label="Why should this ban be reviewed?"
                multiline
                rows={5}
                fullWidth
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                helperText={`${explanation.length}/3000`}
                inputProps={{ maxLength: 3000 }}
                sx={{
                  "& .MuiInputLabel-root": { color: "#c8c8e0" },
                  "& .MuiInputLabel-root.Mui-focused": {
                    color: "#4fbc90",
                  },
                  "& .MuiOutlinedInput-root": {
                    color: "white",
                    backgroundColor: "rgba(0,0,0,0.2)",
                    "& fieldset": {
                      borderColor: "rgba(255,255,255,0.2)",
                    },
                    "&:hover fieldset": {
                      borderColor: "#4fbc90",
                    },
                    "&.Mui-focused fieldset": {
                      borderColor: "#4fbc90",
                    },
                  },
                  "& .MuiFormHelperText-root": {
                    color: "#aaa",
                  },
                }}
              />

              <Button
                variant="contained"
                fullWidth
                sx={{
                  mt: 2,
                  py: 1.3,
                  backgroundColor: "#4fbc90",
                  color: "#0e0e2c",
                  fontWeight: 700,
                  "&:hover": { backgroundColor: "#3fa87e" },
                }}
                disabled={loading || explanation.trim().length < 10}
                onClick={handleSubmit}
              >
                {loading ? "Submitting..." : "Submit appeal"}
              </Button>
            </Box>
          )
        )}

        <Button fullWidth sx={{ mt: 3, color: "#c8c8e0" }} onClick={logout}>
          Log out
        </Button>
      </Box>
    </Container>
  );
};

export default BannedAppeal;
