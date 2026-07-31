import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Tabs,
  Tab,
  Divider,
  Alert
} from '@mui/material';
import { LocalGasStation, QrCodeScanner } from '@mui/icons-material';

const Login = () => {
  const navigate = useNavigate();
  const { login, rfidLogin } = useAuth();
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rfidCard: '',
    pinCode: ''
  });

  const handleTabChange = (event, newValue) => {
    setTab(newValue);
    setError('');
    setFormData({
      email: '',
      password: '',
      rfidCard: '',
      pinCode: ''
    });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  const handleRfidLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await rfidLogin(formData.rfidCard, formData.pinCode);
    
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        <Paper sx={{ p: 4, width: '100%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
            <LocalGasStation sx={{ fontSize: 40, color: 'primary.main', mr: 1 }} />
            <Typography variant="h5" component="h1">
              Fuel Management System
            </Typography>
          </Box>

          <Tabs value={tab} onChange={handleTabChange} sx={{ mb: 3 }}>
            <Tab label="Email Login" />
            <Tab label="RFID Login" />
          </Tabs>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {tab === 0 && (
            <form onSubmit={handleLogin}>
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                margin="normal"
                required
                autoFocus
              />
              <TextField
                fullWidth
                label="Password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                margin="normal"
                required
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, mb: 2 }}
                disabled={loading}
              >
                {loading ? 'Logging in...' : 'Login'}
              </Button>
            </form>
          )}
<Divider sx={{ my: 2 }} />

<Typography variant="body2" align="center" color="textSecondary">
  Don't have an account? <a href="/register" style={{ color: '#1976d2' }}>Register as Driver</a>
</Typography>


          {tab === 1 && (
            <form onSubmit={handleRfidLogin}>
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                <QrCodeScanner sx={{ fontSize: 60, color: 'primary.main' }} />
              </Box>
              <TextField
                fullWidth
                label="RFID Card Number"
                name="rfidCard"
                value={formData.rfidCard}
                onChange={handleChange}
                margin="normal"
                required
                autoFocus
                placeholder="Scan your RFID card"
              />
              <TextField
                fullWidth
                label="PIN Code"
                name="pinCode"
                type="password"
                value={formData.pinCode}
                onChange={handleChange}
                margin="normal"
                placeholder="Enter your PIN"
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, mb: 2 }}
                disabled={loading}
                startIcon={<QrCodeScanner />}
              >
                {loading ? 'Authenticating...' : 'Authenticate with RFID'}
              </Button>
            </form>
          )}

          <Divider sx={{ my: 2 }} />
          
          
        </Paper>
      </Box>
    </Container>
  );
};

export default Login;