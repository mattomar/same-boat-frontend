import React, { useState } from "react";
import { Box, Typography } from "@mui/material";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import ThreeDButton from "./startButton";
import { useNavigate } from "react-router-dom";
import { startSession } from "../utils/api";

const HeroSection = () => {
  const [clicked, setClicked] = useState(false);
  const [startTransition, setStartTransition] = useState(false);
  const navigate = useNavigate();

  const handleClick = async () => {
    const result = await startSession();
    if (!result) {
      console.error("Failed to start session.");
      return;
    }

    setClicked(true);
    setStartTransition(true);

    setTimeout(() => {
      navigate("/match");
    }, 2400);
  };

  return (
    <Box
      sx={{
        width: "100%",
        boxSizing: "border-box",
        marginTop: { xs: 0, md: "150px" },
        // 100px = height of the mobile navbar
        minHeight: { xs: "calc(100svh - 100px)", md: "auto" },
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "#ffffff",
        textAlign: "center",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: "100%",
          maxWidth: "1200px",
          boxSizing: "border-box",
          px: { xs: 2, sm: 4 },
          py: 2,
          overflow: "hidden",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <motion.div
          animate={clicked ? { x: "-120%", opacity: 0 } : { x: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          style={{
            width: "100%",
            maxWidth: 850,
            position: "relative",
            zIndex: 2,
            textAlign: "center",
            color: "white",
          }}
        >
          <Typography
            variant="h3"
            sx={{
              fontWeight: "bold",
              mb: 2,
              fontSize: { xs: 44, sm: 60, md: 80 },
              textShadow: "0 0 2px #fff, 0 0 4px #ccc",
            }}
          >
            Find Your{" "}
            <Box
              component="span"
              sx={{
                color: "#4fbc90",
                textShadow: `
                  0 0 4px rgba(79, 188, 144, 0.5),
                  0 0 10px rgba(79, 188, 144, 0.25)
                `,
              }}
            >
              People.
            </Box>
          </Typography>

          <Typography
            variant="h6"
            sx={{
              mb: 2,
              maxWidth: 650,
              mx: "auto",
              lineHeight: 1.5,
              fontWeight: 400,
            }}
          >
            Meet new people, make friends, and find your community.
          </Typography>

          <Typography
            variant="body1"
            sx={{
              fontSize: 16,
              lineHeight: 1.8,
              maxWidth: 600,
              mx: "auto",
              color: "rgba(255,255,255,0.85)",
            }}
          >
            Chat with strangers without an account, or sign up to create your
            profile, share posts, discover people, add friends, and build
            lasting connections.
          </Typography>
        </motion.div>

        {startTransition &&
          // Render on <body> so the circle can cover the navbar
          createPortal(
            <motion.div
              initial={{ clipPath: "circle(0% at 50% 50%)" }}
              animate={{ clipPath: "circle(150% at 50% 50%)" }}
              transition={{ delay: 0.8, duration: 1.5, ease: "easeInOut" }}
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                width: "100vw",
                height: "100dvh",
                zIndex: 2500, // covers the navbar too
                backgroundColor: "#0e0e2c",
              }}
            />,
            document.body,
          )}
      </Box>

      <Box
        sx={{
          mt: 1,
          display: "flex",
          justifyContent: "center",
          width: "100%",
        }}
      >
        <ThreeDButton onClick={handleClick} />
      </Box>
    </Box>
  );
};

export default HeroSection;
