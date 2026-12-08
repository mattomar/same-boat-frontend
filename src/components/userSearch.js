import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  TextField,
  List,
  ListItem,
  Typography,
  Avatar,
  InputAdornment,
  IconButton,
  CircularProgress,
  Paper,
  ClickAwayListener,
  Portal,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import { useNavigate } from "react-router-dom";

import { searchUsers } from "../utils/api";
import MessageButton from "./messageButton";

const DEBOUNCE_MS = 300;

const UserSearch = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [open, setOpen] = useState(false);

  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
  });

  const navigate = useNavigate();

  const anchorRef = useRef(null);
  const latestRequest = useRef(0);

  // --------------------------------------------------
  // SEARCH USERS
  // --------------------------------------------------

  useEffect(() => {
    const trimmed = query.trim();

    if (!trimmed) {
      latestRequest.current += 1;
      setResults([]);
      setLoading(false);
      setError("");
      setSearched(false);
      return undefined;
    }

    setLoading(true);

    const timer = setTimeout(async () => {
      const requestId = ++latestRequest.current;

      try {
        const data = await searchUsers(trimmed);

        // Ignore responses from older searches.
        if (requestId !== latestRequest.current) return;

        setResults(Array.isArray(data) ? data : []);
        setError("");
      } catch (err) {
        if (requestId !== latestRequest.current) return;

        console.error("Search error:", err);

        setResults([]);
        setError("Could not search right now. Please try again.");
      } finally {
        if (requestId === latestRequest.current) {
          setLoading(false);
          setSearched(true);
        }
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query]);

  // --------------------------------------------------
  // DROPDOWN VISIBILITY
  // --------------------------------------------------

  const trimmedQuery = query.trim();

  const showEmpty =
    searched &&
    !loading &&
    !error &&
    results.length === 0 &&
    Boolean(trimmedQuery);

  const showDropdown =
    open &&
    Boolean(trimmedQuery) &&
    (loading || Boolean(error) || searched || results.length > 0);

  // --------------------------------------------------
  // DROPDOWN POSITION
  // --------------------------------------------------

  useEffect(() => {
    if (!showDropdown) return undefined;

    const updatePosition = () => {
      const rect = anchorRef.current?.getBoundingClientRect();

      if (!rect) return;

      setPosition({
        top: rect.bottom + 8,
        left: rect.left,
        width: rect.width,
      });
    };

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [showDropdown, results.length, loading]);

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  const clearSearch = () => {
    setQuery("");
    setOpen(false);
  };

  const openProfile = (username) => {
    setOpen(false);
    navigate(`/profile/${username}`);
  };

  const fullName = (user) =>
    [user.firstName, user.lastName].filter(Boolean).join(" ");

  // --------------------------------------------------
  // DROPDOWN STYLES
  // --------------------------------------------------

const popoverStyle = {
  position: "fixed",
  top: position.top,
  left: position.left,
  width: position.width,
  margin: 0,
  padding: 0,
  border: 0,
  background: "transparent",
  color: "inherit",
  overflow: "visible",
  maxWidth: "100vw",
  zIndex: 999999,
  display: showDropdown ? "block" : "none",
};

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box
        sx={{
          width: "100%",
          maxWidth: 500,
          mx: "auto",
          mt: 4,
        }}
      >
        {/* SEARCH INPUT */}

        <Box ref={anchorRef}>
          <TextField
            fullWidth
            placeholder="Search users..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            autoComplete="off"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: "#8a8aa8" }} />
                </InputAdornment>
              ),

              endAdornment: (
                <InputAdornment position="end">
                  {loading ? (
                    <CircularProgress size={18} sx={{ color: "#4fbc90" }} />
                  ) : (
                    query && (
                      <IconButton
                        size="small"
                        aria-label="Clear search"
                        onClick={clearSearch}
                        sx={{ color: "#8a8aa8" }}
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    )
                  )}
                </InputAdornment>
              ),

              sx: {
                bgcolor: "#1e1e3f",
                color: "#fff",
                borderRadius: 3,

                "& fieldset": {
                  borderColor: "rgba(79, 188, 144, 0.4)",
                },

                "&:hover fieldset": {
                  borderColor: "#4fbc90",
                },

                "&.Mui-focused fieldset": {
                  borderColor: "#4fbc90",
                },
              },
            }}
          />
        </Box>

        {/* FLOATING SEARCH RESULTS */}

        <Portal>
          <div style={popoverStyle}>
            <Paper
              elevation={0}
              sx={{
                maxHeight: 380,
                overflowY: "auto",
                p: 1,
                borderRadius: 3,
                bgcolor: "#1e1e3f",
                color: "#fff",
                border: "1px solid rgba(79, 188, 144, 0.45)",
                boxShadow: "0 16px 48px rgba(0, 0, 0, 0.55)",
              }}
            >
              {/* ERROR */}

              {error && (
                <Typography
                  variant="body2"
                  sx={{
                    color: "#ff8a80",
                    textAlign: "center",
                    py: 2,
                  }}
                >
                  {error}
                </Typography>
              )}

              {/* NO RESULTS */}

              {showEmpty && (
                <Typography
                  variant="body2"
                  sx={{
                    color: "#aaa",
                    textAlign: "center",
                    py: 2,
                  }}
                >
                  No users found for "{trimmedQuery}"
                </Typography>
              )}

              {/* LOADING */}

              {loading && results.length === 0 && !error && (
                <Typography
                  variant="body2"
                  sx={{
                    color: "#aaa",
                    textAlign: "center",
                    py: 2,
                  }}
                >
                  Searching...
                </Typography>
              )}

              {/* RESULTS */}

              {results.length > 0 && (
                <List disablePadding>
                  {results.map((user) => (
                    <ListItem
                      key={user.id}
                      onClick={() => openProfile(user.username)}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 2,
                        py: 1.2,
                        px: 1.5,
                        borderRadius: 2,
                        cursor: "pointer",
                        transition: "background-color 0.15s ease",

                        "&:hover": {
                          bgcolor: "rgba(79, 188, 144, 0.12)",
                        },
                      }}
                    >
                      {/* USER INFORMATION */}

                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.5,
                          minWidth: 0,
                        }}
                      >
                        <Avatar
                          src={user.avatarUrl || undefined}
                          sx={{
                            width: 42,
                            height: 42,
                            bgcolor: "#2c2c55",
                            color: "#fff",
                          }}
                        >
                          {user.username?.charAt(0)?.toUpperCase()}
                        </Avatar>

                        <Box sx={{ minWidth: 0 }}>
                          <Typography fontWeight="bold" color="white" noWrap>
                            {user.username}
                          </Typography>

                          <Typography
                            variant="caption"
                            sx={{ color: "#aaa" }}
                            noWrap
                          >
                            {fullName(user) || "View profile"}
                          </Typography>
                        </Box>
                      </Box>

                      {/* MESSAGE BUTTON */}

                      <Box
                        onClick={(event) => event.stopPropagation()}
                        sx={{ flexShrink: 0 }}
                      >
                        <MessageButton userId={user.id} />
                      </Box>
                    </ListItem>
                  ))}
                </List>
              )}
            </Paper>
          </div>
        </Portal>
      </Box>
    </ClickAwayListener>
  );
};

export default UserSearch;
