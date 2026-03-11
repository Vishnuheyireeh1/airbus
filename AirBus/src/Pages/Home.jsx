import React, { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Collapse, Stack, Divider } from '@mui/material';
import { Plus, X, ClipboardList } from 'lucide-react';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ExecutionTable from '../Components/ExecutionTable';

// --- STYLED COMPONENTS ---
const FormContainer = ({ children }) => (
  <Box sx={{
    bgcolor: '#ffffff', borderRadius: '20px', border: '1px solid #e2e8f0',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)', overflow: 'hidden', mb: 4
  }}>
    {children}
  </Box>
);

const InputWrapper = ({ label, required, children }) => (
  <Box sx={{ width: '100%' }}>
    <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', ml: 1, textTransform: 'uppercase', fontSize: '10px' }}>
      {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
    </Typography>
    {children}
  </Box>
);

const commonInputStyle = {
  width: '100%', padding: '10px 16px', borderRadius: '12px', border: '1.5px solid #e2e8f0',
  fontSize: '14px', fontFamily: 'inherit', outline: 'none', transition: 'all 0.2s',
  backgroundColor: '#fff',
};

const Home = () => {
  const [rows, setRows] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const userData = JSON.parse(localStorage.getItem('user') || '{}');

  const initialFormState = {
    userStory: '',
    status: 'Yet to Start',
    estSP: '',
    actSP: '',
    startDate: '',
    expDelivery: '',
    actDelivery: '',
    bugs: 0,
    billingMonth: '',
    billingYear: new Date().getFullYear().toString(),
    ftr: 100,
    otd: 0,
  };

  const [form, setForm] = useState(initialFormState);

  // 1. FETCH DATA ON LOAD
  const fetchExecutions = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/execution/get`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRows(res.data);
    } catch (err) {
      console.error("Fetch Error:", err);
    }
  }, []);

  useEffect(() => {
    fetchExecutions();
  }, [fetchExecutions]);

  // 2. CALCULATE QUALITY METRICS (FTR/OTD)
  useEffect(() => {
    let calculatedFtr = Number(form.bugs) === 0 ? 100 : 0;
    let calculatedOtd = 0;
    if (form.expDelivery && form.actDelivery) {
      const exp = new Date(form.expDelivery);
      const act = new Date(form.actDelivery);
      calculatedOtd = act <= exp ? 100 : 0;
    }
    setForm(prev => ({ ...prev, ftr: calculatedFtr, otd: calculatedOtd }));
  }, [form.bugs, form.expDelivery, form.actDelivery]);

  // 3. ADD NEW EXECUTION
  const handleAdd = async () => {
    // Validations
    if (!form.userStory.trim()) return toast.error("User Story is required!");
// NEW: enforce 0.5 minimum for Estimated SP
  if (!form.estSP || Number(form.estSP) < 0.5) {
    return toast.error("Estimated Story Points must be at least 0.5");
  }

  // NEW: enforce 0.5 minimum for Actual SP (if provided)
  if (form.actSP && Number(form.actSP) < 0.5) {
    return toast.error("Actual Story Points must be at least 0.5");
  }    if (!form.expDelivery) return toast.error("Expected Delivery date is mandatory.");
    if (!form.billingMonth) return toast.error("Please select a Billing Month.");

    try {
      const token = localStorage.getItem('token');
      
      // Merge month and year for the backend
      const fullBilling = `${form.billingMonth} ${form.billingYear}`;
      
      // Create clean payload (Backend fills name, email, siglum, admin via token)
      const payload = { 
        ...form, 
        billingMonth: fullBilling 
      };

      const res = await axios.post(`${import.meta.env.VITE_API_URL}/execution/create`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update local state: add new record to the top
      setRows(prev => [res.data.execution, ...prev]);
      
      toast.success("Task Submitted");
      setShowForm(false);
      setForm(initialFormState); // Reset form
    } catch (err) {
      const errorMsg = err.response?.data?.message || "Server Error: Could not save task.";
      toast.error(errorMsg);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 6 }, bgcolor: '#f4f7fe', minHeight: '100vh' }}>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />

      {/* HEADER SECTION */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={5}>
        <Box>
          <Typography variant="h5" fontWeight={900} sx={{ color: '#0f172a', letterSpacing: '-1.5px' }}>Project Execution</Typography>
        </Box>
        <button onClick={() => setShowForm(!showForm)} style={{
          display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', borderRadius: '12px', border: 'none',
          backgroundColor: showForm ? '#f1f5f9' : '#0f172a', color: showForm ? '#0f172a' : '#fff', fontWeight: 700, cursor: 'pointer', transition: '0.3s'
        }}>
          {showForm ? <X size={18}/> : <Plus size={18}/>} {showForm ? "Cancel" : "New Execution"}
        </button>
      </Stack>
      
      {/* ADD FORM SECTION */}
      <Collapse in={showForm}>
        <FormContainer>
          <Box sx={{ p: 3, bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={800}>Create New Task Log</Typography>
          </Box>

          <Box sx={{ p: 4 }}>
            <Stack spacing={4}>
              {/* Row 1: Identity (Read Only) */}
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
                <InputWrapper label="Resource Name">
                  <input style={{...commonInputStyle, backgroundColor: '#f8fafc', color: '#64748b'}} value={userData.name} disabled />
                </InputWrapper>
                <InputWrapper label="Reporting Email">
                  <input style={{...commonInputStyle, backgroundColor: '#f8fafc', color: '#64748b'}} value={userData.email} disabled />
                </InputWrapper>
              </Stack>

              {/* Row 2: User Story & Status */}
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
                <Box sx={{ flex: 3 }}>
                   <InputWrapper label="User Story / Task Description" required>
                      <textarea 
                        style={{...commonInputStyle, height: '110px', resize: 'none'}} 
                        placeholder="Detail the requirement or task..."
                        value={form.userStory} 
                        onChange={e => setForm({...form, userStory: e.target.value})} 
                      />
                   </InputWrapper>
                </Box>
                <Stack sx={{ flex: 1 }} spacing={2}>
                    <InputWrapper label="Workflow Status">
                      <select style={commonInputStyle} value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                        {['Yet to Start', 'In Progress', 'Done', 'On Hold', 'Blocked'].map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </InputWrapper>
                    
<InputWrapper label="Billing Cycle" required>
  <Stack direction="row" spacing={1}>
    {/* Month Dropdown remains as is */}
    <select 
      style={commonInputStyle} 
      value={form.billingMonth} 
      onChange={e => setForm({...form, billingMonth: e.target.value})}
    >
      <option value="">Month</option>
      {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map(m => (
        <option key={m} value={m}>{m}</option>
      ))}
    </select>

    {/* NEW: Input instead of Select for Year */}
    <input 
      type="number"
      placeholder="Year"
      min="2000"
      max="2100"
      style={{ ...commonInputStyle, width: '100px' }} // Slightly narrower for year
      value={form.billingYear} 
      onChange={e => setForm({...form, billingYear: e.target.value})}
    />
  </Stack>
</InputWrapper>
                </Stack>
              </Stack>

              <Divider />

              {/* Row 3: Metrics */}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
                <InputWrapper label="Est. Story Points" required>
                  <input type="number" style={commonInputStyle} value={form.estSP} onChange={e => setForm({...form, estSP: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Actual Story Points">
                  <input type="number" style={commonInputStyle} value={form.actSP} onChange={e => setForm({...form, actSP: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Bug Count">
                  <input type="number" style={commonInputStyle} value={form.bugs} onChange={e => setForm({...form, bugs: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="KPI Tracking">
                  <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                    <Box sx={{ flex: 1, p: '8px', textAlign: 'center', bgcolor: '#ecfdf5', color: '#059669', borderRadius: '10px', fontWeight: 800, fontSize: '12px', border: '1px solid #d1fae5' }}>{form.ftr}% FTR</Box>
                    <Box sx={{ flex: 1, p: '8px', textAlign: 'center', bgcolor: '#eff6ff', color: '#2563eb', borderRadius: '10px', fontWeight: 800, fontSize: '12px', border: '1px solid #dbeafe' }}>{form.otd}% OTD</Box>
                  </Stack>
                </InputWrapper>
              </Box>

              {/* Row 4: Dates */}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
                <InputWrapper label="Start Date">
                  <input type="date" style={commonInputStyle} value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Exp. Delivery" required>
                  <input type="date" style={commonInputStyle} value={form.expDelivery} onChange={e => setForm({...form, expDelivery: e.target.value})} />
                </InputWrapper>
                <InputWrapper label="Actual Delivery">
                  <input type="date" style={commonInputStyle} value={form.actDelivery} onChange={e => setForm({...form, actDelivery: e.target.value})} />
                </InputWrapper>
              </Box>

              <button 
                onClick={handleAdd} 
                style={{
                  width: '100%', padding: '16px', backgroundColor: '#0f172a', color: '#fff',
                  borderRadius: '12px', border: 'none', fontWeight: 800, fontSize: '16px', cursor: 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
              >
                Submit Task
              </button>
            </Stack>
          </Box>
        </FormContainer>
      </Collapse>

      {/* DATA TABLE SECTION */}
      <ExecutionTable rows={rows} setRows={setRows} userRole={userData?.role} />
    </Box>
  );
};

export default Home;