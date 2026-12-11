import React, { useState, useEffect } from "react";
import {
  Box,
  Link,
  ClickAwayListener,
  Badge,
  Button,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  useMediaQuery,
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import { Link as RouterLink, useNavigate, useLocation } from "react-router-dom";

import UserSearch from "../components/userSearch";
import Logo from "../assets/logo.png";
import { getUnreadNotificationCount, getConversations } from "../utils/api";
import { logoutUser } from "../utils/auth";

const API_URL = "http://localhost:3079/api";

const navLinkStyle = {
  fontSize: "1rem",
  fontWeight: 500,
  color: "#fff",
  whiteSpace: "nowrap",
  textShadow: `
    0 0 2px rgba(255,255,255,0.8),
    0 0 6px rgba(255,255,255,0.45),
    0 0 12px rgba(255,255,255,0.2)
  `,
  transition: "all 0.25s ease",
  "&:hover": {
    color: "#baffd0",
    transform: "translateY(-1px)",
    textShadow: `
      0 0 3px #baffd0,
      0 0 8px rgba(79,188,144,0.8),
      0 0 16px rgba(79,188,144,0.5)
    `,
  },
};

function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [openSearch, setOpenSearch] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isMobile = useMediaQuery("(max-width: 899.95px)");

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem("token"));
  }, [location.pathname]);

  useEffect(() => {
    if (!isLoggedIn) {
      setIsAdmin(false);
      return;
    }

    let active = true;

    const checkAdmin = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(`${API_URL}/admin/overview`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (active) setIsAdmin(response.ok);
      } catch (err) {
        console.error("Failed to verify admin access:", err);
        if (active) setIsAdmin(false);
      }
    };

    checkAdmin();

    return () => {
      active = false;
    };
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) {
      setUnreadMessages(0);
      return;
    }

    let active = true;

    const fetchUnreadMessages = async () => {
      try {
        const conversations = await getConversations();
        const count = conversations.filter(
          (c) => (c.unreadCount || 0) > 0,
        ).length;

        if (active) setUnreadMessages(count);
      } catch (err) {
        console.error("Failed to fetch unread messages:", err);
      }
    };

    fetchUnreadMessages();
    window.addEventListener("dm:unread-updated", fetchUnreadMessages);

    const interval = setInterval(fetchUnreadMessages, 15000);

    return () => {
      active = false;
      window.removeEventListener("dm:unread-updated", fetchUnreadMessages);
      clearInterval(interval);
    };
  }, [isLoggedIn, location.pathname]);

  useEffect(() => {
    if (!isLoggedIn) {
      setUnreadNotifications(0);
      return;
    }

    let active = true;

    const fetchNotifications = async () => {
      try {
        const count = await getUnreadNotificationCount();
        if (active) setUnreadNotifications(count);
      } catch (err) {
        console.error("Failed to fetch notifications:", err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isLoggedIn, location.pathname]);

  useEffect(() => {
    const handleAuthLogout = () => {
      setIsLoggedIn(false);
      setIsAdmin(false);
      setUnreadNotifications(0);
      setUnreadMessages(0);
      setOpenSearch(false);
    };

    window.addEventListener("auth:logout", handleAuthLogout);

    return () => {
      window.removeEventListener("auth:logout", handleAuthLogout);
    };
  }, []);

  const handleLogout = () => {
    logoutUser();
  };

  const closeMenu = () => {
    setMobileMenuOpen(false);
    setOpenSearch(false);
  };

  const badgeStyle = {
    "& .MuiBadge-badge": {
      fontWeight: 700,
      fontSize: "0.7rem",
      minWidth: 18,
      height: 18,
      boxShadow: "0 0 8px rgba(255,80,100,0.65)",
    },
  };

  const glassButtonStyle = {
    color: "#fff",
    borderColor: "rgba(255,255,255,0.35)",
    textTransform: "none",
    borderRadius: 2,
    textShadow: "0 0 5px rgba(255,255,255,0.6)",
    boxShadow: "0 0 8px rgba(255,255,255,0.12)",
    transition: "all 0.25s ease",
    "&:hover": {
      borderColor: "#baffd0",
      color: "#baffd0",
      backgroundColor: "rgba(79,188,144,0.08)",
      boxShadow: "0 0 10px rgba(79,188,144,0.4)",
      textShadow: "0 0 8px rgba(79,188,144,0.8)",
    },
  };

  const searchFieldStyle = {
    "& input": { color: "#fff", backgroundColor: "#222" },
    "& input::placeholder": { color: "#aaa", opacity: 1 },
    "& label": { color: "#ccc" },
    "& .MuiOutlinedInput-root": {
      color: "#fff",
      backgroundColor: "#222",
      "& fieldset": { borderColor: "#666" },
      "&:hover fieldset": { borderColor: "#fff" },
      "&.Mui-focused fieldset": { borderColor: "#baffd0" },
    },
    "& .MuiTypography-root": {
      color: "#fff",
      textShadow: "0 0 5px rgba(255,255,255,0.4)",
    },
    "& a": { color: "#fff" },
    "& button": { color: "#fff" },
  };

  /* MOBILE: centered logo + side menu */
  if (isMobile) {
    const menuItems = [
      { label: "Home", path: "/" },
      ...(isLoggedIn
        ? [
            { label: "Community", path: "/community" },
            {
              label: "My Profile",
              path: `/profile/${localStorage.getItem("username")}`,
            },
            {
              label: "Notifications",
              path: "/notifications",
              count: unreadNotifications,
            },
            { label: "Messages", path: "/messages", count: unreadMessages },
            { label: "Settings", path: "/settings" },
            ...(isAdmin ? [{ label: "Admin", path: "/admin" }] : []),
          ]
        : [{ label: "Login", path: "/login" }]),
    ];

    return (
      <Box
        sx={{
          position: "relative",
          zIndex: 1100,
          width: "100%",
          boxSizing: "border-box",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          py: 1,
        }}
      >
        <IconButton
          aria-label="Open menu"
          onClick={() => setMobileMenuOpen(true)}
          sx={{ position: "absolute", left: 12, color: "#fff" }}
        >
          <Badge
            variant="dot"
            color="error"
            invisible={unreadNotifications + unreadMessages === 0}
          >
            <MenuIcon fontSize="large" />
          </Badge>
        </IconButton>

        <Box component={RouterLink} to="/" sx={{ display: "flex" }}>
          <Box
            component="img"
            src={Logo}
            alt="Same Boat"
            sx={{
              width: 150,
              height: 84,
              objectFit: "contain",
              filter: `
                drop-shadow(0 0 3px rgba(255,255,255,0.8))
                drop-shadow(0 0 9px rgba(255,255,255,0.55))
                drop-shadow(0 0 20px rgba(79,188,144,0.45))
              `,
            }}
          />
        </Box>

        <Drawer
          anchor="left"
          open={mobileMenuOpen}
          onClose={closeMenu}
          PaperProps={{
            sx: {
              width: 280,
              background: "rgba(15,15,30,0.98)",
              color: "#fff",
              p: 2,
            },
          }}
        >
          <IconButton
            aria-label="Close menu"
            onClick={closeMenu}
            sx={{ color: "#fff", alignSelf: "flex-end" }}
          >
            <CloseIcon />
          </IconButton>

          <List>
            {menuItems.map((item) => (
              <ListItem key={item.label} disablePadding>
                <ListItemButton
                  component={RouterLink}
                  to={item.path}
                  selected={location.pathname === item.path}
                  onClick={closeMenu}
                  sx={{ borderRadius: 2 }}
                >
                  <ListItemText primary={item.label} />
                  {item.count > 0 && (
                    <Badge
                      badgeContent={item.count}
                      color="error"
                      max={99}
                      sx={{ mr: 1.5 }}
                    />
                  )}
                </ListItemButton>
              </ListItem>
            ))}

            {isLoggedIn && (
              <>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => setOpenSearch((prev) => !prev)}
                    sx={{ borderRadius: 2 }}
                  >
                    <ListItemText primary="Search" />
                  </ListItemButton>
                </ListItem>

                {openSearch && (
                  <Box sx={{ p: 1, ...searchFieldStyle }}>
                    <UserSearch onClose={closeMenu} />
                  </Box>
                )}

                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => {
                      closeMenu();
                      handleLogout();
                    }}
                    sx={{ borderRadius: 2 }}
                  >
                    <ListItemText primary="Logout" />
                  </ListItemButton>
                </ListItem>
              </>
            )}
          </List>
        </Drawer>
      </Box>
    );
  }

  /* DESKTOP: glass navbar */
  return (
    <Box
      sx={{
        position: "relative",
        zIndex: 2000,
        width: "calc(100% - 40px)",
        maxWidth: "1500px",
        mx: "auto",
        mt: 2,
        px: 3,
        py: 0,
        boxSizing: "border-box",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
        alignItems: "center",
        gap: 2,
        background: "rgba(15, 15, 30, 0.32)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        border: "1px solid rgba(255,255,255,0.10)",
        borderRadius: "20px",
        boxShadow: `
          0 8px 32px rgba(0,0,0,0.12),
          0 0 12px rgba(255,255,255,0.06)
        `,
      }}
    >
      {/* LEFT NAVIGATION */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          flexWrap: "wrap",
          gap: 2.5,
          minWidth: 0,
        }}
      >
        <Link component={RouterLink} to="/" underline="none" sx={navLinkStyle}>
          Home
        </Link>

        {isLoggedIn && (
          <>
            <Link
              component={RouterLink}
              to="/community"
              underline="none"
              sx={navLinkStyle}
            >
              Community
            </Link>

            <Link
              component={RouterLink}
              to={`/profile/${localStorage.getItem("username")}`}
              underline="none"
              sx={navLinkStyle}
            >
              My Profile
            </Link>

            <ClickAwayListener onClickAway={() => setOpenSearch(false)}>
              <Box sx={{ position: "relative" }}>
                <Link
                  underline="none"
                  sx={{ ...navLinkStyle, cursor: "pointer" }}
                  onClick={() => setOpenSearch((prev) => !prev)}
                >
                  Search
                </Link>

                {openSearch && (
                  <Box
                    sx={{
                      position: "absolute",
                      top: "35px",
                      left: 0,
                      backgroundColor: "rgba(15,15,25,0.96)",
                      backdropFilter: "blur(16px)",
                      color: "#fff",
                      padding: 2,
                      border: "1px solid rgba(255,255,255,0.15)",
                      borderRadius: 2,
                      width: 300,
                      zIndex: 999,
                      boxShadow: "0 0 18px rgba(255,255,255,0.12)",
                      ...searchFieldStyle,
                    }}
                  >
                    <UserSearch onClose={() => setOpenSearch(false)} />
                  </Box>
                )}
              </Box>
            </ClickAwayListener>
          </>
        )}
      </Box>

      {/* CENTER LOGO */}
      <Box
        component={RouterLink}
        to="/"
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          textDecoration: "none",
        }}
      >
        <Box
          component="img"
          src={Logo}
          alt="Same Boat"
          sx={{
            width: 160,
            height: 90,
            objectFit: "contain",
            objectPosition: "center",
            display: "block",
            filter: `
              drop-shadow(0 0 3px rgba(255,255,255,0.8))
              drop-shadow(0 0 8px rgba(255,255,255,0.5))
              drop-shadow(0 0 16px rgba(255,255,255,0.25))
            `,
            transition: "transform 0.3s ease, filter 0.3s ease",
            "&:hover": {
              transform: "scale(1.04)",
              filter: `
                drop-shadow(0 0 4px rgba(255,255,255,0.9))
                drop-shadow(0 0 11px rgba(255,255,255,0.65))
                drop-shadow(0 0 22px rgba(79,188,144,0.45))
              `,
            },
          }}
        />
      </Box>

      {/* RIGHT NAVIGATION */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          flexWrap: "wrap",
          gap: 2.5,
          minWidth: 0,
        }}
      >
        {isLoggedIn && (
          <>
            <Link
              component={RouterLink}
              to="/notifications"
              underline="none"
              sx={navLinkStyle}
            >
              <Badge
                badgeContent={unreadNotifications}
                color="error"
                max={99}
                invisible={unreadNotifications === 0}
                sx={badgeStyle}
              >
                Notifications
              </Badge>
            </Link>

            <Link
              component={RouterLink}
              to="/messages"
              underline="none"
              sx={navLinkStyle}
            >
              <Badge
                badgeContent={unreadMessages}
                color="error"
                max={99}
                invisible={unreadMessages === 0}
                sx={badgeStyle}
              >
                Messages
              </Badge>
            </Link>

            <Link
              component={RouterLink}
              to="/settings"
              underline="none"
              sx={navLinkStyle}
            >
              Settings
            </Link>

            {isAdmin && (
              <Button
                variant="outlined"
                onClick={() => navigate("/admin")}
                sx={glassButtonStyle}
              >
                Admin
              </Button>
            )}

            <Link
              underline="none"
              sx={{ ...navLinkStyle, cursor: "pointer" }}
              onClick={handleLogout}
            >
              Logout
            </Link>
          </>
        )}

        {!isLoggedIn && (
          <Link
            component={RouterLink}
            to="/login"
            underline="none"
            sx={navLinkStyle}
          >
            Login
          </Link>
        )}
      </Box>
    </Box>
  );
}

export default Navbar;
