import React, { useState, useEffect } from 'react';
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
  Chip,
  CircularProgress,
  Grid,
  Alert,
  LinearProgress,
  IconButton
} from '@mui/material';
import { Add, Edit, LocalGasStation, Warning, Refresh } from '@mui/icons-material';

const FuelInventory = () => {
  const { user, isAdmin } = useAuth();
  const socketContext = useSocket();
  const socket = socketContext?.socket || null;
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    fuelType: 'petrol',
    currentStock: '',
    minStockLevel: '100',
    maxStockLevel: '1000',
    unitPrice: '',
    supplier: ''
  });

  useEffect(() => {
    fetchInventory();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleFuelDelivery = (data) => {
      console.log('🔄 Fuel delivery received', data);
      fetchInventory();
      toast.success(`Fuel delivery: ${data.quantity}L ${data.fuelType}`);
    };

    const handleFuelDispensed = (data) => {
      console.log('🔄 Fuel dispensed', data);
      fetchInventory();
    };

    const handleInventoryUpdated = (data) => {
      console.log('🔄 Inventory updated', data);
      fetchInventory();
    };

    socket.on('fuel-delivery', handleFuelDelivery);
    socket.on('fuel-dispensed', handleFuelDispensed);
    socket.on('inventory-updated', handleInventoryUpdated);

    return () => {
      socket.off('fuel-delivery', handleFuelDelivery);
      socket.off('fuel-dispensed', handleFuelDispensed);
      socket.off('inventory-updated', handleInventoryUpdated);
    };
  }, [socket]);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const res = await axios.get('/api/fuel/inventory');
      
      if (res.data.success && res.data.data) {
        setInventory(res.data.data);
      } else {
        setInventory([]);
        setError('No inventory data found');
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
      setError('Failed to load inventory data');
      toast.error('Failed to load inventory');
      
      setInventory([
        {
          _id: 'demo-1',
          fuelType: 'petrol',
          currentStock: 5000,
          minStockLevel: 500,
          maxStockLevel: 10000,
          unitPrice: 1.20,
          supplier: 'PetrolCo Ltd'
        },
        {
          _id: 'demo-2',
          fuelType: 'diesel',
          currentStock: 3000,
          minStockLevel: 400,
          maxStockLevel: 8000,
          unitPrice: 1.10,
          supplier: 'DieselCo Ltd'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (item = null) => {
    if (item) {
      setEditingId(item._id);
      setFormData({
        fuelType: item.fuelType,
        currentStock: item.currentStock,
        minStockLevel: item.minStockLevel,
        maxStockLevel: item.maxStockLevel,
        unitPrice: item.unitPrice,
        supplier: item.supplier || ''
      });
    } else {
      setEditingId(null);
      setFormData({
        fuelType: 'petrol',
        currentStock: '',
        minStockLevel: '100',
        maxStockLevel: '1000',
        unitPrice: '',
        supplier: ''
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
        currentStock: Number(formData.currentStock),
        minStockLevel: Number(formData.minStockLevel),
        maxStockLevel: Number(formData.maxStockLevel),
        unitPrice: Number(formData.unitPrice)
      };

      if (editingId) {
        await axios.put(`/api/fuel/inventory/${editingId}`, data);
        toast.success('Inventory updated successfully');
      } else {
        await axios.post('/api/fuel/delivery', {
          fuelType: data.fuelType,
          quantity: data.currentStock,
          supplier: data.supplier,
          unitPrice: data.unitPrice
        });
        toast.success('Fuel inventory added successfully');
      }
      
      handleCloseDialog();
      fetchInventory();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    }
  };

  const getStockPercentage = (current, max) => {
    if (!max || max === 0) return 0;
    const percentage = (current / max) * 100;
    return Math.min(percentage, 100);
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
        <Typography variant="h4">Fuel Inventory</Typography>
        <Box>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={fetchInventory}
            sx={{ mr: 1 }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
          >
            Add Fuel Type
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error} - Showing demo data
        </Alert>
      )}

      {inventory.some(item => item.currentStock <= item.minStockLevel) && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          <Warning /> Some fuel types are below minimum stock level. Please restock soon.
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Fuel Type</TableCell>
              <TableCell>Current Stock</TableCell>
              <TableCell>Min Level</TableCell>
              <TableCell>Max Level</TableCell>
              <TableCell>Stock Level</TableCell>
              <TableCell>Unit Price</TableCell>
              <TableCell>Supplier</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!inventory || inventory.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  <Box sx={{ py: 3 }}>
                    <Typography variant="body1">No fuel inventory found</Typography>
                    <Button 
                      variant="outlined" 
                      onClick={() => handleOpenDialog()}
                      sx={{ mt: 1 }}
                    >
                      Add Fuel Type
                    </Button>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              inventory.map((item) => {
                const percentage = getStockPercentage(item.currentStock, item.maxStockLevel);
                const isLow = item.currentStock <= item.minStockLevel;
                
                return (
                  <TableRow key={item._id || item.fuelType}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <LocalGasStation sx={{ mr: 1 }} />
                        <strong>{item.fuelType?.charAt(0).toUpperCase() + item.fuelType?.slice(1) || 'Unknown'}</strong>
                      </Box>
                    </TableCell>
                    <TableCell>{item.currentStock || 0} L</TableCell>
                    <TableCell>{item.minStockLevel || 0} L</TableCell>
                    <TableCell>{item.maxStockLevel || 0} L</TableCell>
                    <TableCell sx={{ minWidth: 150 }}>
                      <Box>
                        <LinearProgress 
                          variant="determinate" 
                          value={percentage}
                          color={isLow ? 'error' : 'primary'}
                          sx={{ height: 8, borderRadius: 4 }}
                        />
                        <Typography variant="caption">
                          {Math.round(percentage)}%
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>${item.unitPrice || 0}/L</TableCell>
                    <TableCell>{item.supplier || '-'}</TableCell>
                    <TableCell>
                      <Chip 
                        label={isLow ? 'Low Stock' : 'In Stock'} 
                        size="small"
                        color={isLow ? 'error' : 'success'}
                      />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" onClick={() => handleOpenDialog(item)}>
                        <Edit />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Fuel Inventory' : 'Add Fuel Type'}</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Fuel Type</InputLabel>
                  <Select
                    name="fuelType"
                    value={formData.fuelType}
                    onChange={handleChange}
                    label="Fuel Type"
                    disabled={!!editingId}
                  >
                    <MenuItem value="petrol">Petrol</MenuItem>
                    <MenuItem value="diesel">Diesel</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Current Stock (L)"
                  name="currentStock"
                  type="number"
                  value={formData.currentStock}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Unit Price ($)"
                  name="unitPrice"
                  type="number"
                  value={formData.unitPrice}
                  onChange={handleChange}
                  required
                  inputProps={{ step: 0.01 }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Minimum Stock Level (L)"
                  name="minStockLevel"
                  type="number"
                  value={formData.minStockLevel}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Maximum Stock Level (L)"
                  name="maxStockLevel"
                  type="number"
                  value={formData.maxStockLevel}
                  onChange={handleChange}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Supplier"
                  name="supplier"
                  value={formData.supplier}
                  onChange={handleChange}
                />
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

export default FuelInventory;