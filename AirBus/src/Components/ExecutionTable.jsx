import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Typography, TextField, Button, Paper, Table, TableBody,
  TableCell, TableHead, TableRow, Chip, MenuItem, Select,
  IconButton, Stack, InputAdornment, TablePagination, Tooltip, Divider, FormControl, InputLabel
} from '@mui/material';
import {
  Search, Edit, X, Save, Calendar, ShieldCheck, Download, Filter,Trash2
} from 'lucide-react';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import * as XLSX from 'xlsx';
import 'react-toastify/dist/ReactToastify.css';

const ExecutionTable = ({ rows, setRows, userRole }) => {  // --- States ---
  const [loading, setLoading] = useState(false);
  const [editingRowId, setEditingRowId] = useState(null);
  const [editCache, setEditCache] = useState({});
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // --- Advanced Filtering States ---
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [approvalFilter, setApprovalFilter] = useState('ALL');
  const [dateType, setDateType] = useState('startDate'); // startDate, expDelivery, actDelivery
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';
  const isSuperAdmin = userRole === 'SUPER_ADMIN';
  const isEndUser = userRole === 'END_USER';

  const apiUrl = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem('token');
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  // const fetchExecutions = useCallback(async () => {
  //   setLoading(true);
  //   try {
  //     const res = await axios.get(`${apiUrl}/execution/get`, { headers });
  //     setRows(res.data || []);
  //     console.log(res,"data");
      
  //   } catch (error) {
  //     toast.error("Failed to sync with database");
  //   } finally { setLoading(false); }
  // }, [apiUrl, headers]);

  // useEffect(() => { fetchExecutions(); }, [fetchExecutions, refreshTrigger]);

  // --- Search & Filter Logic (The Engine) ---
  const processedRows = useMemo(() => {
    return rows.filter(row => {
      const term = searchQuery.toLowerCase();
      // Multi-field Search
      const matchesSearch = !searchQuery || [
        row.name, row.email, row.adminName, row.siglum, 
        row.airbusResponsiblePerson, row.userStory, row.billingMonth
      ].some(field => field?.toLowerCase().includes(term));

      // Status & Approval Filters
      const matchesStatus = statusFilter === 'ALL' || row.status === statusFilter;
      const matchesApproval = approvalFilter === 'ALL' || row.accepter === approvalFilter;

      // Date Range Logic
      let matchesDate = true;
      if (fromDate || toDate) {
        const targetDateStr = row[dateType];
        if (!targetDateStr) {
          matchesDate = false;
        } else {
          const targetDate = new Date(targetDateStr).setHours(0,0,0,0);
          const start = fromDate ? new Date(fromDate).setHours(0,0,0,0) : null;
          const end = toDate ? new Date(toDate).setHours(0,0,0,0) : null;
          
          if (start && targetDate < start) matchesDate = false;
          if (end && targetDate > end) matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesApproval && matchesDate;
    });
  }, [rows, searchQuery, statusFilter, approvalFilter, fromDate, toDate, dateType]);

  // --- Excel Export ---
  const exportToExcel = () => {
    const data = processedRows.map((r, i) => ({
      "SR": i + 1,
      "Name": r.name,
      "Email": r.email,
      "Admin": r.adminName,
      "Siglum": r.siglum,
      "User Story": r.userStory,
      "Status": r.status,
      "Billing Month": r.billingMonth,
      "Start Date": r.startDate?.split('T')[0],
      "Exp Delivery": r.expDelivery?.split('T')[0],
      "Act Delivery": r.actDelivery?.split('T')[0],
      "OTD %": r.otd,
      "FTR %": r.ftr,
      "Approval": r.accepter,
      "Admin Comment": r.adminComment
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Executions");
    XLSX.writeFile(wb, `Execution_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleUpdate = async (rowId) => {
    const rowData = editCache[rowId];
    if (!rowData) return;
    try {
      const updatedFields = { ...rowData };
      updatedFields.ftr = Number(updatedFields.bugs) === 0 ? 100 : 0;
      if (updatedFields.expDelivery && updatedFields.actDelivery) {
        updatedFields.otd = new Date(updatedFields.actDelivery) <= new Date(updatedFields.expDelivery) ? 100 : 0;
      }

      const response = await axios.put(`${apiUrl}/execution/${rowId}`, updatedFields, { headers });
      setRows(prev => prev.map(r => r._id === rowId ? (response.data.execution || response.data) : r));
      setEditingRowId(null);
      toast.success("Saved!");
    } catch (err) { toast.error("Update failed"); }
  };


  const handleDelete = async (rowId) => {

  try {
    await axios.delete(`${apiUrl}/execution/${rowId}`, { headers });

    setRows(prev => prev.filter(r => r._id !== rowId));

    toast.success("Record deleted successfully");
  } catch (error) {
    console.error(error);
    toast.error(error.response?.data?.message || "Delete failed");
  }
};

  const startEdit = (row) => {
    if (isEndUser && row.accepter === 'Accepted') return toast.warning("Record Locked");
    setEditingRowId(row._id);
    setEditCache({ [row._id]: { ...row } });
  };

  const updateEditField = (field, value) => {
    setEditCache(prev => ({ [editingRowId]: { ...prev[editingRowId], [field]: value } }));
  };

const renderKPICard = (value, label) => (
  <Box sx={{ 
    display: 'inline-flex', // Keeps cards next to each other
    alignItems: 'center',
    gap: 0.5,               // Space between % and Label
    px: 1.2, py: 0.4,       // Tighter padding
    borderRadius: '6px', 
    whiteSpace: 'nowrap',   // Prevents text from breaking into 2 lines
    bgcolor: value === 100 ? '#f0fdf4' : '#fef2f2', 
    border: `1px solid ${value === 100 ? '#bbf7d0' : '#fecaca'}`,
  }}>
    <Typography sx={{ fontSize: '11px', fontWeight: 900, color: value === 100 ? '#166534' : '#991b1b' }}>
      {value}%
    </Typography>
    <Typography sx={{ fontSize: '10px', fontWeight: 700, color: value === 100 ? '#166534' : '#991b1b', opacity: 0.8 }}>
      {label}
    </Typography>
  </Box>
);

  return (
    <Box sx={{ mt: 3, pb: 5 }}>
      <ToastContainer position="bottom-right" theme="dark" />
      
      {/* Filtering Dashboard */}
      <Paper sx={{ p: 2, mb: 2, borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
            <TextField
              size="small" placeholder="Search stories, names, billing month..."
              value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search size={18}/></InputAdornment> }}
              sx={{ width: 400 }}
            />
            <Button variant="contained" startIcon={<Download size={18}/>} onClick={exportToExcel} sx={{ bgcolor: '#107c41', '&:hover': { bgcolor: '#0a5a30' } }}>
              Export Excel
            </Button>
          </Stack>

          <Divider />

          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Status</InputLabel>
              <Select value={statusFilter} label="Status" onChange={e => setStatusFilter(e.target.value)}>
                <MenuItem value="ALL">All Status</MenuItem>
                {['Yet to Start', 'In Progress', 'Done', 'Blocked'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Approval</InputLabel>
              <Select value={approvalFilter} label="Approval" onChange={e => setApprovalFilter(e.target.value)}>
                <MenuItem value="ALL">All Approvals</MenuItem>
                {['Pending', 'Accepted', 'Declined'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>

            <Stack direction="row" spacing={1} alignItems="center" sx={{ bgcolor: '#f8fafc', p: 1, borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <Select size="small" value={dateType} onChange={e => setDateType(e.target.value)} sx={{ width: 140, height: 32, fontSize: '0.75rem' }}>
                <MenuItem value="startDate">Start Date</MenuItem>
                <MenuItem value="expDelivery">Exp. Delivery</MenuItem>
                <MenuItem value="actDelivery">Act. Delivery</MenuItem>
              </Select>
              <input type="date" className="date-input" value={fromDate} onChange={e => setFromDate(e.target.value)} />
              <Typography variant="caption">to</Typography>
              <input type="date" className="date-input" value={toDate} onChange={e => setToDate(e.target.value)} />
              {(fromDate || toDate) && <IconButton size="small" onClick={() => {setFromDate(''); setToDate('');}}><X size={14}/></IconButton>}
            </Stack>
          </Stack>
        </Stack>
      </Paper>

      <Paper sx={{ borderRadius: '16px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 3000 }}>
<TableHead sx={{ bgcolor: '#f1f5f9' }}>
  <TableRow>
    <TableCell sx={{ fontWeight: 900, width: 50 }}>#</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 180 }}>NAME</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 120 }}>SIGLUM</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 200 }}>RESPONSIBLE PERSON</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 300 }}>USER STORY</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 140 }}>STATUS</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 100 }}>EST. SP</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 100  }}>ACT. SP</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 70  }}>BUGS</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 150 }}>BILLING MONTH</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 130 }}>START DATE</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 130 }}>EXP. DELIVERY</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 130 }}>ACT. DELIVERY</TableCell>
    <TableCell align="center" sx={{ fontWeight: 900, width: 160 }}>OTD / FTR</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 120 }}>APPROVAL</TableCell>
    <TableCell sx={{ fontWeight: 900, width: 150 }}>APPROVED DATE</TableCell> {/* New Field */}
    <TableCell sx={{ fontWeight: 900, width: 250 }}>ADMIN COMMENT</TableCell>
    <TableCell align="center" sx={{width:200, fontWeight: 900, position: 'sticky', right: 0, bgcolor: '#f1f5f9', zIndex: 10 }}>ACTIONS</TableCell>
  </TableRow>
</TableHead>
            <TableBody>
              {processedRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row, index) => {
                const isEditing = editingRowId === row._id;
                const currentData = isEditing ? editCache[row._id] : row;
                const isLocked = isEndUser && row.accepter === 'Accepted';

                return (
<TableRow key={row._id} hover sx={{ bgcolor: isEditing ? '#f0f7ff' : 'inherit' }}>
  {/* 1. Index */}
  <TableCell>{page * rowsPerPage + index + 1}</TableCell>
  
  {/* 2. Name */}
  <TableCell>
    <Typography variant="body2" fontWeight={700}>{row.name}</Typography>
    <Typography variant="caption" color="textSecondary">{row.email}</Typography>
  </TableCell>

  {/* 3. Siglum */}
  <TableCell>{row.siglum}</TableCell>

  {/* 4. Responsible Person */}
  <TableCell>{row.airbusResponsiblePerson}</TableCell>

  {/* 5. User Story */}
  <TableCell>
    {isEditing ? <TextField fullWidth size="small" value={currentData.userStory} onChange={e => updateEditField('userStory', e.target.value)} /> : row.userStory}
  </TableCell>

  {/* 6. Status */}
  <TableCell>
    {isEditing ? (
      <Select size="small" fullWidth value={currentData.status} onChange={e => updateEditField('status', e.target.value)}>
        {['Yet to Start', 'In Progress', 'Done', 'Blocked', 'On Hold'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
      </Select>
    ) : <Chip label={row.status} size="small" color={row.status === 'Done' ? 'success' : 'default'} />}
  </TableCell>

  {/* 7. Est SP, 8. Act SP, 9. Bugs */}
  <TableCell>{isEditing ? <TextField type="number" size="small" sx={{ width: 60 }} value={currentData.estSP} onChange={e => updateEditField('estSP', e.target.value)} /> : row.estSP}</TableCell>
  <TableCell>{isEditing ? <TextField type="number" size="small" sx={{ width: 60 }} value={currentData.actSP} onChange={e => updateEditField('actSP', e.target.value)} /> : row.actSP}</TableCell>
  <TableCell>{isEditing ? <TextField type="number" size="small" sx={{ width: 60 }} value={currentData.bugs} onChange={e => updateEditField('bugs', e.target.value)} /> : row.bugs}</TableCell>

  {/* 10. Billing Month */}
  <TableCell>
    {isEditing ? (
      <TextField size="small" value={currentData.billingMonth} onChange={e => updateEditField('billingMonth', e.target.value)} />
    ) : <Typography variant="body2" fontWeight={600}>{row.billingMonth}</Typography>}
  </TableCell>

  {/* 11. Start, 12. Exp, 13. Act Delivery Dates */}
  <TableCell>{isEditing ? <input type="date" className="date-input" value={currentData.startDate?.split('T')[0] || ''} onChange={e => updateEditField('startDate', e.target.value)} /> : row.startDate?.split('T')[0] || '-'}</TableCell>
  <TableCell>{isEditing ? <input type="date" className="date-input" value={currentData.expDelivery?.split('T')[0] || ''} onChange={e => updateEditField('expDelivery', e.target.value)} /> : row.expDelivery?.split('T')[0] || '-'}</TableCell>
  <TableCell>{isEditing ? <input type="date" className="date-input" value={currentData.actDelivery?.split('T')[0] || ''} onChange={e => updateEditField('actDelivery', e.target.value)} /> : row.actDelivery?.split('T')[0] || '-'}</TableCell>

  {/* 14. OTD/FTR */}
  <TableCell align="center">
    <Stack direction="row" spacing={1} justifyContent="center">
      {renderKPICard(row.otd, 'OTD')}
      {renderKPICard(row.ftr, 'FTR')}
    </Stack>
  </TableCell>

  {/* 15. Approval Status */}
  <TableCell>
    <Chip label={row.accepter} size="small" color={row.accepter === 'Accepted' ? 'success' : row.accepter === 'Declined' ? 'error' : 'warning'} />
  </TableCell>

  {/* 16. Approved Date (acceptedAt) */}
  <TableCell>
    <Typography variant="caption" fontWeight={600}>
      {row.acceptedAt ? row.acceptedAt.split('T')[0] : '—'}
    </Typography>
  </TableCell>

  {/* 17. Admin Comment */}
  <TableCell>
    {isEditing && isAdmin ? <TextField size="small" value={currentData.adminComment} onChange={e => updateEditField('adminComment', e.target.value)} /> : row.adminComment || '—'}
  </TableCell>

  {/* 18. Actions (Sticky) */}
  <TableCell align="center" sx={{ position: 'sticky', right: 0, bgcolor: isEditing ? '#f0f7ff' : '#fff', zIndex: 10, borderLeft: '1px solid #e2e8f0' }}>
    {isEditing ? (
      <Stack direction="row" spacing={0.5}>
        <IconButton size="small" color="primary" onClick={() => handleUpdate(row._id)}><Save size={18}/></IconButton>
        <IconButton size="small" color="error" onClick={() => setEditingRowId(null)}><X size={18}/></IconButton>
      </Stack>
    ) : (
<Stack direction="row" spacing={0.5} justifyContent="center" alignItems="center">
  <IconButton
    size="small"
    onClick={() => startEdit(row)}
    color="success"
    disabled={isLocked}
  >
    {isLocked ? <ShieldCheck size={18} color="#94a3b8" /> : <Edit size={18} />}
  </IconButton>

  {(isAdmin || isSuperAdmin) && (
    <IconButton
      size="small"
      color="error"
      onClick={() => handleDelete(row._id)}
    >
      <Trash2 size={18} />
    </IconButton>
  )}
</Stack>
    )}
  </TableCell>
</TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
        <TablePagination component="div" count={processedRows.length} rowsPerPage={rowsPerPage} page={page}
          onPageChange={(e, p) => setPage(p)} onRowsPerPageChange={e => setRowsPerPage(parseInt(e.target.value, 10))} />
      </Paper>

      <style>{`
        .date-input {
          padding: 4px 8px;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          font-size: 0.75rem;
          outline: none;
        }
        .date-input:focus { border-color: #3b82f6; }
      `}</style>
    </Box>
  );
};

export default ExecutionTable;