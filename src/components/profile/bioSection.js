import { Typography } from "@mui/material";
import React from "react";


const BioSection = ({ bio }) => (
  <Typography variant="body2" mt={2} color="white" align="center">
    {bio || ""}
  </Typography>
);

export default BioSection;