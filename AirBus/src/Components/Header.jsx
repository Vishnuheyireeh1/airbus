import React, { useState } from 'react';
import { 
  Box, Typography, Button, Stack, Divider, 
  IconButton, Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText 
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, UserCog, LogOut, CalendarCheck, 
  Menu as MenuIcon, X, Shield 
} from 'lucide-react';
import { toast } from 'react-toastify';

const Header = ({ currentUser, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';
  const isAdmin = currentUser?.role === 'ADMIN' || isSuperAdmin;

  const handleLogoutClick = () => {
    toast.info("Signing out...", { position: "bottom-right", autoClose: 1000, theme: "dark" });
    setTimeout(() => onLogout(), 500);
  };

  const navItems = [
    { label: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { label: 'Attendance', path: '/attendance', icon: <CalendarCheck size={20} /> },
    ...(isSuperAdmin ? [{ label: 'Management', path: '/assign-login', icon: <UserCog size={20} /> }] : []),
  ];

  const isActive = (path) => location.pathname === path;

  // Mobile Drawer Content
  const drawer = (
    <Box sx={{ p: 2, height: '100%', bgcolor: '#ffffff' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3, px: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Shield size={22} color="#111827" strokeWidth={2.5} />
          <Typography variant="h6" fontWeight={800} color="#111827">Menu</Typography>
        </Stack>
        <IconButton onClick={() => setMobileOpen(false)}>
          <X size={24} color="#64748b" />
        </IconButton>
      </Stack>

      <List disablePadding>
        {navItems.map((item) => (
          <ListItem key={item.path} disablePadding sx={{ mb: 1 }}>
            <ListItemButton 
              onClick={() => { navigate(item.path); setMobileOpen(false); }}
              sx={{
                borderRadius: 2,
                bgcolor: isActive(item.path) ? '#f1f5f9' : 'transparent',
                color: isActive(item.path) ? '#111827' : '#64748b',
                '&:hover': { bgcolor: '#f8fafc' }
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: isActive(item.path) ? 700 : 500 }} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ 
      bgcolor: '#ffffff', borderBottom: '1px solid #f1f5f9', 
      px: { xs: 2, md: 4 }, py: 1.2, 
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
      position: 'sticky', top: 0, zIndex: 1000 
    }}>
      
      {/* Left: Mobile Menu Toggle & Desktop Logo */}
      <Stack direction="row" alignItems="center" spacing={1}>
        <IconButton 
          onClick={() => setMobileOpen(true)} 
          sx={{ display: { md: 'none' }, color: '#111827' }}
        >
          <MenuIcon size={24} />
        </IconButton>



        {/* Desktop Navigation */}
        <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', md: 'flex' }, ml: 3 }}>
          {navItems.map((item) => (
            <Button 
              key={item.path}
              size="small" 
              startIcon={item.icon}
              onClick={() => navigate(item.path)}
              sx={{
                color: isActive(item.path) ? '#111827' : '#64748b',
                fontWeight: isActive(item.path) ? 700 : 500,
                textTransform: 'none', borderRadius: 1.5, px: 2,
                '&:hover': { bgcolor: '#f1f5f9' }
              }}
            >
              {item.label}
            </Button>
          ))}
        </Stack>
      </Stack>

      {/* Right Side: Logged in User & Logout */}
      <Stack direction="row" spacing={{ xs: 1, sm: 3 }} alignItems="center">
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#111827', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
              {currentUser?.name || 'User'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, fontSize: '0.6rem', textTransform: 'uppercase', display: { xs: 'none', sm: 'block' } }}>
              {currentUser?.role?.replace('_', ' ')}
            </Typography>
          </Box>
          <Box sx={{ 
            width: 8, height: 8, borderRadius: '50%', 
            bgcolor: isSuperAdmin ? '#8b5cf6' : isAdmin ? '#3b82f6' : '#94a3b8' 
          }} />
        </Stack>

        <Divider orientation="vertical" flexItem sx={{ height: 20, my: 'auto' }} />
        
        {/* Responsive Logout */}
        <IconButton onClick={handleLogoutClick} sx={{ color: '#ef4444', p: 1 }}>
          <LogOut size={20} />
        </IconButton>
      </Stack>

      {/* Mobile Drawer */}
      <Drawer
        anchor="left"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        PaperProps={{ sx: { width: 280 } }}
      >
        {drawer}
      </Drawer>
    </Box>
  );
};

export default Header;