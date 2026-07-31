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
import { Add, Edit, Delete, DirectionsCar, Refresh } from '@mui/icons-material';

const Vehicles = () => {
  const { user, isAdmin } = useAuth();
  const socketContext = useSocket();
  const socket = socketContext?.socket || null;
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    registrationNumber: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    fuelType: 'petrol',
    tankCapacity: '',
    assignedDriver: '',
    isActive: true
  });
  const [drivers, setDrivers] = useState([]);

  const fetchVehicles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const res = await axios.get('/api/vehicles');
      console.log('📊 Vehicles response:', res.data);
      
      if (res.data.success && res.data.data) {
        setVehicles(res.data.data);
        console.log(`✅ Loaded ${res.data.data.length} vehicles`);
      } else {
        setVehicles([]);
        setError('No vehicles found');
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      setError('Failed to load vehicles');
      toast.error('Failed to load vehicles');
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDrivers = async () => {
    try {
      const res = await axios.get('/api/users/drivers');
      if (res.data.success && res.data.data) {
        setDrivers(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching drivers:', error);
    }
  };

  useEffect(() => {
    fetchVehicles();
    fetchDrivers();
  }, [fetchVehicles]);

  // Socket listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    console.log('🔌 Setting up socket listeners for Vehicles page');

    const handleNewVehicle = (data) => {
      console.log('🔄 New vehicle event received:', data);
      fetchVehicles();
      toast.info(`🚗 New vehicle added: ${data.vehicle?.registrationNumber || 'New Vehicle'}`);
    };

    const handleVehicleUpdated = (data) => {
      console.log('🔄 Vehicle updated event received:', data);
      fetchVehicles();
    };

    const handleVehicleDeleted = (data) => {
      console.log('🔄 Vehicle deleted event received:', data);
      fetchVehicles();
      toast.warning('Vehicle removed');
    };

    const handleDashboardUpdate = (data) => {
      if (data.type === 'vehicle') {
        console.log('🔄 Dashboard vehicle update:', data);
        fetchVehicles();
      }
    };

    socket.on('new-vehicle', handleNewVehicle);
    socket.on('vehicle-updated', handleVehicleUpdated);
    socket.on('vehicle-deleted', handleVehicleDeleted);
    socket.on('dashboard-update', handleDashboardUpdate);

    return () => {
      socket.off('new-vehicle', handleNewVehicle);
      socket.off('vehicle-updated', handleVehicleUpdated);
      socket.off('vehicle-deleted', handleVehicleDeleted);
      socket.off('dashboard-update', handleDashboardUpdate);
    };
  }, [socket, fetchVehicles]);

  const handleRefresh = () => {
    toast.info('Refreshing vehicles...');
    fetchVehicles();
  };

  const handleOpenDialog = (vehicle = null) => {
    if (vehicle) {
      setEditingId(vehicle._id);
      setFormData({
        registrationNumber: vehicle.registrationNumber || '',
        make: vehicle.make || '',
        model: vehicle.model || '',
        year: vehicle.year || new Date().getFullYear(),
        fuelType: vehicle.fuelType || 'petrol',
        tankCapacity: vehicle.tankCapacity || '',
        assignedDriver: vehicle.assignedDriver?._id || vehicle.assignedDriver || '',
        isActive: vehicle.isActive !== undefined ? vehicle.isActive : true
      });
    } else {
      setEditingId(null);
      setFormData({
        registrationNumber: '',
        make: '',
        model: '',
        year: new Date().getFullYear(),
        fuelType: 'petrol',
        tankCapacity: '',
        assignedDriver: '',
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
      const data = {
        ...formData,
        tankCapacity: Number(formData.tankCapacity),
        year: Number(formData.year)
      };

      if (editingId) {
        await axios.put(`/api/vehicles/${editingId}`, data);
        toast.success('Vehicle updated successfully');
        if (socket) {
          socket.emit('vehicle-updated', { vehicleId: editingId });
        }
      } else {
        await axios.post('/api/vehicles', data);
        toast.success('Vehicle added successfully');
        if (socket) {
          socket.emit('new-vehicle', { vehicle: data });
        }
      }
      
      handleCloseDialog();
      fetchVehicles();
    } catch (error) {
      console.error('Operation failed:', error);
      toast.error(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) {
      toast.error('Only admins can delete vehicles');
      return;
    }
    
    if (window.confirm('Are you sure you want to delete this vehicle?')) {
      try {
        await axios.delete(`/api/vehicles/${id}`);
        toast.success('Vehicle deleted successfully');
        if (socket) {
          socket.emit('vehicle-deleted', { vehicleId: id });
        }
        fetchVehicles();
      } catch (error) {
        toast.error('Failed to delete vehicle');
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
        <Typography variant="h4">Vehicles</Typography>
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
              Add Vehicle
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
              <TableCell>Registration</TableCell>
              <TableCell>Make & Model</TableCell>
              <TableCell>Year</TableCell>
              <TableCell>Fuel Type</TableCell>
              <TableCell>Tank Capacity</TableCell>
              <TableCell>Current Fuel</TableCell>
              <TableCell>Driver</TableCell>
              <TableCell>Status</TableCell>
              {isAdmin && <TableCell>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {vehicles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 9 : 8} align="center">
                  <Box sx={{ py: 3 }}>
                    <DirectionsCar sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
                    <Typography variant="body1">No vehicles found</Typography>
                    {isAdmin && (
                      <Button 
                        variant="outlined" 
                        onClick={() => handleOpenDialog()}
                        sx={{ mt: 1 }}
                      >
                        Add Your First Vehicle
                      </Button>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              vehicles.map((vehicle) => (
                <TableRow key={vehicle._id}>
                  <TableCell><strong>{vehicle.registrationNumber}</strong></TableCell>
                  <TableCell>{vehicle.make} {vehicle.model}</TableCell>
                  <TableCell>{vehicle.year}</TableCell>
                  <TableCell>
                    <Chip 
                      label={vehicle.fuelType} 
                      size="small"
                      color={vehicle.fuelType === 'petrol' ? 'info' : 'warning'}
                    />
                  </TableCell>
                  <TableCell>{vehicle.tankCapacity} L</TableCell>
                  <TableCell>{vehicle.currentFuelLevel || 0} L</TableCell>
                  <TableCell>{vehicle.assignedDriver?.name || 'Unassigned'}</TableCell>
                  <TableCell>
                    <Chip 
                      label={vehicle.isActive ? 'Active' : 'Inactive'} 
                      size="small"
                      color={vehicle.isActive ? 'success' : 'error'}
                    />
                  </TableCell>
                  {isAdmin && (
                    <TableCell>
                      <IconButton size="small" onClick={() => handleOpenDialog(vehicle)}>
                        <Edit />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDelete(vehicle._id)}>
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
        <DialogTitle>{editingId ? 'Edit Vehicle' : 'Add Vehicle'}</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Registration Number"
                  name="registrationNumber"
                  value={formData.registrationNumber}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Make"
                  name="make"
                  value={formData.make}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Model"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Year"
                  name="year"
                  type="number"
                  value={formData.year}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Tank Capacity (L)"
                  name="tankCapacity"
                  type="number"
                  value={formData.tankCapacity}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Fuel Type</InputLabel>
                  <Select
                    name="fuelType"
                    value={formData.fuelType}
                    onChange={handleChange}
                    label="Fuel Type"
                  >
                    <MenuItem value="petrol">Petrol</MenuItem>
                    <MenuItem value="diesel">Diesel</MenuItem>
                    <MenuItem value="electric">Electric</MenuItem>
                    <MenuItem value="hybrid">Hybrid</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Assigned Driver</InputLabel>
                  <Select
                    name="assignedDriver"
                    value={formData.assignedDriver}
                    onChange={handleChange}
                    label="Assigned Driver"
                  >
                    <MenuItem value="">Unassigned</MenuItem>
                    {drivers.map(driver => (
                      <MenuItem key={driver._id} value={driver._id}>
                        {driver.name} ({driver.driverId})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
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

export default Vehicles;