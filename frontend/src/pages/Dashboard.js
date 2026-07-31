import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  LinearProgress,
  Button,
  Divider,
  Chip,
  Alert
} from '@mui/material';
import {
  LocalGasStation,
  DirectionsCar,
  People,
  AttachMoney,
  Warning
} from '@mui/icons-material';

const Dashboard = () => {
  const { user } = useAuth();
  const socketContext = useSocket();
  const socket = socketContext?.socket || null;
  const isConnected = socketContext?.isConnected || false;
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalVehicles: 0,
    totalDrivers: 0,
    totalFuel: 0,
    totalCost: 0,
    lowStockAlerts: [],
    recentTransactions: [],
    myTransactions: [],
    myTotalFuel: 0,
    myTotalCost: 0
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Listen for real-time updates via Socket.io
  useEffect(() => {
    if (!socket) {
      console.log('⚠️ Socket not available, real-time updates disabled');
      return;
    }

    console.log('✅ Setting up socket listeners for real-time updates');

    const handleNewDriver = (data) => {
      console.log('🔄 Real-time: New driver registered', data);
      toast.info(`🎉 New driver registered: ${data.driver?.name || 'New Driver'}`);
      fetchDashboardData();
    };

    const handleNewTransaction = (data) => {
      console.log('🔄 Real-time: New transaction received', data);
      toast.info(data.message || 'New transaction added!');
      fetchDashboardData();
    };

    const handleFuelDispensed = (data) => {
      console.log('🔄 Real-time: Fuel dispensed', data);
      toast.success(data.message || 'Fuel dispensed!');
      fetchDashboardData();
    };

    const handleNewVehicle = (data) => {
      console.log('🔄 Real-time: New vehicle added', data);
      toast.info(data.message || 'New vehicle added!');
      fetchDashboardData();
    };

    const handleVehicleDeleted = (data) => {
      console.log('🔄 Real-time: Vehicle deleted', data);
      toast.warning(data.message || 'Vehicle removed');
      fetchDashboardData();
    };

    const handleFuelDelivery = (data) => {
      console.log('🔄 Real-time: Fuel delivery', data);
      toast.success(data.message || 'Fuel delivered!');
      fetchDashboardData();
    };

    const handleInventoryUpdated = (data) => {
      console.log('🔄 Real-time: Inventory updated', data);
      fetchDashboardData();
    };

    // Register all event listeners
    socket.on('new-driver', handleNewDriver);
    socket.on('new-transaction', handleNewTransaction);
    socket.on('fuel-dispensed', handleFuelDispensed);
    socket.on('new-vehicle', handleNewVehicle);
    socket.on('vehicle-deleted', handleVehicleDeleted);
    socket.on('fuel-delivery', handleFuelDelivery);
    socket.on('inventory-updated', handleInventoryUpdated);

    // Cleanup listeners on unmount
    return () => {
      socket.off('new-driver', handleNewDriver);
      socket.off('new-transaction', handleNewTransaction);
      socket.off('fuel-dispensed', handleFuelDispensed);
      socket.off('new-vehicle', handleNewVehicle);
      socket.off('vehicle-deleted', handleVehicleDeleted);
      socket.off('fuel-delivery', handleFuelDelivery);
      socket.off('inventory-updated', handleInventoryUpdated);
    };
  }, [socket]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      let vehiclesCount = 0;
      let driversCount = 0;
      let fuelData = { totalFuel: 0, totalCost: 0 };
      let alerts = [];
      let allTransactions = [];
      let myTransactions = [];

      if (user?.role !== 'driver') {
        try {
          const vehiclesRes = await axios.get('/api/vehicles');
          vehiclesCount = vehiclesRes.data.data?.length || 0;
        } catch (error) {
          console.log('Vehicles endpoint not ready yet');
        }

        try {
          const driversRes = await axios.get('/api/users/drivers');
          if (driversRes.data.success && driversRes.data.data) {
            driversCount = driversRes.data.data.length;
          }
        } catch (error) {
          console.error('Error fetching drivers count:', error);
        }
      }

      try {
        const transactionsRes = await axios.get('/api/transactions', {
          params: {
            limit: 100,
            startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            endDate: new Date().toISOString().split('T')[0]
          }
        });
        
        if (transactionsRes.data.success && transactionsRes.data.data) {
          allTransactions = transactionsRes.data.data;
          
          if (user?.role === 'driver') {
            myTransactions = allTransactions.filter(t => 
              t.driverId?._id === user._id || t.driverId === user._id
            );
          } else if (user?.role === 'operator') {
            myTransactions = allTransactions.filter(t => 
              t.operatorId?._id === user._id || t.operatorId === user._id
            );
            fuelData = {
              totalFuel: allTransactions.reduce((sum, t) => sum + (t.quantity || 0), 0),
              totalCost: allTransactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0)
            };
          } else if (user?.role === 'admin') {
            myTransactions = allTransactions;
            fuelData = {
              totalFuel: allTransactions.reduce((sum, t) => sum + (t.quantity || 0), 0),
              totalCost: allTransactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0)
            };
          }
        }
      } catch (error) {
        console.log('Transactions endpoint not ready yet');
      }

      const myTotalFuel = myTransactions.reduce((sum, t) => sum + (t.quantity || 0), 0);
      const myTotalCost = myTransactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);

      if (user?.role !== 'driver') {
        try {
          const inventoryRes = await axios.get('/api/fuel/inventory');
          alerts = inventoryRes.data.data?.filter(inv => inv.currentStock <= inv.minStockLevel) || [];
        } catch (error) {
          console.log('Inventory endpoint not ready yet');
        }
      }

      setStats({
        totalVehicles: vehiclesCount,
        totalDrivers: driversCount,
        totalFuel: fuelData.totalFuel || 0,
        totalCost: fuelData.totalCost || 0,
        lowStockAlerts: alerts,
        recentTransactions: allTransactions.slice(0, 5),
        myTransactions: myTransactions.slice(0, 10),
        myTotalFuel: myTotalFuel || 0,
        myTotalCost: myTotalCost || 0
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LinearProgress />;
  }

  // DRIVER VIEW
  if (user?.role === 'driver') {
    return (
      <Box sx={{ flexGrow: 1, p: 3 }}>
        <Paper sx={{ p: 3, mb: 3, bgcolor: '#e3f2fd' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h4">Welcome back, {user?.name}! 👋</Typography>
            <Chip
              label={isConnected ? 'Live' : 'Offline'}
              color={isConnected ? 'success' : 'error'}
              size="small"
            />
          </Box>
          <Alert severity="info" sx={{ mt: 1 }}>
            <Typography variant="body1">
              <strong>👋 Welcome Driver!</strong> You can view your personal fuel history below.
            </Typography>
          </Alert>
        </Paper>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <Card sx={{ bgcolor: '#e3f2fd' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <LocalGasStation sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6">My Total Fuel</Typography>
                </Box>
                <Typography variant="h3">{Math.round(stats.myTotalFuel)} L</Typography>
                <Typography variant="caption" color="textSecondary">
                  Total fuel you have received
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card sx={{ bgcolor: '#e8f5e9' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <AttachMoney sx={{ mr: 1, color: 'success.main' }} />
                  <Typography variant="h6">My Total Cost</Typography>
                </Box>
                <Typography variant="h3">${Math.round(stats.myTotalCost)}</Typography>
                <Typography variant="caption" color="textSecondary">
                  Total cost of fuel you have received
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                My Fueling History ({stats.myTransactions.length} transactions)
              </Typography>
              {stats.myTransactions.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <LocalGasStation sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="body1" color="textSecondary">
                    No transactions found for you yet
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Vehicle</th>
                        <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Fuel Type</th>
                        <th style={{ padding: '10px', textAlign: 'right', borderBottom: '2px solid #ddd' }}>Quantity</th>
                        <th style={{ padding: '10px', textAlign: 'right', borderBottom: '2px solid #ddd' }}>Amount</th>
                        <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.myTransactions.map((transaction) => (
                        <tr key={transaction._id} style={{ borderTop: '1px solid #eee' }}>
                          <td style={{ padding: '10px' }}>{transaction.vehicleId?.registrationNumber || 'N/A'}</td>
                          <td style={{ padding: '10px' }}>
                            <Chip label={transaction.fuelType} size="small" color={transaction.fuelType === 'petrol' ? 'info' : 'warning'} />
                          </td>
                          <td style={{ padding: '10px', textAlign: 'right' }}>{transaction.quantity} L</td>
                          <td style={{ padding: '10px', textAlign: 'right' }}>${transaction.totalAmount?.toFixed(2) || '0.00'}</td>
                          <td style={{ padding: '10px' }}>{new Date(transaction.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Box>
    );
  }

  // ADMIN AND OPERATOR VIEW
  return (
    <Box sx={{ flexGrow: 1, p: 3 }}>
      <Paper sx={{ p: 3, mb: 3, bgcolor: '#e3f2fd' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h4">Welcome back, {user?.name}! 👋</Typography>
          <Chip
            label={isConnected ? 'Live' : 'Offline'}
            color={isConnected ? 'success' : 'error'}
            size="small"
          />
        </Box>
        <Typography variant="body1">
          You are logged in as <strong>{user?.role?.toUpperCase()}</strong>
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
          {user?.role === 'admin' && 'You have full access to manage vehicles, drivers, fuel inventory, and view reports.'}
          {user?.role === 'operator' && 'You can dispense fuel, manage vehicles, and view transactions.'}
        </Typography>
      </Paper>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <DirectionsCar color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Vehicles</Typography>
              </Box>
              <Typography variant="h4">{stats.totalVehicles}</Typography>
              <Typography variant="caption" color="textSecondary">
                Total registered vehicles
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <People color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Drivers</Typography>
              </Box>
              <Typography variant="h4">{stats.totalDrivers}</Typography>
              <Typography variant="caption" color="textSecondary">
                Total registered drivers
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <LocalGasStation color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Total Fuel</Typography>
              </Box>
              <Typography variant="h4">{Math.round(stats.totalFuel)} L</Typography>
              <Typography variant="caption" color="textSecondary">
                Total fuel dispensed
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <AttachMoney color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Total Cost</Typography>
              </Box>
              <Typography variant="h4">${Math.round(stats.totalCost)}</Typography>
              <Typography variant="caption" color="textSecondary">
                Total fuel cost
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {user?.role === 'operator' && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <Card sx={{ bgcolor: '#e3f2fd' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <LocalGasStation sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6">My Dispensing Summary</Typography>
                </Box>
                <Typography variant="h4">{Math.round(stats.myTotalFuel)} L</Typography>
                <Typography variant="caption" color="textSecondary">
                  Total fuel you have dispensed
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card sx={{ bgcolor: '#e8f5e9' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <AttachMoney sx={{ mr: 1, color: 'success.main' }} />
                  <Typography variant="h6">My Total Value</Typography>
                </Box>
                <Typography variant="h4">${Math.round(stats.myTotalCost)}</Typography>
                <Typography variant="caption" color="textSecondary">
                  Total value of fuel you have dispensed
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {stats.lowStockAlerts.length > 0 && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12}>
            <Paper sx={{ p: 2, bgcolor: '#fff3e0' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Warning color="warning" sx={{ mr: 1 }} />
                <Typography variant="h6" color="warning">Low Stock Alerts</Typography>
              </Box>
              <Grid container spacing={2}>
                {stats.lowStockAlerts.map((alert) => (
                  <Grid item xs={12} sm={6} md={4} key={alert._id}>
                    <Card sx={{ bgcolor: '#fff3e0' }}>
                      <CardContent>
                        <Typography variant="h6">{alert.fuelType}</Typography>
                        <Typography>Current: {alert.currentStock} L</Typography>
                        <Typography color="error">Minimum: {alert.minStockLevel} L</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </Grid>
        </Grid>
      )}

      {stats.myTransactions.length > 0 && (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Paper sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  {user?.role === 'admin' ? 'All Transactions' : 'My Dispensing Activity'}
                  ({stats.myTransactions.length} transactions)
                </Typography>
                <Button size="small" onClick={() => window.location.href = '/transactions'}>
                  View All →
                </Button>
              </Box>
              <Box sx={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Vehicle</th>
                      <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Driver</th>
                      <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Fuel Type</th>
                      <th style={{ padding: '10px', textAlign: 'right', borderBottom: '2px solid #ddd' }}>Quantity</th>
                      <th style={{ padding: '10px', textAlign: 'right', borderBottom: '2px solid #ddd' }}>Amount</th>
                      <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.myTransactions.map((transaction) => (
                      <tr key={transaction._id} style={{ borderTop: '1px solid #eee' }}>
                        <td style={{ padding: '10px' }}>{transaction.vehicleId?.registrationNumber || 'N/A'}</td>
                        <td style={{ padding: '10px' }}>{transaction.driverId?.name || 'N/A'}</td>
                        <td style={{ padding: '10px' }}>
                          <Chip label={transaction.fuelType} size="small" color={transaction.fuelType === 'petrol' ? 'info' : 'warning'} />
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right' }}>{transaction.quantity} L</td>
                        <td style={{ padding: '10px', textAlign: 'right' }}>${transaction.totalAmount?.toFixed(2) || '0.00'}</td>
                        <td style={{ padding: '10px' }}>{new Date(transaction.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Box>
  );
};

export default Dashboard;