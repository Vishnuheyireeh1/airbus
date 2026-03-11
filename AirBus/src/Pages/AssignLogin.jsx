import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Typography, TextField, Button, Paper, Table, TableBody,
  TableCell, TableHead, TableRow, Chip, MenuItem, Select,
  IconButton, Modal, Fade, Stack, Divider, InputAdornment, 
  TablePagination, FormControl, InputLabel, TableSortLabel
} from '@mui/material';
import {
  Trash2, AlertTriangle, Save, Search, Edit, X, Download, UserPlus
} from 'lucide-react';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import * as XLSX from 'xlsx'; // Import for Excel Export
import 'react-toastify/dist/ReactToastify.css';
import AddUserForm from '../Components/AddUserForm';

const AssignLogin = () => {
  // --- States ---
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, userId: null });
  const [roleModal, setRoleModal] = useState({ open: false, user: null, targetRole: '' });
  const [newParentAdmin, setNewParentAdmin] = useState('');
  
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editCache, setEditCache] = useState({});
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

  const apiUrl = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem('token');
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  // --- API Actions ---
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${apiUrl}/users`, { headers });
      if (res.data?.users) setUsers(res.data.users);
      console.log(res,"data");
      
    } catch (err) {
      toast.error("Failed to load directory");
    } finally { setLoading(false); }
  }, [apiUrl, headers]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // --- Search & Filter Logic (Comprehensive) ---
  const processedUsers = useMemo(() => {
    let filtered = users.filter(u => u.role !== 'SUPER_ADMIN');

    if (searchQuery) {
      const term = searchQuery.toLowerCase();
      filtered = filtered.filter(u => {
        const adminName = users.find(a => a._id === u.adminId)?.name || '';
        return (
          u.name?.toLowerCase().includes(term) ||
          u.email?.toLowerCase().includes(term) ||
          u.airbusEmail?.toLowerCase().includes(term) ||
          u.sopraSteriaEmail?.toLowerCase().includes(term) ||
          u.airbusId?.toLowerCase().includes(term) ||
          u.siglum?.toLowerCase().includes(term) ||
          u.employmentNo?.toLowerCase().includes(term) ||
          u.airbusResponsiblePerson?.toLowerCase().includes(term) ||
          u.jobRole?.toLowerCase().includes(term) ||
          u.primarySkill?.toLowerCase().includes(term) ||
          u.secondarySkill?.toLowerCase().includes(term) ||
          adminName.toLowerCase().includes(term)
        );
      });
    }

    if (roleFilter !== 'ALL') filtered = filtered.filter(u => u.role === roleFilter);
    if (statusFilter !== 'ALL') filtered = filtered.filter(u => (u.workingStatus || 'Active') === statusFilter);

    return filtered.sort((a, b) => {
      const aVal = a[sortConfig.key] || '';
      const bVal = b[sortConfig.key] || '';
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [users, searchQuery, roleFilter, statusFilter, sortConfig]);

  const adminList = useMemo(() => users.filter(u => u.role === 'ADMIN'), [users]);

  // --- Excel Export ---
  const exportToExcel = () => {
    const exportData = processedUsers.map((u, index) => ({
      "SR No": index + 1,
      "Name": u.name,
      "Status": u.workingStatus || 'Active',
      "Login Email": u.email,
      "Airbus Email": u.airbusEmail,
      "Sopra Email": u.sopraSteriaEmail,
      "Role": u.role,
      "Admin": adminList.find(a => a._id === u.adminId)?.name || 'N/A',
      "Airbus ID": u.airbusId,
      "Siglum": u.siglum,
      "Emp No": u.employmentNo,
      "Responsible": u.airbusResponsiblePerson,
      "Job Role": u.jobRole,
      "Primary Skill": u.primarySkill,
      "Secondary Skill": u.secondarySkill,
      "Airbus Join Date": u.airbusJoiningDate ? u.airbusJoiningDate.split('T')[0] : '',
      "Sopra Join Date": u.sopraJoiningDate ? u.sopraJoiningDate.split('T')[0] : '',
      "Account Status": u.status || 'Active'
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Users");
    XLSX.writeFile(wb, `User_Directory_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success("Excel file generated!");
  };

  // --- Handlers ---
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const startEdit = (user) => {
    setEditingUserId(user._id);
    setEditCache(prev => ({ ...prev, [user._id]: { ...user } }));
  };

  const updateEditField = (field, value) => {
    setEditCache(prev => ({ ...prev, [editingUserId]: { ...prev[editingUserId], [field]: value } }));
  };

  const handleUpdate = async (userId) => {
    try {
const updatedData = editCache[userId];

const res = await axios.patch(
  `${apiUrl}/users/update/${userId}`,
  updatedData,
  { headers }
);

if (updatedData.adminId !== undefined) {
  await axios.patch(`${apiUrl}/users/update-parent-admin`, {
    userId,
    newAdminId: updatedData.adminId
  }, { headers });
}
      setUsers(prev => prev.map(u => u._id === userId ? res.data.user : u));
      setEditingUserId(null);
      toast.success("Fields updated!");
    } catch (err) { toast.error("Update failed"); }
  };

  const initiateRoleToggle = (user) => {
    const targetRole = user.role === 'ADMIN' ? 'END_USER' : 'ADMIN';
    if (targetRole === 'END_USER') {
      setRoleModal({ open: true, user, targetRole });
    } else {
      executeRoleChange(user._id, targetRole);
    }
  };

const executeRoleChange = async (userId, newRole, adminId = null) => {
  try {
    await axios.patch(`${apiUrl}/users/change-role/${userId}`, {
      newRole
    }, { headers });

    // 🔥 FIXED: When becoming ADMIN, set adminId to SELF (userId)
    if (newRole === "ADMIN") {
      await axios.patch(`${apiUrl}/users/update-parent-admin`, {
        userId,
        newAdminId: userId  // ← SELF as admin, NOT null!
      }, { headers });
    }

    if (adminId && newRole === "END_USER") {
      await axios.patch(`${apiUrl}/users/update-parent-admin`, {
        userId,
        newAdminId: adminId
      }, { headers });
    }

    fetchUsers();
    toast.info(`Role updated to ${newRole}`);
    setRoleModal({ open: false });
  } catch (err) {
    toast.error("Role swap failed");
  }
};



  const renderCell = (user, field, type = 'text') => {
    const isEditing = editingUserId === user._id;
    const value = isEditing ? editCache[user._id][field] : user[field];

    if (isEditing) {
      if (type === 'select-status') return (
        <Select size="small" fullWidth value={value || 'Active'} onChange={e => updateEditField(field, e.target.value)}>
          <MenuItem value="Active">Active</MenuItem>
          <MenuItem value="Bench">Bench</MenuItem>
          <MenuItem value="Released">Released</MenuItem>
        </Select>
      );
      if (type === 'date') return (
        <TextField type="date" size="small" fullWidth value={value ? value.split('T')[0] : ''} onChange={e => updateEditField(field, e.target.value)} />
      );
      return <TextField size="small" fullWidth value={value || ''} onChange={e => updateEditField(field, e.target.value)} />;
    }
    if (type === 'date') return value ? new Date(value).toLocaleDateString() : '---';
    return <Typography variant="body2" fontWeight={600} noWrap>{value || '---'}</Typography>;
  };

  return (
    <Box sx={{ p: 4, bgcolor: '#f4f7fe', minHeight: '100vh' }}>
      <ToastContainer position="bottom-right" theme="dark" />

      <AddUserForm showForm={showForm} onToggleForm={setShowForm} onUserAdded={fetchUsers} loading={loading} adminList={adminList} />

      <Paper sx={{ p: 2, mb: 1, borderRadius: '16px 16px 0 0', boxShadow: 'none', border: '1px solid #E9EDF7' }}>
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={2} alignItems="center">
            <TextField
              sx={{ width: 350 }} size="small" placeholder="Search Names, Roles, Skills, Admins..."
              value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search size={18} color="#A3AED0"/></InputAdornment> }}
            />
            <Divider orientation="vertical" flexItem />
            <FormControl size="small" sx={{ minWidth: 130 }}>
              <InputLabel>Role</InputLabel>
              <Select value={roleFilter} label="Role" onChange={e => setRoleFilter(e.target.value)}>
                <MenuItem value="ALL">All Roles</MenuItem>
                <MenuItem value="ADMIN">Admins</MenuItem>
                <MenuItem value="END_USER">Users</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 130 }}>
              <InputLabel>Status</InputLabel>
              <Select value={statusFilter} label="Status" onChange={e => setStatusFilter(e.target.value)}>
                <MenuItem value="ALL">All Status</MenuItem>
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Bench">Bench</MenuItem>
                <MenuItem value="Released">Released</MenuItem>
              </Select>
            </FormControl>
          </Stack>
          
          <Stack direction="row" spacing={2}>
            <Button variant="contained" startIcon={<Download size={18}/>} onClick={exportToExcel} sx={{ bgcolor: '#107c41', '&:hover': { bgcolor: '#0a5a30' } }}>
              Export Excel
            </Button>

          </Stack>
        </Stack>
      </Paper>

      <Paper sx={{ borderRadius: '0 0 16px 16px', overflow: 'hidden', border: '1px solid #E9EDF7' }}>
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 5000, tableLayout: 'fixed' }}>
            <TableHead sx={{ bgcolor: '#F4F7FE' }}>
              <TableRow>
                <TableCell sx={{ width: 60 }}>#</TableCell>
                <TableCell sx={{ width: 220 }}><TableSortLabel active={sortConfig.key === 'name'} direction={sortConfig.direction} onClick={() => handleSort('name')}>NAME</TableSortLabel></TableCell>
                <TableCell sx={{ width: 150 }}>WORKING STATUS</TableCell>
                <TableCell sx={{ width: 250 }}>LOGIN EMAIL</TableCell>
                <TableCell sx={{ width: 250 }}>AIRBUS EMAIL</TableCell>
                <TableCell sx={{ width: 250 }}>SOPRA EMAIL</TableCell>
                <TableCell sx={{ width: 120 }}>ROLE</TableCell>
                <TableCell sx={{ width: 180 }}>PARENT ADMIN</TableCell>
                <TableCell sx={{ width: 150 }}>AIRBUS ID</TableCell>
                <TableCell sx={{ width: 120 }}>SIGLUM</TableCell>
                <TableCell sx={{ width: 120 }}>EMP NO</TableCell>
                <TableCell sx={{ width: 180 }}>RESPONSIBLE</TableCell>
                <TableCell sx={{ width: 180 }}>JOB ROLE</TableCell>
                <TableCell sx={{ width: 180 }}>PRIMARY SKILL</TableCell>
                <TableCell sx={{ width: 180 }}>SECONDARY SKILL</TableCell>
                <TableCell sx={{ width: 150 }}>AIRBUS JOIN</TableCell>
                <TableCell sx={{ width: 150 }}>SOPRA JOIN</TableCell>
                <TableCell sx={{ width: 150 }}>ONBOARDING</TableCell>
                <TableCell sx={{ width: 150 }}>LAST WORKING</TableCell>
                <TableCell sx={{ width: 130 }}>ACC STATUS</TableCell>
                <TableCell align="center" sx={{ width: 120, position: 'sticky', right: 0, bgcolor: '#F4F7FE', zIndex: 11, borderLeft: '1px solid #E9EDF7', fontWeight: 'bold' }}>ACTIONS</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {processedUsers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((u, index) => (
                <TableRow key={u._id} hover>
                  <TableCell>{page * rowsPerPage + index + 1}</TableCell>
                  <TableCell>{renderCell(u, 'name')}</TableCell>
                  <TableCell>{renderCell(u, 'workingStatus', 'select-status')}</TableCell>
                  <TableCell><Typography variant="caption" color="primary" fontWeight={800}>{u.email}</Typography></TableCell>
                  <TableCell>{u.airbusEmail || '---'}</TableCell>
                  <TableCell>{u.sopraSteriaEmail || '---'}</TableCell>
                  <TableCell>
                    <Chip label={u.role} color={u.role === 'ADMIN' ? 'secondary' : 'default'} size="small" 
                      onClick={() => !editingUserId && initiateRoleToggle(u)} sx={{ fontWeight: 900, fontSize: '10px', cursor: 'pointer' }} />
                  </TableCell>
<TableCell>
  {editingUserId === u._id ? (
    <Select
      size="small"
      fullWidth
      value={editCache[u._id]?.adminId || ''}
      onChange={(e) => updateEditField('adminId', e.target.value)}
      disabled={editCache[u._id]?.role === 'ADMIN'}
    >
      <MenuItem value="">None</MenuItem>
      {adminList
        .filter(a => a._id !== u._id)
        .map(admin => (
          <MenuItem key={admin._id} value={admin._id}>
            {admin.name}
          </MenuItem>
        ))}
    </Select>
  ) : (
    <Typography variant="caption" fontWeight={700}>
      {adminList.find(a => a._id === u.adminId)?.name || (u.role === 'ADMIN' ? 'SELF' : 'Unassigned')}
    </Typography>
  )}
</TableCell>
                  <TableCell>{renderCell(u, 'airbusId')}</TableCell>
                  <TableCell>{renderCell(u, 'siglum')}</TableCell>
                  <TableCell>{renderCell(u, 'employmentNo')}</TableCell>
                  <TableCell>{renderCell(u, 'airbusResponsiblePerson')}</TableCell>
                  <TableCell>{renderCell(u, 'jobRole')}</TableCell>
                  <TableCell>{renderCell(u, 'primarySkill')}</TableCell>
                  <TableCell>{renderCell(u, 'secondarySkill')}</TableCell>
                  <TableCell>{renderCell(u, 'airbusJoiningDate', 'date')}</TableCell>
                  <TableCell>{renderCell(u, 'sopraJoiningDate', 'date')}</TableCell>
                  <TableCell>{renderCell(u, 'onboardingDate', 'date')}</TableCell>
                  <TableCell>{renderCell(u, 'lastWorkingDate', 'date')}</TableCell>
                  <TableCell>
                    <Chip label={u.status || 'Active'} size="small" color={(u.status === 'Active' || !u.status) ? 'success' : 'error'}
                      onClick={() => axios.patch(`${apiUrl}/users/status/${u._id}`, {}, { headers }).then(() => fetchUsers())} />
                  </TableCell>
                  <TableCell align="center" sx={{ position: 'sticky', right: 0, bgcolor: 'white', zIndex: 10, borderLeft: '1px solid #E9EDF7' }}>
                    <Stack direction="row" spacing={1} justifyContent="center">
                      {editingUserId === u._id ? (
                        <>
                          <IconButton color="success" size="small" onClick={() => handleUpdate(u._id)}><Save size={16}/></IconButton>
                          <IconButton color="error" size="small" onClick={() => setEditingUserId(null)}><X size={16}/></IconButton>
                        </>
                      ) : (
                        <>
                          <IconButton color="primary" size="small" onClick={() => startEdit(u)}><Edit size={16}/></IconButton>
                          <IconButton color="error" size="small" onClick={() => setDeleteModal({ open: true, userId: u._id })}><Trash2 size={16}/></IconButton>
                        </>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
        <TablePagination component="div" count={processedUsers.length} rowsPerPage={rowsPerPage} page={page}
          onPageChange={(e, p) => setPage(p)} onRowsPerPageChange={e => setRowsPerPage(parseInt(e.target.value, 10))} />
      </Paper>

      {/* MODALS REMAIN THE SAME AS PREVIOUS VERSION */}
      <Modal open={roleModal.open} onClose={() => setRoleModal({ open: false })}><Fade in={roleModal.open}>
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 400, bgcolor: 'white', p: 4, borderRadius: 4 }}>
          <Typography variant="h6" fontWeight={800} gutterBottom>Assign Parent Admin</Typography>
          <FormControl fullWidth sx={{ mt: 2, mb: 3 }}>
            <InputLabel>Reporting Admin</InputLabel>
            <Select value={newParentAdmin} label="Reporting Admin" onChange={e => setNewParentAdmin(e.target.value)}>
              {adminList.filter(a => a._id !== roleModal.user?._id).map(adm => <MenuItem key={adm._id} value={adm._id}>{adm.name}</MenuItem>)}
            </Select>
          </FormControl>
          <Stack direction="row" spacing={2}><Button fullWidth variant="outlined" onClick={() => setRoleModal({ open: false })}>Cancel</Button>
          <Button fullWidth variant="contained" disabled={!newParentAdmin} onClick={() => executeRoleChange(roleModal.user._id, 'END_USER', newParentAdmin)}>Confirm</Button></Stack>
        </Box>
      </Fade></Modal>

      <Modal open={deleteModal.open} onClose={() => setDeleteModal({ open: false })}><Fade in={deleteModal.open}>
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 400, bgcolor: 'white', p: 4, borderRadius: 4 }}>
          <Stack alignItems="center" spacing={2}><AlertTriangle size={48} color="#EE5D50" /><Typography variant="h6" fontWeight={800}>Delete User?</Typography>
          <Stack direction="row" spacing={2} fullWidth><Button onClick={() => setDeleteModal({ open: false })} variant="outlined">Cancel</Button>
          <Button onClick={async () => { await axios.delete(`${apiUrl}/users/${deleteModal.userId}`, { headers }); fetchUsers(); setDeleteModal({ open: false }); toast.success("Deleted"); }} variant="contained" color="error">Delete</Button></Stack></Stack>
        </Box>
      </Fade></Modal>
    </Box>
  );
};

export default AssignLogin;