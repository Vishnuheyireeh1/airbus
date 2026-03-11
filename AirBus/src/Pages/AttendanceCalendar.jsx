import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Box, Typography, Grid, Paper, Select, MenuItem, Stack, 
  IconButton, Chip, Button, Table, TableBody, TableCell, 
  TableHead, TableRow, Divider, TextField, InputAdornment,
  Dialog, DialogTitle, DialogContent, DialogActions, Tooltip,
  TableContainer, TablePagination
} from '@mui/material';
import { 
  ChevronLeft, ChevronRight, Unlock, ArrowLeft, 
  User as UserIcon, Users as TeamIcon, Trash2, Search,
  TrendingUp, Download, Mail, ShieldCheck, UserCog
} from 'lucide-react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { toast, ToastContainer} from 'react-toastify';

const API_BASE = import.meta.env.VITE_API_URL + "/attendance";

const ATTENDANCE_CODES = {
  'WO': { val: 0.5, color: '#e0f2fe', text: '#0369a1' },
  'WH': { val: 0.5, color: '#e0f2fe', text: '#0369a1' },
  'WC': { val: 0.5, color: '#e0f2fe', text: '#0369a1' },
  'BC': { val: 0.5, color: '#f0fdf4', text: '#15803d' },
  'PB': { val: 0.5, color: '#f0fdf4', text: '#15803d' },
  'LC': { val: 0.5, color: '#f0fdf4', text: '#15803d' },
  'L': { val: -0.5, color: '#fee2e2', text: '#b91c1c' },
  'WX': { val: 0.5, color: '#ffedd5', text: '#9a3412' },
  'W3': { val: 0.375, color: '#ffedd5', text: '#9a3412' },
  'WQ': { val: 0.25, color: '#ffedd5', text: '#9a3412' },
  'W1': { val: 0.125, color: '#ffedd5', text: '#9a3412' },
  'PH': { val: 0, color: '#f1f5f9', text: '#475569' }
};

const AttendanceCalendar = () => {
  const [viewDate, setViewDate] = useState(new Date());
  const [attendanceData, setAttendanceData] = useState({});
  const [adminSummary, setAdminSummary] = useState([]);
  const [viewMode, setViewMode] = useState('PERSONAL'); 
  const [selectedUser, setSelectedUser] = useState(null); 
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [holidayDialog, setHolidayDialog] = useState({ open: false, day: null, label: "" });
  
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');
  const monthKey = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, '0')}`;

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isAdmin = user?.role === 'ADMIN';

  const fetchAttendance = useCallback(async () => {
    try {
      const targetId = selectedUser?.id || user?._id;
      const res = await axios.get(`${API_BASE}?userId=${targetId}&monthKey=${monthKey}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAttendanceData(res.data.days || {});
    } catch (err) { console.error("Fetch Error:", err); }
  }, [selectedUser, monthKey, token, user?._id]);

  const fetchAdminSummary = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/summary?monthKey=${monthKey}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdminSummary(res.data);
    } catch (err) { console.error("Summary Error:", err); }
  }, [monthKey, token]);

  useEffect(() => {
    if (viewMode === 'TEAM' && !selectedUser) {
      fetchAdminSummary();
    } else {
      fetchAttendance();
    }
  }, [viewMode, selectedUser, monthKey, fetchAttendance, fetchAdminSummary]);

  const handleShiftChange = async (dayNum, shift, value) => {
    const currentDay = attendanceData[dayNum] || { morning: '', evening: '' };
    const updatedDay = { ...currentDay, [shift]: value };
    setAttendanceData(prev => ({ ...prev, [dayNum]: updatedDay }));
    try {
      await axios.patch(`${API_BASE}/update-day`, {
        userId: selectedUser?.id || user?._id,
        monthKey, dayNum, morning: updatedDay.morning, evening: updatedDay.evening
      }, { headers: { Authorization: `Bearer ${token}` } });
    } catch (err) { 
        toast.error("Failed to update shift");
        fetchAttendance(); 
    }
  };

  const handleHolidaySubmit = async () => {
    if (!holidayDialog.label) return;
    try {
      await axios.post(`${API_BASE}/holiday`, { monthKey, dayNum: holidayDialog.day, label: holidayDialog.label }, { headers: { Authorization: `Bearer ${token}` } });
      setHolidayDialog({ open: false, day: null, label: "" });
      toast.success("Holiday applied successfully!");
      fetchAttendance();
    } catch (err) { toast.error("Failed to apply holiday"); }
  };

  const removeHoliday = async (dayNum) => {
    try {
      await axios.post(`${API_BASE}/holiday/remove`, { monthKey, dayNum }, { headers: { Authorization: `Bearer ${token}` } });
      toast.info("Holiday removed");
      fetchAttendance();
    } catch (err) { toast.error("Failed to remove holiday"); }
  };

  const exportToExcel = () => {
    const data = adminSummary.map(row => ({
      Employee: row.name,
      Role: row.role,
      Total_Score: row.totalMarks.toFixed(2),
      Month: monthKey
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Summary");
    XLSX.writeFile(workbook, `Attendance_Summary_${monthKey}.xlsx`);
  };

const filteredSummary = useMemo(() => {
  return adminSummary.filter(s => {
    // Search match (checks Name or Role string)
    const matchesSearch = 
      s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      s.role?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Role filter match (Dropdown selection)
    const matchesRole = roleFilter === "ALL" || s.role === roleFilter;

    return matchesSearch && matchesRole;
  });
}, [adminSummary, searchTerm, roleFilter]);


  const calculateTotalScore = () => {
    return Object.values(attendanceData).reduce((acc, d) => {
      return acc + (ATTENDANCE_CODES[d.morning]?.val || 0) + (ATTENDANCE_CODES[d.evening]?.val || 0);
    }, 0).toFixed(2);
  };

  const selectStyle = (val) => ({
    height: 28, fontSize: '11px', fontWeight: 700, borderRadius: '6px',
    backgroundColor: ATTENDANCE_CODES[val]?.color || '#fff',
    color: ATTENDANCE_CODES[val]?.text || '#64748b',
    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
    border: '1px solid #e2e8f0',
  });

  // --- TEAM SUMMARY VIEW ---
// --- TEAM SUMMARY VIEW UPDATE ---
if (viewMode === 'TEAM' && !selectedUser) {
  return (
<Box sx={{ 
      p: { xs: 1, sm: 2, md: 10 }, 
      maxWidth: 1600, 
      margin: 'auto', 
      width: '100%',
      minHeight: '100vh', // Ensures bg covers full screen
      bgcolor: '#f4f7fe'  // Your requested color
    }}>      <Grid container spacing={2} mb={4} alignItems="center">
        <Grid item xs={12} lg={6}>
          <Typography variant="h5" fontWeight={900} sx={{ fontSize: { xs: '1.5rem', md: '1.5rem' }, textAlign: { xs: 'center', lg: 'left' }, letterSpacing: '-1px' }}>
            Management Dashboard
          </Typography>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Stack direction="row" spacing={2} justifyContent={{ xs: 'center', lg: 'flex-end' }}>
            <Button startIcon={<Download size={18}/>} onClick={exportToExcel} variant="outlined" color="success" sx={{ borderRadius: '12px', fontWeight: 700 }}>Export to Excel</Button>
            <Button startIcon={<UserIcon size={18}/>} onClick={() => setViewMode('PERSONAL')} variant="contained" sx={{ borderRadius: '12px', fontWeight: 700, bgcolor: '#0f172a' }}>My Calendar</Button>
          </Stack>
        </Grid>
      </Grid>

      <Paper sx={{ borderRadius: { xs: '12px', md: '24px' }, border: '1px solid #e2e8f0', boxShadow: '0 10px 40px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid #f1f5f9', display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ width: { xs: '100%', md: 'auto' } }}>
            {/* Search Field */}
            <TextField
              placeholder="Search by name..."
              size="small"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{ width: { xs: '100%', md: 350 }, '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: '#f8fafc' } }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search size={18} /></InputAdornment> }}
            />

            {/* Role Filter Dropdown */}
            <Select
              size="small"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              sx={{ borderRadius: '12px', minWidth: 160, bgcolor: '#f8fafc' }}
            >
              <MenuItem value="ALL">All Roles</MenuItem>
              <MenuItem value="ADMIN">Admins Only</MenuItem>
              <MenuItem value="END_USER">End Users Only</MenuItem>
            </Select>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center">
             <IconButton onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}><ChevronLeft /></IconButton>
             <Typography fontWeight={900} sx={{ minWidth: 120, textAlign: 'center' }}>
                {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
             </Typography>
             <IconButton onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}><ChevronRight /></IconButton>
          </Stack>
        </Box>

        <TableContainer sx={{ maxHeight: 'calc(100vh - 300px)' }}>
          <Table stickyHeader sx={{ minWidth: 800 }}> 
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: '#f8fafc', fontWeight: 800, color: '#475569' } }}>
                <TableCell width={70}>S.No</TableCell>
                <TableCell>Employee Name</TableCell>
                <TableCell>System Designation</TableCell>
                <TableCell align="center">Attendance Score</TableCell>
                <TableCell align="right">Management</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredSummary.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row, index) => (
                <TableRow key={row.id} hover>
                  <TableCell sx={{ fontWeight: 700, color: '#94a3b8' }}>
                    {page * rowsPerPage + index + 1}
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Typography fontWeight={700} color="#1e293b">{row.name}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={row.role} 
                      size="small" 
                      sx={{ 
                        fontWeight: 800, 
                        bgcolor: row.role === 'ADMIN' ? '#eef2ff' : '#f1f5f9', 
                        color: row.role === 'ADMIN' ? '#4338ca' : '#475569',
                        borderRadius: '6px', fontSize: '11px' 
                      }} 
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Typography variant="h6" fontWeight={900} color={row.totalMarks > 0 ? "success.main" : "error.main"}>
                      {row.totalMarks.toFixed(2)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Button 
                      onClick={() => setSelectedUser({id: row.id, name: row.name})} 
                      variant="outlined" 
                      size="small" 
                      sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, px: 3 }}
                    >
                      Inspect Profile
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredSummary.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                    <Typography color="textSecondary" fontWeight={600}>No matches found for "{searchTerm}"</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          rowsPerPageOptions={[10, 25, 50]}
          component="div"
          count={filteredSummary.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
        />
      </Paper>
    </Box>
  );
}


  // --- INDIVIDUAL CALENDAR VIEW ---
  return (
<Box sx={{ 
      p: { xs: 1, sm: 2, md: 10 }, 
      maxWidth: '100vw', // Changed to full width
      minHeight: '100vh', // Ensures bg covers full screen
      margin: 'auto', 
      bgcolor: '#f4f7fe'  // Your requested color
    }}>              <ToastContainer position="bottom-right" theme="dark" />
      <Stack direction="row" justifyContent="space-between" mb={3} alignItems="center">
        <Stack direction="row" spacing={2} alignItems="center">
          {selectedUser ? (
            <Button startIcon={<ArrowLeft/>} onClick={() => setSelectedUser(null)} sx={{ fontWeight: 800 }}>Back to Team</Button>
          ) : (
            (isAdmin || isSuperAdmin) && <Button startIcon={<TeamIcon/>} onClick={() => setViewMode('TEAM')} variant="contained" sx={{ borderRadius: '10px', bgcolor: '#0f172a' }}>Team Dashboard</Button>
          )}
          <Typography variant="h5" fontWeight={900}>{selectedUser?.name || "My Attendance"}</Typography>
        </Stack>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ bgcolor: '#fff', p: 0.5, px: 2, borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <IconButton onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}><ChevronLeft size={20}/></IconButton>
          <Typography variant="body1" fontWeight={800} sx={{ minWidth: 100, textAlign: 'center' }}>{viewDate.toLocaleString('default', { month: 'short', year: 'numeric' })}</Typography>
          <IconButton onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}><ChevronRight size={20}/></IconButton>
          <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
          <Chip icon={<TrendingUp size={14} color="white"/>} label={calculateTotalScore()} sx={{ bgcolor: '#0f172a', color: '#fff', fontWeight: 900 }} />
        </Stack>
      </Stack>

      <Paper sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0' }}>
        <Grid container spacing={2}>
          {[...Array(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate())].map((_, i) => {
            const d = i + 1;
            const dayData = attendanceData[d] || { morning: '', evening: '' };
            
            // Get Weekday name (Mon, Tue, etc.)
            const dayDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), d);
            const weekDay = dayDate.toLocaleDateString('default', { weekday: 'short' });
            const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;

            return (
<Grid item xs={12} sm={6} md={3} lg={2} xl={1.71} key={d}>
  <Box sx={{ 
    p: { xs: 2, md: 1.5 }, // More padding on mobile for better touch
    borderRadius: '16px', 
    border: '1px solid', 
    borderColor: dayData.isHoliday ? '#d8b4fe' : '#f1f5f9', 
    bgcolor: dayData.isHoliday ? '#faf5ff' : '#fff',
                  transition: '0.2s',
                  '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }
                }}>
                  <Stack direction="row" justifyContent="space-between" mb={0.5} alignItems="center">
                    <Stack>
                      <Typography fontSize="10px" fontWeight={900} color={isWeekend ? "#ef4444" : "#64748b"} sx={{ textTransform: 'uppercase' }}>
                        {weekDay}
                      </Typography>
                      <Typography fontSize="14px" fontWeight={900}>{d}</Typography>
                    </Stack>
                    {isSuperAdmin && (
                      <IconButton size="small" onClick={() => dayData.isHoliday ? removeHoliday(d) : setHolidayDialog({ open: true, day: d, label: "" })}>
                        {dayData.isHoliday ? <Trash2 size={14} color="#ef4444"/> : <Unlock size={14}/>}
                      </IconButton>
                    )}
                  </Stack>
                  <Stack spacing={0.8}>
                    <Select value={dayData.morning || ""} disabled={dayData.isHoliday} onChange={e => handleShiftChange(d, 'morning', e.target.value)} sx={selectStyle(dayData.morning)}>
                      <MenuItem value="">-</MenuItem>
                      {Object.keys(ATTENDANCE_CODES).map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                    </Select>
                    <Select value={dayData.evening || ""} disabled={dayData.isHoliday} onChange={e => handleShiftChange(d, 'evening', e.target.value)} sx={selectStyle(dayData.evening)}>
                      <MenuItem value="">-</MenuItem>
                      {Object.keys(ATTENDANCE_CODES).map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                    </Select>
                  </Stack>
                  {dayData.isHoliday && <Typography sx={{ fontSize: '10px', fontWeight: 800, color: '#a855f7', mt: 1, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{dayData.holidayLabel}</Typography>}
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Paper>

      {/* DIALOGS */}
      <Dialog open={holidayDialog.open} onClose={() => setHolidayDialog({ ...holidayDialog, open: false })}>
        <DialogTitle sx={{ fontWeight: 900 }}>Set Global Holiday</DialogTitle>
        <DialogContent>
          <TextField fullWidth autoFocus label="Holiday Label" variant="filled" sx={{ mt: 2 }} value={holidayDialog.label} onChange={(e) => setHolidayDialog({ ...holidayDialog, label: e.target.value })} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setHolidayDialog({ open: false, day: null, label: "" })}>Cancel</Button>
          <Button onClick={handleHolidaySubmit} variant="contained">Apply</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AttendanceCalendar;