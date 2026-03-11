import React, { useState } from 'react';
import axios from 'axios';
import { 
  Box, Typography, TextField, Button, 
  InputAdornment, IconButton, CircularProgress,
  Modal, Paper, Stack
} from '@mui/material';
import { Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const modalStyle = {
  position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
  width: 400, bgcolor: 'background.paper', borderRadius: 2, boxShadow: '0 20px 40px rgba(0,0,0,0.1)', p: 4, outline: 'none'
};

const Login = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showResetModal, setShowResetModal] = useState(false);
  const [tempUserData, setTempUserData] = useState(null); 
  const [resetForm, setResetForm] = useState({ 
    existingPassword: '', 
    newPassword: '', 
    confirmNewPassword: '' 
  });
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const response = await axios.post(`${apiUrl}/auth/login`, { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);

      const isRestrictedRole = user.role === 'ADMIN' || user.role === 'END_USER';
      const needsReset = isRestrictedRole && user.isFirstLogin;

      if (needsReset) {
        setTempUserData(user);
        setResetForm(prev => ({ ...prev, existingPassword: password }));
        setShowResetModal(true);
      } else {
        localStorage.setItem('user', JSON.stringify(user));
        
        // --- FIXED: Toast Visibility Logic ---
        toast.success(`Welcome back!`);
        
        // Give the toast 500ms to show before shifting the UI
        setTimeout(() => {
            onLoginSuccess(user);
        }, 600);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleFirstTimeReset = async (e) => {
    e.preventDefault();
    if (resetForm.newPassword !== resetForm.confirmNewPassword) {
      return toast.warn("Passwords don't match");
    }

    setResetLoading(true);
    const token = localStorage.getItem('token');
    const apiUrl = import.meta.env.VITE_API_URL;

    try {
      await axios.post(`${apiUrl}/users/reset-password`, resetForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
// Inside handleFirstTimeReset
const finalUser = { 
  ...tempUserData, 
  _id: tempUserData._id || tempUserData.id, // Ensure _id exists!
  isFirstLogin: false 
};
localStorage.setItem('user', JSON.stringify(finalUser));
      
      toast.success("Security updated successfully!");
      
      setTimeout(() => {
          setShowResetModal(false);
          onLoginSuccess(finalUser);
      }, 600);

    } catch (err) {
      toast.error(err.response?.data?.message || "Reset failed");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <Box sx={{ 
      height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', 
      bgcolor: '#f4f7fe',
      fontFamily: '"Inter", sans-serif'
    }}>
      {/* Container stays at the top level of this view */}
      <ToastContainer position="bottom-right" hideProgressBar autoClose={2000} />

      <Box sx={{ 
        width: '100%', 
        maxWidth: 420, 
        p: { xs: 3, sm: 6 }, 
        borderRadius: 2,
        border: { xs: 'none', sm: '1px solid #e5e7eb' }, 
        bgcolor: '#ffffff'
      }}>
        <Box sx={{ mb: 4, textAlign: 'left' }}>
           <ShieldCheck size={32} strokeWidth={2.5} color="#111827" />
           <Typography variant="h5" sx={{ fontWeight: 700, mt: 2, color: '#111827' }}>
             Sign in
           </Typography>
           <Typography variant="body2" sx={{ color: '#6b7280' }}>
             Enter your details to access the dashboard.
           </Typography>
        </Box>

        <form onSubmit={handleLogin}>
          <Stack spacing={3}>
            <TextField 
              fullWidth 
              label="Email" 
              variant="standard" 
              type="email" 
              required 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              sx={{ '& .MuiInput-underline:after': { borderBottomColor: '#111827' } }}
            />

            <TextField 
              fullWidth 
              label="Password" 
              variant="standard"
              required 
              type={showPassword ? 'text' : 'password'} 
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              InputProps={{ 
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} size="small">
                      {showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                    </IconButton>
                  </InputAdornment>
                )
              }} 
              sx={{ '& .MuiInput-underline:after': { borderBottomColor: '#111827' } }}
            />
            
            <Box sx={{ pt: 2 }}>
              <Button 
                fullWidth 
                type="submit" 
                variant="contained" 
                disabled={loading} 
                sx={{ 
                  py: 1.4, 
                  borderRadius: 1.5, 
                  bgcolor: '#111827', 
                  color: '#fff',
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  '&:hover': { bgcolor: '#1f2937' },
                  boxShadow: 'none'
                }}
              >
                {loading ? <CircularProgress size={20} color="inherit" /> : 'Continue'}
              </Button>
            </Box>
          </Stack>
        </form>
      </Box>

      {/* --- RESET MODAL --- */}
      <Modal open={showResetModal}>
        <Paper sx={modalStyle}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Setup Password</Typography>
          <Typography variant="body2" sx={{ color: '#6b7280', mb: 3 }}>
            Choose a new password for your account.
          </Typography>
          
          <form onSubmit={handleFirstTimeReset}>
            <Stack spacing={3}>
              <TextField 
                fullWidth label="Current Password" type="password" variant="standard"
                value={resetForm.existingPassword} disabled 
              />
              <TextField 
                fullWidth label="New Password" type="password" variant="standard" required 
                value={resetForm.newPassword} 
                onChange={e => setResetForm({...resetForm, newPassword: e.target.value})} 
                sx={{ '& .MuiInput-underline:after': { borderBottomColor: '#111827' } }}
              />
              <TextField 
                fullWidth label="Confirm Password" type="password" variant="standard" required 
                value={resetForm.confirmNewPassword} 
                onChange={e => setResetForm({...resetForm, confirmNewPassword: e.target.value})} 
                sx={{ '& .MuiInput-underline:after': { borderBottomColor: '#111827' } }}
              />
              <Button 
                fullWidth type="submit" variant="contained" disabled={resetLoading}
                sx={{ py: 1.2, bgcolor: '#111827', textTransform: 'none', fontWeight: 600, boxShadow: 'none' }}
              >
                {resetLoading ? <CircularProgress size={20} color="inherit" /> : 'Save and sign in'}
              </Button>
            </Stack>
          </form>
        </Paper>
      </Modal>
    </Box>
  );
};

export default Login;