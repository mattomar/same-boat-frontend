import React from 'react';
import { Button } from '@mui/material';

const ThreeDButton = ({ children = "Start Chatting", onClick }) => {
  return (
    <Button
      variant="contained"
      onClick={onClick}
      sx={{
        bgcolor: "#6200ea",
        color: "#fff",
        fontWeight: 600,
        fontSize: "1.25rem",
        padding: "12px 30px",
        borderRadius: "12px",
        textTransform: "none",
        boxShadow: "0 4px 10px rgba(98, 0, 234, 0.18)",
        transition: "transform 0.2s ease, box-shadow 0.2s ease",

        "&:hover": {
          bgcolor: "#3700b3",
          boxShadow: "0 6px 14px rgba(98, 0, 234, 0.22)",
          transform: "translateY(-2px)",
        },

        "&:active": {
          boxShadow: "0 2px 5px rgba(98, 0, 234, 0.15)",
          transform: "translateY(1px) scale(0.98)",
        },
        "&:focus-visible": {
          outline: "none",
          boxShadow: "0 0 10px 3px rgba(98, 0, 234, 0.8)",
        },
      }}
    >
      {children}
    </Button>
  );
};

export default ThreeDButton;