import React, { useState } from "react";
import {
  Box,
  TextField,
  List,
  ListItem,
  Typography,
  Avatar,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

import { searchUsers } from "../utils/api";
import MessageButton from "./messageButton";

const UserSearch = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const navigate = useNavigate();

  const handleSearch = async (value) => {
    setQuery(value);

    if (!value.trim()) {
      setResults([]);
      return;
    }

    try {
      const data = await searchUsers(value);
      setResults(data);
    } catch (err) {
      console.error("Search error:", err);
      setResults([]);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 500, mx: "auto", mt: 4 }}>
      <TextField
        fullWidth
        placeholder="Search users..."
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
      />

      <List>
        {results.map((user) => (
          <ListItem
            key={user.id}
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 2,
              py: 1.5,
            }}
          >
            <Box
              onClick={() => navigate(`/profile/${user.id}`)}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                cursor: "pointer",
                minWidth: 0,
              }}
            >
              <Avatar src={user.avatarUrl || undefined}>
                {user.username?.charAt(0)?.toUpperCase()}
              </Avatar>

              <Box>
                <Typography fontWeight="bold" color="white">
                  {user.username}
                </Typography>
                <Typography variant="caption" color="gray">
                  View profile
                </Typography>
              </Box>
            </Box>

            <MessageButton userId={user.id} />
          </ListItem>
        ))}
      </List>
    </Box>
  );
};

export default UserSearch;
