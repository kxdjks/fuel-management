import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  TextField,
  InputAdornment,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Grid,
  Alert,
  Button,
  IconButton
} from '@mui/material';
import { Search, Refresh, Delete } from '@mui/icons-material';

const Transactions = () => {
  const { isAdmin } = useAuth();
  const socketContext = useSocket();
  const socket = socketContext?.socket || null;
  
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    fuelType: '',
    startDate: '',
    endDate: '',
    search: ''
  });
  const [allTransactions, setAllTransactions] = useState([]);

  useEffect(() => {
    fetchTransactions();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleNewTransaction = () => {
      console.log('🔄 New transaction received in Transactions page');
      fetchTransactions();
      toast.info('New transaction added!');
    };

    const handleTransactionDeleted = () => {
      console.log('🔄 Transaction deleted');
      fetchTransactions();
    };

    socket.on('new-transaction', handleNewTransaction);
    socket.on('transaction-deleted', handleTransactionDeleted);

    return () => {
      socket.off('new-transaction', handleNewTransaction);
      socket.off('transaction-deleted', handleTransactionDeleted);
    };
  }, [socket]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = { limit: 1000 };
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.fuelType) params.fuelType = filters.fuelType;
      
      const res = await axios.get('/api/transactions', { params });
      
      if (res.data.success && res.data.data) {
        setAllTransactions(res.data.data);
        setTransactions(res.data.data);
      } else {
        setAllTransactions([]);
        setTransactions([]);
        setError('No transactions found');
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setError('Failed to load transactions');
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => {
    let filtered = [...allTransactions];
    
    if (filters.search) {
      const search = filters.search.toLowerCase();
      filtered = filtered.filter(t => {
        const vehicle = t.vehicleId?.registrationNumber?.toLowerCase() || '';
        const driver = t.driverId?.name?.toLowerCase() || '';
        return vehicle.includes(search) || driver.includes(search);
      });
    }
    
    if (filters.fuelType) {
      filtered = filtered.filter(t => t.fuelType === filters.fuelType);
    }
    
    if (filters.startDate) {
      const start = new Date(filters.startDate);
      filtered = filtered.filter(t => new Date(t.createdAt) >= start);
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate + 'T23:59:59');
      filtered = filtered.filter(t => new Date(t.createdAt) <= end);
    }
    
    setTransactions(filtered);
  };

  const handleResetFilters = () => {
    setFilters({
      fuelType: '',
      startDate: '',
      endDate: '',
      search: ''
    });
    setTransactions(allTransactions);
  };

  const handleDelete = async (id) => {
    if (!isAdmin) {
      toast.error('Only admins can delete transactions');
      return;
    }
    
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await axios.delete(`/api/transactions/${id}`);
        toast.success('Transaction deleted successfully');
        fetchTransactions();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete transaction');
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
        <Typography variant="h4">Transactions</Typography>
        <Box>
          <Button 
            variant="outlined" 
            startIcon={<Refresh />}
            onClick={fetchTransactions}
            sx={{ mr: 1 }}
          >
            Refresh
          </Button>
          <Button 
            variant="outlined" 
            onClick={handleResetFilters}
          >
            Reset Filters
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="Search Vehicle or Driver"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                )
              }}
            />
          </Grid>
          <Grid item xs={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Fuel Type</InputLabel>
              <Select
                name="fuelType"
                value={filters.fuelType}
                onChange={handleFilterChange}
                label="Fuel Type"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="petrol">Petrol</MenuItem>
                <MenuItem value="diesel">Diesel</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} md={2}>
            <TextField
              fullWidth
              label="Start Date"
              name="startDate"
              type="date"
              value={filters.startDate}
              onChange={handleFilterChange}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={6} md={2}>
            <TextField
              fullWidth
              label="End Date"
              name="endDate"
              type="date"
              value={filters.endDate}
              onChange={handleFilterChange}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <Button 
              fullWidth 
              variant="contained" 
              onClick={applyFilters}
              sx={{ height: 56 }}
            >
              Apply Filters
            </Button>
          </Grid>
        </Grid>
      </Paper>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Date & Time</TableCell>
              <TableCell>Vehicle</TableCell>
              <TableCell>Driver</TableCell>
              <TableCell>Fuel Type</TableCell>
              <TableCell>Quantity</TableCell>
              <TableCell>Unit Price</TableCell>
              <TableCell>Total Amount</TableCell>
              <TableCell>Status</TableCell>
              {isAdmin && <TableCell>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 9 : 8} align="center">
                  <Box sx={{ py: 3 }}>
                    <Typography variant="body1">No transactions found</Typography>
                    <Typography variant="caption" color="textSecondary">
                      {allTransactions.length === 0 ? 
                        'Try creating a transaction from the Dispense Fuel page' : 
                        'Try adjusting your filters'}
                    </Typography>
                    {allTransactions.length > 0 && (
                      <Button 
                        variant="outlined" 
                        onClick={handleResetFilters}
                        sx={{ mt: 1 }}
                      >
                        Show All Transactions
                      </Button>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((t) => (
                <TableRow key={t._id}>
                  <TableCell>{new Date(t.createdAt).toLocaleString()}</TableCell>
                  <TableCell>
                    <strong>{t.vehicleId?.registrationNumber || 'N/A'}</strong>
                    <br />
                    <Typography variant="caption" color="textSecondary">
                      {t.vehicleId?.make} {t.vehicleId?.model}
                    </Typography>
                  </TableCell>
                  <TableCell>{t.driverId?.name || 'N/A'}</TableCell>
                  <TableCell>
                    <Chip 
                      label={t.fuelType} 
                      size="small"
                      color={t.fuelType === 'petrol' ? 'info' : 'warning'}
                    />
                  </TableCell>
                  <TableCell>{t.quantity} L</TableCell>
                  <TableCell>${t.unitPrice?.toFixed(2) || '0.00'}</TableCell>
                  <TableCell>
                    <strong>${t.totalAmount?.toFixed(2) || '0.00'}</strong>
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={t.status || 'Completed'} 
                      size="small"
                      color={t.status === 'pending' ? 'warning' : 'success'}
                    />
                  </TableCell>
                  {isAdmin && (
                    <TableCell>
                      <IconButton 
                        size="small" 
                        color="error" 
                        onClick={() => handleDelete(t._id)}
                      >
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
      
      {allTransactions.length > 0 && (
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="caption" color="textSecondary">
            Showing {transactions.length} of {allTransactions.length} transactions
          </Typography>
          {transactions.length !== allTransactions.length && (
            <Button size="small" onClick={handleResetFilters}>
              Show All ({allTransactions.length})
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
};

export default Transactions;