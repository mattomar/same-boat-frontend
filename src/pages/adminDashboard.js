import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Paper,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
} from "@mui/material";
import axios from "axios";

import API_URL from "../utils/serverUrl";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState(0);

  const token = localStorage.getItem("token");

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // OVERVIEW
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // USER MANAGEMENT
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [totalUsers, setTotalUsers] = useState(0);

  // BAN DIALOG
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [banReason, setBanReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  // REPORT MANAGEMENT
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");
  const [reportStatus, setReportStatus] = useState("pending");
  const [reportPage, setReportPage] = useState(0);
  const [totalReports, setTotalReports] = useState(0);

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reviewStatus, setReviewStatus] = useState("reviewed");
  const [resolutionNote, setResolutionNote] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState("");

  // MODERATION ACTIONS
  const [moderationAction, setModerationAction] = useState("");
  const [moderationLoading, setModerationLoading] = useState(false);
  const [moderationError, setModerationError] = useState("");

  // APPEAL MANAGEMENT
  const [appeals, setAppeals] = useState([]);
  const [appealsLoading, setAppealsLoading] = useState(false);
  const [appealsError, setAppealsError] = useState("");
  const [appealStatus, setAppealStatus] = useState("pending");

  const [appealDialogOpen, setAppealDialogOpen] = useState(false);
  const [selectedAppeal, setSelectedAppeal] = useState(null);
  const [appealDecision, setAppealDecision] = useState("accepted");
  const [appealResponse, setAppealResponse] = useState("");
  const [appealActionLoading, setAppealActionLoading] = useState(false);
  const [appealActionError, setAppealActionError] = useState("");

  // FETCH OVERVIEW
  const fetchOverview = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/overview`, authConfig);
      setOverview(response.data.overview);
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load admin dashboard.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // FETCH USERS
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError("");

    try {
      const response = await axios.get(`${API_URL}/api/admin/users`, {
        ...authConfig,
        params: {
          search,
          page: page + 1,
          limit: rowsPerPage,
        },
      });

      setUsers(response.data.users || []);
      setTotalUsers(
        response.data.pagination?.totalUsers ??
          response.data.pagination?.total ??
          0,
      );
    } catch (err) {
      setUsersError(err.response?.data?.error || "Failed to load users.");
    } finally {
      setUsersLoading(false);
    }
  }, [token, search, page, rowsPerPage]);

  useEffect(() => {
    if (activeTab !== 1) return;

    const timeout = setTimeout(fetchUsers, 350);
    return () => clearTimeout(timeout);
  }, [activeTab, fetchUsers]);

  // FETCH REPORTS
  const fetchReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError("");

    try {
      const response = await axios.get(`${API_URL}/api/admin/reports`, {
        ...authConfig,
        params: {
          status: reportStatus,
          page: reportPage + 1,
          limit: 20,
        },
      });

      setReports(response.data.reports || []);
      setTotalReports(
        response.data.pagination?.totalReports ??
          response.data.pagination?.total ??
          0,
      );
    } catch (err) {
      setReportsError(err.response?.data?.error || "Failed to load reports.");
    } finally {
      setReportsLoading(false);
    }
  }, [token, reportStatus, reportPage]);

  useEffect(() => {
    if (activeTab !== 2) return;
    fetchReports();
  }, [activeTab, fetchReports]);

  // FETCH APPEALS
  const fetchAppeals = useCallback(async () => {
    setAppealsLoading(true);
    setAppealsError("");

    try {
      const response = await axios.get(`${API_URL}/api/admin/appeals`, {
        ...authConfig,
        params: {
          status: appealStatus,
        },
      });

      // The backend returns the appeals array directly.
      setAppeals(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setAppealsError(err.response?.data?.error || "Failed to load appeals.");
    } finally {
      setAppealsLoading(false);
    }
  }, [token, appealStatus]);

  useEffect(() => {
    if (activeTab !== 3) return;
    fetchAppeals();
  }, [activeTab, fetchAppeals]);

  // OPEN BAN DIALOG
  const openBanDialog = (user) => {
    setSelectedUser(user);
    setBanReason("");
    setActionError("");
    setBanDialogOpen(true);
  };

  // BAN USER
  const handleBanUser = async () => {
    if (!selectedUser || !banReason.trim()) {
      setActionError("Please provide a reason for the ban.");
      return;
    }

    setActionLoading(true);
    setActionError("");

    try {
      await axios.patch(
        `${API_URL}/api/admin/users/${selectedUser.id}/ban`,
        { reason: banReason.trim() },
        authConfig,
      );

      setBanDialogOpen(false);
      setSelectedUser(null);
      setBanReason("");

      await fetchUsers();
      await fetchOverview();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to ban user.");
    } finally {
      setActionLoading(false);
    }
  };

  // UNBAN USER
  const handleUnbanUser = async (user) => {
    const confirmed = window.confirm(
      `Are you sure you want to unban @${user.username}?`,
    );

    if (!confirmed) return;

    setActionLoading(true);
    setUsersError("");

    try {
      await axios.patch(
        `${API_URL}/api/admin/users/${user.id}/unban`,
        {},
        authConfig,
      );

      await fetchUsers();
      await fetchOverview();
    } catch (err) {
      setUsersError(err.response?.data?.error || "Failed to unban user.");
    } finally {
      setActionLoading(false);
    }
  };

  // OPEN REPORT REVIEW DIALOG
  const openReviewDialog = (report) => {
    setSelectedReport(report);
    setReviewStatus("reviewed");
    setResolutionNote("");
    setReviewError("");
    setModerationAction("");
    setModerationError("");
    setReviewDialogOpen(true);
  };

  // REVIEW OR DISMISS REPORT
  const handleReviewReport = async () => {
    if (!selectedReport) return;

    if (!resolutionNote.trim()) {
      setReviewError("Please provide a resolution note.");
      return;
    }

    setReviewLoading(true);
    setReviewError("");

    try {
      await axios.patch(
        `${API_URL}/api/admin/reports/${selectedReport.id}/review`,
        {
          status: reviewStatus,
          resolutionNote: resolutionNote.trim(),
        },
        authConfig,
      );

      setReviewDialogOpen(false);
      setSelectedReport(null);

      await fetchReports();
      await fetchOverview();
    } catch (err) {
      setReviewError(err.response?.data?.error || "Failed to review report.");
    } finally {
      setReviewLoading(false);
    }
  };

  // EXECUTE MODERATION ACTION
  const handleModerationAction = async () => {
    if (!selectedReport || !moderationAction) {
      setModerationError("Please select a moderation action.");
      return;
    }

    if (!resolutionNote.trim()) {
      setModerationError("Please provide a resolution note.");
      return;
    }

    const actionDescription =
      moderationAction === "remove_content"
        ? "remove this reported content"
        : `ban @${selectedReport.reportedUser?.username || "this user"}`;

    const confirmed = window.confirm(
      `Are you sure you want to ${actionDescription}? This action will be recorded.`,
    );

    if (!confirmed) return;

    setModerationLoading(true);
    setModerationError("");

    try {
      await axios.patch(
        `${API_URL}/api/admin/reports/${selectedReport.id}/action`,
        {
          action: moderationAction,
          resolutionNote: resolutionNote.trim(),
        },
        authConfig,
      );

      setReviewDialogOpen(false);
      setSelectedReport(null);

      await fetchReports();
      await fetchOverview();
    } catch (err) {
      setModerationError(
        err.response?.data?.error || "Failed to execute moderation action.",
      );
    } finally {
      setModerationLoading(false);
    }
  };

  const selectModerationAction = (action) => {
    setModerationAction(action);
    setModerationError("");
  };

  // OPEN APPEAL DIALOG
  const openAppealDialog = (appeal) => {
    setSelectedAppeal(appeal);
    setAppealDecision("accepted");
    setAppealResponse("");
    setAppealActionError("");
    setAppealDialogOpen(true);
  };

  // REVIEW APPEAL
  const handleReviewAppeal = async () => {
    if (!selectedAppeal) return;

    if (!appealResponse.trim()) {
      setAppealActionError("Please provide an admin response.");
      return;
    }

    setAppealActionLoading(true);
    setAppealActionError("");

    try {
      await axios.patch(
        `${API_URL}/api/admin/appeals/${selectedAppeal.id}/review`,
        {
          status: appealDecision,
          adminResponse: appealResponse.trim(),
        },
        authConfig,
      );

      setAppealDialogOpen(false);
      setSelectedAppeal(null);

      await fetchAppeals();
    } catch (err) {
      setAppealActionError(
        err.response?.data?.error || "Failed to review appeal.",
      );
    } finally {
      setAppealActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        p: { xs: 2, md: 4 },
        maxWidth: 1400,
        mx: "auto",
        minHeight: "50vh",
        backgroundColor: "#0e0e2c",
        borderRadius: 3,
        p: { xs: 2, md: 4 },
        color: "white",
        "& .MuiTypography-root": {
          color: "inherit",
        },
        "& .MuiTypography-colorTextSecondary": {
          color: "rgba(255,255,255,0.6)",
        },
        "& .MuiPaper-root": {
          backgroundColor: "#171735",
          color: "white",
          borderColor: "rgba(255,255,255,0.12)",
        },
        "& .MuiTableCell-root": {
          color: "white",
          borderColor: "rgba(255,255,255,0.12)",
        },
        "& .MuiTableCell-head": {
          color: "#4fbc90",
          fontWeight: "bold",
        },
        "& .MuiInputBase-root": {
          color: "white",
        },
        "& .MuiInputLabel-root": {
          color: "rgba(255,255,255,0.65)",
        },
        "& .MuiOutlinedInput-notchedOutline": {
          borderColor: "rgba(255,255,255,0.25)",
        },
        "& .MuiTabs-indicator": {
          backgroundColor: "#4fbc90",
        },
        "& .MuiTab-root": {
          color: "rgba(255,255,255,0.65)",
        },
        "& .MuiTab-root.Mui-selected": {
          color: "#4fbc90",
        },
        "& .MuiTablePagination-root": {
          color: "white",
        },
        "& .MuiTablePagination-selectIcon": {
          color: "white",
        },
      }}
    >
      {" "}
      <Typography variant="h4" fontWeight="bold" sx={{ mb: 1 }}>
        Admin Dashboard
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Manage users, reports, appeals, and community moderation.
      </Typography>
      <Tabs
        value={activeTab}
        onChange={(event, newValue) => setActiveTab(newValue)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 4 }}
      >
        <Tab label="Overview" />
        <Tab label="Users" />
        <Tab label="Reports" />
        <Tab label="Appeals" />
      </Tabs>
      {/* OVERVIEW */}
      {activeTab === 0 && (
        <Box>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
            Platform Overview
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, 1fr)",
                md: "repeat(3, 1fr)",
              },
              gap: 2,
            }}
          >
            {[
              {
                label: "Total Users",
                value: overview?.totalUsers ?? 0,
              },
              {
                label: "Total Posts",
                value: overview?.totalPosts ?? 0,
              },
              {
                label: "Total Comments",
                value: overview?.totalComments ?? 0,
              },
            ].map((item) => (
              <Paper
                key={item.label}
                elevation={0}
                sx={{
                  p: 3,
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 3,
                }}
              >
                <Typography color="text.secondary" variant="body2">
                  {item.label}
                </Typography>

                <Typography variant="h4" fontWeight="bold" sx={{ mt: 1 }}>
                  {item.value}
                </Typography>
              </Paper>
            ))}
          </Box>
        </Box>
      )}
      {/* USERS */}
      {activeTab === 1 && (
        <Box>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
            User Management
          </Typography>

          <TextField
            fullWidth
            size="small"
            placeholder="Search by username or email..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            sx={{ mb: 3, maxWidth: 500 }}
          />

          {usersError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {usersError}
            </Alert>
          )}

          {usersLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Paper
              elevation={0}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Username</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Role</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Joined</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {users.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center">
                          No users found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      users.map((user) => (
                        <TableRow key={user.id} hover>
                          <TableCell>
                            <Typography fontWeight="medium">
                              @{user.username}
                            </Typography>

                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {user.firstName} {user.lastName}
                            </Typography>
                          </TableCell>

                          <TableCell>{user.email}</TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={user.role?.name || "user"}
                              color={
                                user.role?.name === "admin"
                                  ? "primary"
                                  : "default"
                              }
                            />
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={user.isBanned ? "Banned" : "Active"}
                              color={user.isBanned ? "error" : "success"}
                            />
                          </TableCell>

                          <TableCell>
                            {user.createdAt
                              ? new Date(user.createdAt).toLocaleDateString()
                              : "—"}
                          </TableCell>

                          <TableCell align="right">
                            {user.role?.name === "admin" ? (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                Admin account
                              </Typography>
                            ) : user.isBanned ? (
                              <Button
                                size="small"
                                variant="outlined"
                                color="success"
                                disabled={actionLoading}
                                onClick={() => handleUnbanUser(user)}
                              >
                                Unban
                              </Button>
                            ) : (
                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                disabled={actionLoading}
                                onClick={() => openBanDialog(user)}
                              >
                                Ban
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={totalUsers}
                page={page}
                onPageChange={(event, newPage) => setPage(newPage)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(event) => {
                  setRowsPerPage(parseInt(event.target.value, 10));
                  setPage(0);
                }}
                rowsPerPageOptions={[10, 20, 50]}
              />
            </Paper>
          )}
        </Box>
      )}
      {/* REPORTS */}
      {activeTab === 2 && (
        <Box>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
            Report Management
          </Typography>

          <TextField
            select
            size="small"
            label="Filter by status"
            value={reportStatus}
            onChange={(event) => {
              setReportStatus(event.target.value);
              setReportPage(0);
            }}
            sx={{ mb: 3, minWidth: 200 }}
          >
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="reviewed">Reviewed</MenuItem>
            <MenuItem value="actioned">Actioned</MenuItem>
            <MenuItem value="dismissed">Dismissed</MenuItem>
          </TextField>

          {reportsError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {reportsError}
            </Alert>
          )}

          {reportsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Paper
              elevation={0}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Reported User</TableCell>
                      <TableCell>Reported By</TableCell>
                      <TableCell>Target</TableCell>
                      <TableCell>Reason</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {reports.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center">
                          No reports found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      reports.map((report) => (
                        <TableRow key={report.id} hover>
                          <TableCell>
                            @{report.reportedUser?.username || "Unknown"}
                          </TableCell>

                          <TableCell>
                            @{report.reporter?.username || "Unknown"}
                          </TableCell>

                          <TableCell>
                            <Chip size="small" label={report.targetType} />
                            <Typography variant="caption" display="block">
                              ID: {report.targetId}
                            </Typography>
                          </TableCell>

                          <TableCell>{report.reason}</TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={report.status}
                              color={
                                report.status === "pending"
                                  ? "warning"
                                  : report.status === "actioned"
                                    ? "error"
                                    : report.status === "dismissed"
                                      ? "default"
                                      : "success"
                              }
                            />
                          </TableCell>

                          <TableCell align="right">
                            <Button
                              size="small"
                              variant={
                                report.status === "pending"
                                  ? "outlined"
                                  : "text"
                              }
                              onClick={() => openReviewDialog(report)}
                            >
                              {report.status === "pending" ? "Review" : "View"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={totalReports}
                page={reportPage}
                onPageChange={(event, newPage) => setReportPage(newPage)}
                rowsPerPage={20}
                rowsPerPageOptions={[20]}
              />
            </Paper>
          )}
        </Box>
      )}
      {/* APPEALS */}
      {activeTab === 3 && (
        <Box>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
            Moderation Appeals
          </Typography>

          <TextField
            select
            size="small"
            label="Filter by status"
            value={appealStatus}
            onChange={(event) => setAppealStatus(event.target.value)}
            sx={{ mb: 3, minWidth: 200 }}
          >
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="accepted">Accepted</MenuItem>
            <MenuItem value="rejected">Rejected</MenuItem>
          </TextField>

          {appealsError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {appealsError}
            </Alert>
          )}

          {appealsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Paper
              elevation={0}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell>Original Action</TableCell>
                      <TableCell>Appeal Explanation</TableCell>
                      <TableCell>Submitted</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {appeals.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center">
                          No appeals found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      appeals.map((appeal) => (
                        <TableRow key={appeal.id} hover>
                          <TableCell>
                            @{appeal.user?.username || "Unknown"}
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={
                                appeal.moderationAction?.action || "Unknown"
                              }
                            />
                          </TableCell>

                          <TableCell>
                            <Typography
                              variant="body2"
                              sx={{
                                maxWidth: 250,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {appeal.explanation}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            {appeal.createdAt
                              ? new Date(appeal.createdAt).toLocaleDateString()
                              : "—"}
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={appeal.status}
                              color={
                                appeal.status === "pending"
                                  ? "warning"
                                  : appeal.status === "accepted"
                                    ? "success"
                                    : "error"
                              }
                            />
                          </TableCell>

                          <TableCell align="right">
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => openAppealDialog(appeal)}
                            >
                              {appeal.status === "pending" ? "Review" : "View"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}
        </Box>
      )}
      {/* BAN USER DIALOG */}
      <Dialog
        open={banDialogOpen}
        onClose={() => {
          if (!actionLoading) setBanDialogOpen(false);
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Ban User</DialogTitle>

        <DialogContent>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            You are about to ban <strong>@{selectedUser?.username}</strong>.
            They will no longer be able to access their account.
          </Typography>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Reason for ban"
            placeholder="Explain why this user is being banned..."
            value={banReason}
            onChange={(event) => setBanReason(event.target.value)}
            disabled={actionLoading}
          />

          {actionError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {actionError}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setBanDialogOpen(false)}
            disabled={actionLoading}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleBanUser}
            disabled={actionLoading || !banReason.trim()}
          >
            {actionLoading ? "Banning..." : "Confirm Ban"}
          </Button>
        </DialogActions>
      </Dialog>
      {/* REPORT REVIEW AND MODERATION DIALOG */}
      <Dialog
        open={reviewDialogOpen}
        onClose={() => {
          if (!reviewLoading && !moderationLoading) {
            setReviewDialogOpen(false);
          }
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Report #{selectedReport?.id}</DialogTitle>

        <DialogContent>
          {selectedReport && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" color="text.secondary">
                Reported user
              </Typography>

              <Typography sx={{ mb: 2 }}>
                @{selectedReport.reportedUser?.username || "Unknown"}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Reported by
              </Typography>

              <Typography sx={{ mb: 2 }}>
                @{selectedReport.reporter?.username || "Unknown"}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Target
              </Typography>

              <Typography sx={{ mb: 2 }}>
                {selectedReport.targetType} #{selectedReport.targetId}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Reason
              </Typography>

              <Typography sx={{ mb: 2 }}>{selectedReport.reason}</Typography>

              <Typography variant="body2" color="text.secondary">
                Additional details
              </Typography>

              <Typography sx={{ mb: 2 }}>
                {selectedReport.details || "No additional details provided."}
              </Typography>

              {selectedReport.targetSnapshot && (
                <>
                  <Typography variant="body2" color="text.secondary">
                    Reported content snapshot
                  </Typography>

                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      mt: 1,
                      mb: 2,
                      maxHeight: 180,
                      overflow: "auto",
                    }}
                  >
                    <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>
                      {JSON.stringify(selectedReport.targetSnapshot, null, 2)}
                    </pre>
                  </Paper>
                </>
              )}
            </Box>
          )}

          {selectedReport?.status === "pending" ? (
            <>
              <Typography fontWeight="bold" sx={{ mb: 1 }}>
                Choose a moderation action
              </Typography>

              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                  mb: 2,
                }}
              >
                {(selectedReport?.targetType === "post" ||
                  selectedReport?.targetType === "comment") && (
                  <Button
                    fullWidth
                    variant={
                      moderationAction === "remove_content"
                        ? "contained"
                        : "outlined"
                    }
                    color="error"
                    onClick={() => selectModerationAction("remove_content")}
                    disabled={moderationLoading || reviewLoading}
                    sx={{
                      py: 1.5,
                      justifyContent: "flex-start",
                      borderWidth:
                        moderationAction === "remove_content" ? 2 : 1,
                    }}
                  >
                    {moderationAction === "remove_content" ? "✓ " : ""}
                    Remove reported content
                  </Button>
                )}

                <Button
                  fullWidth
                  variant={
                    moderationAction === "ban_user" ? "contained" : "outlined"
                  }
                  color="error"
                  onClick={() => selectModerationAction("ban_user")}
                  disabled={
                    !selectedReport?.reportedUser ||
                    moderationLoading ||
                    reviewLoading
                  }
                  sx={{
                    py: 1.5,
                    justifyContent: "flex-start",
                    borderWidth: moderationAction === "ban_user" ? 2 : 1,
                  }}
                >
                  {moderationAction === "ban_user" ? "✓ " : ""}
                  {selectedReport?.targetType === "user"
                    ? "Ban reported user"
                    : "Ban content author"}
                </Button>
              </Box>

              {!selectedReport?.reportedUser && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Reported user information is unavailable. Banning is disabled.
                </Alert>
              )}

              {moderationAction && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  {moderationAction === "remove_content"
                    ? "This will permanently remove the reported content. The report and its evidence snapshot will be preserved."
                    : "This will ban the reported user and prevent them from accessing their account."}
                </Alert>
              )}

              <Typography fontWeight="bold" sx={{ mb: 1 }}>
                Resolution note
              </Typography>

              <TextField
                fullWidth
                multiline
                minRows={3}
                placeholder="Explain your decision or moderation action..."
                value={resolutionNote}
                onChange={(event) => setResolutionNote(event.target.value)}
                disabled={moderationLoading || reviewLoading}
                sx={{ mb: 3 }}
              />

              {moderationError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {moderationError}
                </Alert>
              )}

              <Button
                fullWidth
                variant="contained"
                color="error"
                onClick={handleModerationAction}
                disabled={
                  !moderationAction ||
                  !resolutionNote.trim() ||
                  moderationLoading ||
                  reviewLoading
                }
                sx={{ mb: 3 }}
              >
                {moderationLoading
                  ? "Executing action..."
                  : "Execute Moderation Action"}
              </Button>

              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography fontWeight="bold" sx={{ mb: 2 }}>
                  Review without taking action
                </Typography>

                <TextField
                  select
                  fullWidth
                  label="Decision"
                  value={reviewStatus}
                  onChange={(event) => setReviewStatus(event.target.value)}
                  disabled={reviewLoading || moderationLoading}
                  sx={{ mb: 2 }}
                >
                  <MenuItem value="reviewed">
                    Reviewed — no action taken
                  </MenuItem>

                  <MenuItem value="dismissed">
                    Dismissed — no violation found
                  </MenuItem>
                </TextField>

                <Button
                  fullWidth
                  variant="outlined"
                  onClick={handleReviewReport}
                  disabled={
                    !resolutionNote.trim() || reviewLoading || moderationLoading
                  }
                >
                  {reviewLoading ? "Saving..." : "Save Review Decision"}
                </Button>

                {reviewError && (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    {reviewError}
                  </Alert>
                )}
              </Paper>
            </>
          ) : (
            <Alert severity="info">
              This report has already been processed.
              <Typography variant="body2" sx={{ mt: 1 }}>
                Status: {selectedReport?.status}
              </Typography>
              <Typography variant="body2">
                Resolution:{" "}
                {selectedReport?.resolutionNote || "No note provided."}
              </Typography>
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setReviewDialogOpen(false)}
            disabled={reviewLoading || moderationLoading}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
      {/* APPEAL REVIEW DIALOG */}
      <Dialog
        open={appealDialogOpen}
        onClose={() => {
          if (!appealActionLoading) {
            setAppealDialogOpen(false);
          }
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Appeal #{selectedAppeal?.id}</DialogTitle>

        <DialogContent>
          {selectedAppeal && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Appealing user
              </Typography>

              <Typography sx={{ mb: 2 }}>
                @{selectedAppeal.user?.username || "Unknown"}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Original moderation action
              </Typography>

              <Typography sx={{ mb: 2 }}>
                {selectedAppeal.moderationAction?.action || "Unknown"}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Original reason
              </Typography>

              <Typography sx={{ mb: 2 }}>
                {selectedAppeal.moderationAction?.reason ||
                  "No reason recorded."}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                User's explanation
              </Typography>

              <Paper variant="outlined" sx={{ p: 2, mt: 1, mb: 3 }}>
                {selectedAppeal.explanation}
              </Paper>

              {selectedAppeal.status === "pending" ? (
                <>
                  <Typography fontWeight="bold" sx={{ mb: 1 }}>
                    Your decision
                  </Typography>

                  <TextField
                    select
                    fullWidth
                    label="Decision"
                    value={appealDecision}
                    onChange={(event) => setAppealDecision(event.target.value)}
                    disabled={appealActionLoading}
                    sx={{ mb: 2 }}
                  >
                    <MenuItem value="accepted">Accept appeal</MenuItem>

                    <MenuItem value="rejected">Reject appeal</MenuItem>
                  </TextField>

                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    label="Admin response"
                    placeholder="Explain your decision to the user..."
                    value={appealResponse}
                    onChange={(event) => setAppealResponse(event.target.value)}
                    disabled={appealActionLoading}
                  />

                  {appealActionError && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                      {appealActionError}
                    </Alert>
                  )}
                </>
              ) : (
                <>
                  <Typography variant="body2" color="text.secondary">
                    Final decision
                  </Typography>

                  <Chip
                    label={selectedAppeal.status}
                    color={
                      selectedAppeal.status === "accepted" ? "success" : "error"
                    }
                    sx={{ my: 1 }}
                  />

                  <Typography variant="body2" color="text.secondary">
                    Admin response
                  </Typography>

                  <Typography sx={{ mt: 1 }}>
                    {selectedAppeal.adminResponse || "No response recorded."}
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    Reviewed by {selectedAppeal.reviewer?.username || "Admin"}
                  </Typography>
                </>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setAppealDialogOpen(false)}
            disabled={appealActionLoading}
          >
            Close
          </Button>

          {selectedAppeal?.status === "pending" && (
            <Button
              variant="contained"
              color={appealDecision === "accepted" ? "success" : "error"}
              onClick={handleReviewAppeal}
              disabled={appealActionLoading || !appealResponse.trim()}
            >
              {appealActionLoading
                ? "Submitting..."
                : `Confirm ${
                    appealDecision === "accepted" ? "Acceptance" : "Rejection"
                  }`}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminDashboard;
