import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  TextField,
  Button,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Alert
} from '@mui/material';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Download, Refresh } from '@mui/icons-material';

const Reports = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [filters, setFilters] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch transactions directly instead of using the report endpoint
      const res = await axios.get('/api/transactions', {
        params: {
          startDate: filters.startDate,
          endDate: filters.endDate,
          limit: 1000
        }
      });
      
      console.log('Transactions response:', res.data);
      
      if (res.data.success && res.data.data) {
        setTransactions(res.data.data);
        processReportData(res.data.data);
      } else {
        setTransactions([]);
        setError('No transaction data found');
        // Set default data for demo
        setDefaultReportData();
      }
    } catch (error) {
      console.error('Error fetching report:', error);
      setError('Failed to load report data');
      toast.error('Failed to load report');
      // Set default data for demo
      setDefaultReportData();
    } finally {
      setLoading(false);
    }
  };

  const processReportData = (data) => {
    // Process the data for charts
    const totalFuel = data.reduce((sum, t) => sum + (t.quantity || 0), 0);
    const totalCost = data.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    
    // Group by date for trend
    const dateGroups = {};
    data.forEach(t => {
      const date = new Date(t.createdAt).toISOString().split('T')[0];
      if (!dateGroups[date]) {
        dateGroups[date] = { date, fuel: 0, cost: 0, count: 0 };
      }
      dateGroups[date].fuel += t.quantity || 0;
      dateGroups[date].cost += t.totalAmount || 0;
      dateGroups[date].count += 1;
    });
    
    const chartData = Object.values(dateGroups).sort((a, b) => a.date.localeCompare(b.date));
    
    // Group by fuel type
    const fuelTypeData = {};
    data.forEach(t => {
      const type = t.fuelType || 'unknown';
      if (!fuelTypeData[type]) {
        fuelTypeData[type] = 0;
      }
      fuelTypeData[type] += t.quantity || 0;
    });
    
    const pieData = Object.entries(fuelTypeData).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value: Math.round(value)
    }));
    
    setReportData({
      summary: {
        totalFuel,
        totalCost,
        totalTransactions: data.length,
        averageFuel: data.length > 0 ? totalFuel / data.length : 0
      },
      chartData,
      pieData
    });
  };

  const setDefaultReportData = () => {
    // Create demo data for the report
    const demoTransactions = [
      { fuelType: 'petrol', quantity: 45, totalAmount: 54, createdAt: new Date() },
      { fuelType: 'diesel', quantity: 60, totalAmount: 66, createdAt: new Date() },
      { fuelType: 'petrol', quantity: 30, totalAmount: 36, createdAt: new Date() }
    ];
    
    processReportData(demoTransactions);
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleRefresh = () => {
    fetchReport();
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const summary = reportData?.summary || { totalFuel: 0, totalCost: 0, totalTransactions: 0 };
  const chartData = reportData?.chartData || [];
  const pieData = reportData?.pieData || [];

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Reports & Analytics</Typography>
        <Button 
          variant="outlined" 
          startIcon={<Refresh />}
          onClick={handleRefresh}
        >
          Refresh
        </Button>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error} - Showing demo data
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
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
          <Grid item xs={12} md={4}>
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
          <Grid item xs={12} md={4}>
            <Button 
              fullWidth 
              variant="contained" 
              onClick={fetchReport}
              sx={{ height: 56 }}
            >
              Generate Report
            </Button>
          </Grid>
        </Grid>
      </Paper>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Fuel
              </Typography>
              <Typography variant="h4">{Math.round(summary.totalFuel)} L</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Cost
              </Typography>
              <Typography variant="h4">${Math.round(summary.totalCost)}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Transactions
              </Typography>
              <Typography variant="h4">{summary.totalTransactions}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Fuel Consumption Trend
            </Typography>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="fuel" stroke="#8884d8" name="Fuel (L)" />
                  <Line type="monotone" dataKey="cost" stroke="#82ca9d" name="Cost ($)" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
                <Typography color="textSecondary">No data available</Typography>
              </Box>
            )}
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Fuel Type Distribution
            </Typography>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
                <Typography color="textSecondary">No data available</Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Reports;