import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Box,
  Paper,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Chip,
  CircularProgress,
  Grid,
  Alert
} from '@mui/material';
import { Add, Edit, Delete, People, Refresh } from '@mui/icons-material';

const Drivers = () => {
  const { user, isAdmin } = useAuth();
  const socketContext = useSocket();
  const socket = socketContext?.socket || null;
  const isConnected = socketContext?.isConnected || false;
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'driver',
    driverId: '',
    rfidCard: '',
    pinCode: '',
    isActive: true
  });

  // Use useCallback to memoize the fetch function
  const fetchDrivers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching drivers...');
      
      // Try the main drivers endpoint
      let response;
      try {
        response = await axios.get('/api/users/drivers');
        console.log('📊 Drivers API response:', response.data);
      } catch (err) {
        console.log('❌ Drivers endpoint failed, trying alternative...');
        response = await axios.get('/api/users?role=driver');
        console.log('📊 Alternative API response:', response.data);
      }
      
      if (response.data.success && response.data.data) {
        const driversData = response.data.data;
        setDrivers(driversData);
        console.log(`✅ Loaded ${driversData.length} drivers`);
        
        if (driversData.length === 0) {
          setError('No drivers found in the system');
        } else {
          setError(null);
        }
      } else {
        setDrivers([]);
        setError('No drivers found');
      }
    } catch (error) {
      console.error('❌ Error fetching drivers:', error);
      setError('Failed to load drivers');
      toast.error('Failed to load drivers');
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  // Listen for real-time updates - FIXED
  useEffect(() => {
    if (!socket) return;

    console.log('🔌 Setting up socket listeners for Drivers page');

    const handleNewDriver = (data) => {
      console.log('🔄 New driver event received:', data);
      // Immediately fetch updated drivers list
      fetchDrivers();
      toast.success(`🎉 New driver registered: ${data.driver?.name || 'New Driver'}`);
    };

    const handleDriverUpdate = (data) => {
      console.log('🔄 Driver update event received:', data);
      fetchDrivers();
    };

    const handleDriverDelete = (data) => {
      console.log('🔄 Driver delete event received:', data);
      fetchDrivers();
    };

    // Listen for all driver-related events
    socket.on('new-driver', handleNewDriver);
    socket.on('driver-updated', handleDriverUpdate);
    socket.on('driver-deleted', handleDriverDelete);

    // Also listen for dashboard updates that might contain driver changes
    socket.on('dashboard-update', (data) => {
      if (data.type === 'driver') {
        console.log('🔄 Dashboard driver update:', data);
        fetchDrivers();
      }
    });

    return () => {
      console.log('🔌 Cleaning up socket listeners');
      socket.off('new-driver', handleNewDriver);
      socket.off('driver-updated', handleDriverUpdate);
      socket.off('driver-deleted', handleDriverDelete);
      socket.off('dashboard-update');
    };
  }, [socket, fetchDrivers]);

  // Manual refresh
  const handleRefresh = () => {
    toast.info('Refreshing drivers...');
    fetchDrivers();
  };

  const handleOpenDialog = (driver = null) => {
    if (driver) {
      setEditingId(driver._id);
      setFormData({
        name: driver.name,
        email: driver.email,
        password: '',
        phone: driver.phone || '',
        role: driver.role || 'driver',
        driverId: driver.driverId || '',
        rfidCard: driver.rfidCard || '',
        pinCode: driver.pinCode || '',
        isActive: driver.isActive !== undefined ? driver.isActive : true
      });
    } else {
      setEditingId(null);
      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        role: 'driver',
        driverId: '',
        rfidCard: '',
        pinCode: '',
        isActive: true
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingId(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        const updateData = { ...formData };
        if (!updateData.password) {
          delete updateData.password;
        }
        await axios.put(`/api/users/${editingId}`, updateData);
        toast.success('Driver updated successfully');
        // Emit update event
        if (socket) {
          socket.emit('driver-updated', { driverId: editingId });
        }
      } else {
        if (!formData.password) {
          toast.error('Password is required for new drivers');
          return;
        }
        await axios.post('/api/users', formData);
        toast.success('Driver added successfully');
        // Emit new driver event
        if (socket) {
          socket.emit('new-driver', { driver: formData });
        }
      }
      
      handleCloseDialog();
      fetchDrivers();
    } catch (error) {
      console.error('❌ Submit error:', error);
      toast.error(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) {
      toast.error('Only admins can delete drivers');
      return;
    }
    
    if (window.confirm('Are you sure you want to delete this driver?')) {
      try {
        await axios.delete(`/api/users/${id}`);
        toast.success('Driver deleted successfully');
        // Emit delete event
        if (socket) {
          socket.emit('driver-deleted', { driverId: id });
        }
        fetchDrivers();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete driver');
      }
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Drivers</Typography>
        <Box>
          <Button 
            variant="outlined" 
            startIcon={<Refresh />}
            onClick={handleRefresh}
            sx={{ mr: 1 }}
          >
            Refresh
          </Button>
          {isAdmin && (
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenDialog()}
            >
              Add Driver
            </Button>
            
          )}
        </Box>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Driver ID</TableCell>
              <TableCell>RFID Card</TableCell>
              <TableCell>Status</TableCell>
              {isAdmin && <TableCell>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {drivers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 7 : 6} align="center">
                  <Box sx={{ py: 3 }}>
                    <People sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
                    <Typography variant="body1">No drivers found</Typography>
                    <Typography variant="caption" color="textSecondary">
                      {error ? 'Please check your connection and try again.' : 'Register drivers using the registration page.'}
                    </Typography>
                    {isAdmin && (
                      <Button 
                        variant="outlined" 
                        onClick={() => handleOpenDialog()}
                        sx={{ mt: 1 }}
                      >
                        Add Your First Driver
                      </Button>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              drivers.map((driver) => (
                <TableRow key={driver._id}>
                  <TableCell><strong>{driver.name}</strong></TableCell>
                  <TableCell>{driver.email}</TableCell>
                  <TableCell>{driver.phone || '-'}</TableCell>
                  <TableCell>{driver.driverId || '-'}</TableCell>
                  <TableCell>{driver.rfidCard || '-'}</TableCell>
                  <TableCell>
                    <Chip 
                      label={driver.isActive ? 'Active' : 'Inactive'} 
                      size="small"
                      color={driver.isActive ? 'success' : 'error'}
                    />
                  </TableCell>
                  {isAdmin && (
                    <TableCell>
                      <IconButton size="small" onClick={() => handleOpenDialog(driver)}>
                        <Edit />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDelete(driver._id)}>
                        <Delete />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Driver' : 'Add Driver'}</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Full Name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </Grid>
              {!editingId && (
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                </Grid>
              )}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Driver ID"
                  name="driverId"
                  value={formData.driverId}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="RFID Card"
                  name="rfidCard"
                  value={formData.rfidCard}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="PIN Code"
                  name="pinCode"
                  value={formData.pinCode}
                  onChange={handleChange}
                  type="password"
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    name="isActive"
                    value={formData.isActive}
                    onChange={handleChange}
                    label="Status"
                  >
                    <MenuItem value={true}>Active</MenuItem>
                    <MenuItem value={false}>Inactive</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingId ? 'Update' : 'Add'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Drivers;