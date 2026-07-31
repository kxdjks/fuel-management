import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Box,
  Paper,
  Typography,
  Grid,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Card,
  CardContent,
  Divider,
  CircularProgress,
  Chip
} from '@mui/material';
import { LocalGasStation, QrCodeScanner, FiberManualRecord } from '@mui/icons-material';

const DispenseFuel = () => {
  const { user } = useAuth();
  const socketContext = useSocket();
  const socket = socketContext?.socket || null;
  const isConnected = socketContext?.isConnected || false;
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [formData, setFormData] = useState({
    vehicleId: '',
    driverId: '',
    fuelType: '',
    quantity: '',
    vehicleMileage: '',
    fuelLevelBefore: '',
    paymentMethod: 'account',
    rfidCard: '',
    pinCode: '',
    notes: ''
  });
  const [rfidMode, setRfidMode] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleInventoryUpdated = (data) => {
      console.log('🔄 Inventory updated in Dispense page', data);
      fetchData();
    };

    socket.on('inventory-updated', handleInventoryUpdated);

    return () => {
      socket.off('inventory-updated', handleInventoryUpdated);
    };
  }, [socket]);

  const fetchData = async () => {
    try {
      setLoadingData(true);
      
      try {
        const vehiclesRes = await axios.get('/api/vehicles');
        setVehicles(vehiclesRes.data.data || []);
      } catch (error) {
        console.log('Failed to fetch vehicles, using demo data');
        setVehicles([
          {
            _id: 'demo-1',
            registrationNumber: 'ABC-1234',
            make: 'Toyota',
            model: 'Camry',
            fuelType: 'petrol',
            currentFuelLevel: 30,
            assignedDriver: { _id: 'demo-driver-1', name: 'John Driver' }
          },
          {
            _id: 'demo-2',
            registrationNumber: 'XYZ-5678',
            make: 'Ford',
            model: 'F-150',
            fuelType: 'diesel',
            currentFuelLevel: 40,
            assignedDriver: { _id: 'demo-driver-2', name: 'Jane Driver' }
          }
        ]);
      }

      try {
        const driversRes = await axios.get('/api/users/drivers');
        setDrivers(driversRes.data.data || []);
      } catch (error) {
        console.log('Failed to fetch drivers, using demo data');
        setDrivers([
          { _id: 'demo-driver-1', name: 'John Driver', driverId: 'DRV001' },
          { _id: 'demo-driver-2', name: 'Jane Driver', driverId: 'DRV002' }
        ]);
      }

      try {
        const stationId = user?.stationId || '';
        const inventoryRes = await axios.get(`/api/fuel/inventory`);
        setInventory(inventoryRes.data.data || []);
      } catch (error) {
        console.log('Failed to fetch inventory, using demo data');
        setInventory([
          { fuelType: 'petrol', currentStock: 5000, unitPrice: 1.20 },
          { fuelType: 'diesel', currentStock: 3000, unitPrice: 1.10 }
        ]);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.warning('Some features may not be available yet');
    } finally {
      setLoadingData(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'vehicleId') {
      const vehicle = vehicles.find(v => v._id === value);
      setSelectedVehicle(vehicle);
      if (vehicle?.assignedDriver) {
        setFormData(prev => ({
          ...prev,
          driverId: vehicle.assignedDriver._id || vehicle.assignedDriver,
          fuelType: vehicle.fuelType,
          fuelLevelBefore: vehicle.currentFuelLevel || 0
        }));
      }
    }
  };

  const handleRfidScan = async () => {
    try {
      const { rfidCard, pinCode } = formData;
      if (!rfidCard) {
        toast.error('Please enter RFID card');
        return;
      }

      const response = await axios.post('/api/auth/rfid-login', { rfidCard, pinCode });
      const driver = response.data.user;
      
      const vehicle = vehicles.find(v => v.assignedDriver?._id === driver.id);
      if (vehicle) {
        setFormData(prev => ({
          ...prev,
          driverId: driver.id,
          vehicleId: vehicle._id,
          fuelType: vehicle.fuelType,
          fuelLevelBefore: vehicle.currentFuelLevel || 0
        }));
        setSelectedVehicle(vehicle);
        toast.success('Driver authenticated via RFID');
      } else {
        toast.warning('No vehicle assigned to this driver');
        setFormData(prev => ({ ...prev, driverId: driver.id }));
      }
    } catch (error) {
      toast.error('RFID authentication failed');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { vehicleId, driverId, fuelType, quantity, vehicleMileage, fuelLevelBefore, paymentMethod, notes } = formData;

      if (!vehicleId) {
        toast.error('Please select a vehicle');
        setLoading(false);
        return;
      }
      
      if (!driverId) {
        toast.error('Please select a driver');
        setLoading(false);
        return;
      }
      
      if (!fuelType) {
        toast.error('Please select a fuel type');
        setLoading(false);
        return;
      }
      
      if (!quantity || quantity <= 0) {
        toast.error('Please enter a valid quantity');
        setLoading(false);
        return;
      }

      const payload = {
        vehicleId,
        driverId,
        fuelType,
        quantity: Number(quantity),
        vehicleMileage: Number(vehicleMileage) || 0,
        fuelLevelBefore: Number(fuelLevelBefore) || 0,
        paymentMethod: paymentMethod || 'account',
        notes: notes || '',
        rfidUsed: rfidMode
      };

      const response = await axios.post('/api/fuel/dispense', payload);
      
      toast.success(`Fuel dispensed successfully! Remaining stock: ${response.data.remainingStock} L`);
      
      setFormData({
        vehicleId: '',
        driverId: '',
        fuelType: '',
        quantity: '',
        vehicleMileage: '',
        fuelLevelBefore: '',
        paymentMethod: 'account',
        rfidCard: '',
        pinCode: '',
        notes: ''
      });
      setSelectedVehicle(null);
      
      fetchData();
    } catch (error) {
      console.error('Error dispensing fuel:', error);
      toast.error(error.response?.data?.message || 'Failed to dispense fuel');
    } finally {
      setLoading(false);
    }
  };

  const availableFuelTypes = [...new Set(inventory.map(inv => inv.fuelType))];
  const selectedInventory = inventory.find(inv => inv.fuelType === formData.fuelType);

  if (loadingData) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Dispense Fuel</Typography>
        <Chip
          icon={<FiberManualRecord sx={{ fontSize: 12, color: isConnected ? '#4caf50' : '#f44336' }} />}
          label={isConnected ? 'Live' : 'Offline'}
          color={isConnected ? 'success' : 'error'}
          size="small"
        />
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <form onSubmit={handleSubmit}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Box sx={{ mb: 2 }}>
                    <Button
                      variant={rfidMode ? 'contained' : 'outlined'}
                      startIcon={<QrCodeScanner />}
                      onClick={() => setRfidMode(!rfidMode)}
                      sx={{ mr: 1 }}
                    >
                      {rfidMode ? 'RFID Mode On' : 'RFID Mode'}
                    </Button>
                    <Typography variant="caption" color="textSecondary">
                      {rfidMode ? 'Scan RFID card for authentication' : 'Manual entry mode'}
                    </Typography>
                  </Box>
                </Grid>

                {rfidMode && (
                  <>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="RFID Card"
                        name="rfidCard"
                        value={formData.rfidCard}
                        onChange={handleChange}
                        placeholder="Scan RFID card"
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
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
                      <Button
                        variant="contained"
                        onClick={handleRfidScan}
                        sx={{ mb: 2 }}
                      >
                        Authenticate RFID
                      </Button>
                    </Grid>
                  </>
                )}

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Vehicle</InputLabel>
                    <Select
                      name="vehicleId"
                      value={formData.vehicleId}
                      onChange={handleChange}
                      label="Vehicle"
                    >
                      <MenuItem value="">Select Vehicle</MenuItem>
                      {vehicles.map(vehicle => (
                        <MenuItem key={vehicle._id} value={vehicle._id}>
                          {vehicle.registrationNumber} - {vehicle.make} {vehicle.model}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Driver</InputLabel>
                    <Select
                      name="driverId"
                      value={formData.driverId}
                      onChange={handleChange}
                      label="Driver"
                      disabled={rfidMode}
                    >
                      <MenuItem value="">Select Driver</MenuItem>
                      {drivers.map(driver => (
                        <MenuItem key={driver._id} value={driver._id}>
                          {driver.name} ({driver.driverId || 'No ID'})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Fuel Type</InputLabel>
                    <Select
                      name="fuelType"
                      value={formData.fuelType}
                      onChange={handleChange}
                      label="Fuel Type"
                    >
                      <MenuItem value="">Select Fuel Type</MenuItem>
                      {availableFuelTypes.map(type => (
                        <MenuItem key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Quantity (Liters)"
                    name="quantity"
                    type="number"
                    value={formData.quantity}
                    onChange={handleChange}
                    required
                    InputProps={{ inputProps: { min: 0.1, step: 0.1 } }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Vehicle Mileage"
                    name="vehicleMileage"
                    type="number"
                    value={formData.vehicleMileage}
                    onChange={handleChange}
                    placeholder="Current odometer reading"
                    InputProps={{ inputProps: { min: 0 } }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Fuel Level Before (L)"
                    name="fuelLevelBefore"
                    type="number"
                    value={formData.fuelLevelBefore}
                    onChange={handleChange}
                    InputProps={{ inputProps: { min: 0 } }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Payment Method</InputLabel>
                    <Select
                      name="paymentMethod"
                      value={formData.paymentMethod}
                      onChange={handleChange}
                      label="Payment Method"
                    >
                      <MenuItem value="account">Account</MenuItem>
                      <MenuItem value="cash">Cash</MenuItem>
                      <MenuItem value="card">Card</MenuItem>
                      <MenuItem value="rfid">RFID</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    multiline
                    rows={2}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    fullWidth
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={20} /> : <LocalGasStation />}
                  >
                    {loading ? 'Processing...' : 'Dispense Fuel'}
                  </Button>
                </Grid>
              </Grid>
            </form>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Transaction Summary
              </Typography>
              <Divider sx={{ my: 1 }} />
              
              {selectedVehicle && (
                <>
                  <Typography variant="body2" color="textSecondary">
                    Vehicle
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    {selectedVehicle.registrationNumber}
                  </Typography>
                  
                  <Typography variant="body2" color="textSecondary">
                    Fuel Type
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    {formData.fuelType || 'Not selected'}
                  </Typography>
                  
                  <Typography variant="body2" color="textSecondary">
                    Available Stock
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    {selectedInventory?.currentStock || 0} L
                  </Typography>
                  
                  <Typography variant="body2" color="textSecondary">
                    Unit Price
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    ${selectedInventory?.unitPrice || 0}/L
                  </Typography>
                  
                  <Divider sx={{ my: 1 }} />
                  
                  <Typography variant="body2" color="textSecondary">
                    Total Amount
                  </Typography>
                  <Typography variant="h5" color="primary">
                    ${(Number(formData.quantity || 0) * (selectedInventory?.unitPrice || 0)).toFixed(2)}
                  </Typography>
                </>
              )}
              
              {!selectedVehicle && (
                <Typography color="textSecondary" sx={{ mt: 2 }}>
                  Select a vehicle to see summary
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default DispenseFuel;