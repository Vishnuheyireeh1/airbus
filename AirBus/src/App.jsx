import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material'; 

import Home from './Pages/Home';
import Login from './Pages/Login';
import Header from './Components/Header';
import AssignLogin from './Pages/AssignLogin';
import AttendanceCalendar from './Pages/AttendanceCalendar';

const App = () => {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true); // Loading state for auth check
  const navigate = useNavigate();

  // CHECK FOR LOGGED IN USER ON STARTUP
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
    setInitializing(false);
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData); 
    // Save to localStorage so it survives refresh
    localStorage.setItem('user', JSON.stringify(userData));
    // Assuming your login API returns a token, it should be saved in Login.jsx
    navigate('/');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/login');
  };

  if (initializing) return (
    <Box sx={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center' }}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {user && (
        <Header 
          currentUser={user} 
          onLogout={handleLogout} 
        />
      )}

      <Routes>
        <Route 
          path="/" 
          element={user ? <Home currentUser={user} /> : <Navigate to="/login" />} 
        />
        
        <Route 
          path="/login" 
          element={<Login onLoginSuccess={handleLoginSuccess} />} 
        />

        <Route 
          path="/assign-login" 
          element={user?.role === 'SUPER_ADMIN' ? <AssignLogin/> : <Navigate to="/" />} 
        />

                <Route 
          path="/attendance" 
          element={ <AttendanceCalendar/> } 
        />
      </Routes>
    </Box>
  );
};

export default App;