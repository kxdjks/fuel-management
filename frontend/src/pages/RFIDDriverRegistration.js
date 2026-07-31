import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  Divider,
  Alert,
  CircularProgress,
  Chip,
  Stepper,
  Step,
  StepLabel,
  IconButton,
  InputAdornment
} from '@mui/material';
import {
  QrCodeScanner,
  PersonAdd,
  Email,
  Phone,
  Badge,
  Lock,
  DirectionsCar,
  CheckCircle,
  Refresh,
  AutoAwesome,
  Save,
  Clear
} from '@mui/icons-material';

const RfidRegistration = () => {
  const { user, isAdmin, isOperator } = useAuth();
  const socketContext = useSocket();
const socket = socketContext?.socket || null;
const isConnected = socketContext?.isConnected || false;
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState({
    // Driver Information
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    driverId: '',
    rfidCard: '',
    pinCode: '',
    // Vehicle Information
    vehicleRegistration: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    vehicleFuelType: 'petrol'
  });
  const [errors, setErrors] = useState({});
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [scannedDriver, setScannedDriver] = useState(null);
  const [isRfidMode, setIsRfidMode] = useState(false);

  const steps = ['Driver Information', 'Vehicle Details'];

  // Generate IDs
  const generateDriverId = () => {
    const prefix = 'DRV';
    const random = Math.floor(10000 + Math.random() * 90000);
    return `${prefix}${random}`;
  };

  const generateRfidCard = () => {
    const prefix = 'RFID';
    const random = Math.floor(100000 + Math.random() * 900000);
    return `${prefix}${random}`;
  };

  // Auto-generate IDs when component loads
  useEffect(() => {
    if (!formData.driverId) {
      setFormData(prev => ({
        ...prev,
        driverId: generateDriverId(),
        rfidCard: generateRfidCard()
      }));
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name === 'phone') {
      const cleaned = value.replace(/\D/g, '');
      if (cleaned.length <= 10) {
        setFormData(prev => ({ ...prev, [name]: cleaned }));
      }
      if (errors[name]) {
        setErrors(prev => ({ ...prev, [name]: '' }));
      }
      return;
    }
    
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleRfidScan = () => {
    setScanning(true);
    // Simulate RFID scan - in production, this would read from an RFID reader
    setTimeout(() => {
      const rfidNumber = `RFID${String(Math.floor(100000 + Math.random() * 900000)).padStart(6, '0')}`;
      setFormData(prev => ({ ...prev, rfidCard: rfidNumber }));
      setScannedDriver({
        name: 'Scanned Driver',
        rfidCard: rfidNumber,
        timestamp: new Date().toLocaleString()
      });
      setScanning(false);
      toast.success(`RFID Card scanned: ${rfidNumber}`);
    }, 1500);
  };

  const handleRegenerateIds = () => {
    setFormData(prev => ({
      ...prev,
      driverId: generateDriverId(),
      rfidCard: generateRfidCard()
    }));
    toast.info('New Driver ID and RFID Card generated!');
  };

  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.name) newErrors.name = 'Full name is required';
    if (!formData.email) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (!formData.phone) newErrors.phone = 'Phone number is required';
    else if (formData.phone.length !== 10) newErrors.phone = 'Phone number must be exactly 10 digits';
    if (!formData.rfidCard) newErrors.rfidCard = 'RFID card is required';
    if (!formData.pinCode) newErrors.pinCode = 'PIN code is required';
    else if (formData.pinCode.length < 4) newErrors.pinCode = 'PIN must be at least 4 digits';
    else if (formData.pinCode.length > 6) newErrors.pinCode = 'PIN must be at most 6 digits';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};
    if (!formData.vehicleRegistration) newErrors.vehicleRegistration = 'Vehicle registration is required';
    if (!formData.vehicleMake) newErrors.vehicleMake = 'Vehicle make is required';
    if (!formData.vehicleModel) newErrors.vehicleModel = 'Vehicle model is required';
    if (!formData.vehicleYear) newErrors.vehicleYear = 'Vehicle year is required';
    else if (formData.vehicleYear < 1900 || formData.vehicleYear > 2030) {
      newErrors.vehicleYear = 'Please enter a valid year';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (activeStep === 0) {
      if (validateStep1()) {
        setActiveStep(1);
      }
    }
  };

  const handleBack = () => {
    setActiveStep(0);
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    
    setLoading(true);
    
    try {
      // Register the driver
      const driverData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        role: 'driver',
        driverId: formData.driverId,
        rfidCard: formData.rfidCard,
        pinCode: formData.pinCode
      };

      console.log('📤 Registering driver:', driverData);
      
      const driverResponse = await axios.post('/api/auth/register', driverData);
      
      if (driverResponse.data.success) {
        const token = driverResponse.data.token;
        localStorage.setItem('token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        
        // Register the vehicle
        const vehicleData = {
          registrationNumber: formData.vehicleRegistration.toUpperCase(),
          make: formData.vehicleMake,
          model: formData.vehicleModel,
          year: parseInt(formData.vehicleYear),
          fuelType: formData.vehicleFuelType,
          tankCapacity: 60,
          assignedDriver: driverResponse.data.user.id
        };

        console.log('📤 Registering vehicle:', vehicleData);
        
        await axios.post('/api/vehicles', vehicleData);
        
        localStorage.removeItem('token');
        delete axios.defaults.headers.common['Authorization'];
        
        setRegistrationSuccess(true);
        toast.success('🎉 Driver registered successfully with RFID!');
        
        // Reset form after 3 seconds
        setTimeout(() => {
          setRegistrationSuccess(false);
          setActiveStep(0);
          setFormData({
            name: '',
            email: '',
            password: '',
            confirmPassword: '',
            phone: '',
            driverId: generateDriverId(),
            rfidCard: generateRfidCard(),
            pinCode: '',
            vehicleRegistration: '',
            vehicleMake: '',
            vehicleModel: '',
            vehicleYear: '',
            vehicleFuelType: 'petrol'
          });
          setScannedDriver(null);
        }, 3000);
      }
    } catch (error) {
      console.error('❌ Registration error:', error);
      toast.error(error.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClearForm = () => {
    if (window.confirm('Are you sure you want to clear the form?')) {
      setFormData({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        phone: '',
        driverId: generateDriverId(),
        rfidCard: generateRfidCard(),
        pinCode: '',
        vehicleRegistration: '',
        vehicleMake: '',
        vehicleModel: '',
        vehicleYear: '',
        vehicleFuelType: 'petrol'
      });
      setScannedDriver(null);
      setErrors({});
      toast.info('Form cleared');
    }
  };

  if (registrationSuccess) {
    return (
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <Paper sx={{ p: 4, textAlign: 'center', maxWidth: 500 }}>
          <CheckCircle sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
          <Typography variant="h4" gutterBottom>
            Registration Successful! 🎉
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Driver has been registered with RFID.
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            Driver ID: <strong>{formData.driverId}</strong>
          </Typography>
          <Typography variant="body2" color="textSecondary">
            RFID Card: <strong>{formData.rfidCard}</strong>
          </Typography>
          <CircularProgress size={30} sx={{ mt: 2 }} />
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          <QrCodeScanner sx={{ mr: 1, verticalAlign: 'middle' }} />
          RFID Driver Registration
        </Typography>
        <Chip
          label={isConnected ? 'Live' : 'Offline'}
          color={isConnected ? 'success' : 'error'}
          size="small"
        />
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                {activeStep === 0 ? 'Driver Information' : 'Vehicle Details'}
              </Typography>
              <Box>
                <Button
                  size="small"
                  startIcon={<Refresh />}
                  onClick={handleRegenerateIds}
                  variant="outlined"
                  sx={{ mr: 1 }}
                >
                  Regenerate IDs
                </Button>
                <Button
                  size="small"
                  startIcon={<Clear />}
                  onClick={handleClearForm}
                  variant="outlined"
                  color="error"
                >
                  Clear
                </Button>
              </Box>
            </Box>

            <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
              {steps.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>

            {activeStep === 0 ? (
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <AutoAwesome sx={{ mr: 1 }} />
                      Driver ID and RFID Card are auto-generated. Click "Regenerate IDs" if needed.
                    </Box>
                  </Alert>
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Full Name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    error={!!errors.name}
                    helperText={errors.name}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonAdd />
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Email Address"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    error={!!errors.email}
                    helperText={errors.email}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Email />
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    error={!!errors.password}
                    helperText={errors.password || 'Minimum 6 characters'}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Lock />
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Confirm Password"
                    name="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    error={!!errors.confirmPassword}
                    helperText={errors.confirmPassword}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Lock />
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Phone Number"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    error={!!errors.phone}
                    helperText={errors.phone || 'Exactly 10 digits (e.g., 0912345678)'}
                    required
                    placeholder="0912345678"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Phone />
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Driver ID"
                    name="driverId"
                    value={formData.driverId}
                    onChange={handleChange}
                    error={!!errors.driverId}
                    helperText={errors.driverId}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Badge />
                        </InputAdornment>
                      ),
                      readOnly: true
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="RFID Card"
                    name="rfidCard"
                    value={formData.rfidCard}
                    onChange={handleChange}
                    error={!!errors.rfidCard}
                    helperText={errors.rfidCard}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <QrCodeScanner />
                        </InputAdornment>
                      ),
                      readOnly: true
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="PIN Code"
                    name="pinCode"
                    type="password"
                    value={formData.pinCode}
                    onChange={handleChange}
                    error={!!errors.pinCode}
                    helperText={errors.pinCode || '4-6 digits'}
                    required
                    inputProps={{ maxLength: 6 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Lock />
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={handleNext}
                    disabled={loading}
                  >
                    Next → Vehicle Details
                  </Button>
                </Grid>
              </Grid>
            ) : (
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ mb: 2 }}>
                    Enter the vehicle details for the driver.
                  </Alert>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Vehicle Registration Number"
                    name="vehicleRegistration"
                    value={formData.vehicleRegistration}
                    onChange={handleChange}
                    error={!!errors.vehicleRegistration}
                    helperText={errors.vehicleRegistration || 'e.g., ABC-1234'}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <DirectionsCar />
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Vehicle Make"
                    name="vehicleMake"
                    value={formData.vehicleMake}
                    onChange={handleChange}
                    error={!!errors.vehicleMake}
                    helperText={errors.vehicleMake || 'e.g., Toyota, Ford, Honda'}
                    required
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Vehicle Model"
                    name="vehicleModel"
                    value={formData.vehicleModel}
                    onChange={handleChange}
                    error={!!errors.vehicleModel}
                    helperText={errors.vehicleModel || 'e.g., Camry, F-150, Civic'}
                    required
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Year"
                    name="vehicleYear"
                    type="number"
                    value={formData.vehicleYear}
                    onChange={handleChange}
                    error={!!errors.vehicleYear}
                    helperText={errors.vehicleYear || 'e.g., 2020'}
                    required
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Fuel Type"
                    name="vehicleFuelType"
                    select
                    value={formData.vehicleFuelType}
                    onChange={handleChange}
                    SelectProps={{
                      native: true,
                    }}
                  >
                    <option value="petrol">Petrol</option>
                    <option value="diesel">Diesel</option>
                    <option value="electric">Electric</option>
                    <option value="hybrid">Hybrid</option>
                  </TextField>
                </Grid>

                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={handleBack}
                    >
                      ← Back
                    </Button>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={handleSubmit}
                      disabled={loading}
                      startIcon={loading ? <CircularProgress size={20} /> : <Save />}
                    >
                      {loading ? 'Registering...' : 'Register Driver'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                RFID Scanner
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <QrCodeScanner sx={{ fontSize: 80, color: 'primary.main' }} />
              </Box>
              
              <Button
                fullWidth
                variant="contained"
                size="large"
                onClick={handleRfidScan}
                disabled={scanning}
                startIcon={scanning ? <CircularProgress size={20} /> : <QrCodeScanner />}
                sx={{ mb: 2 }}
              >
                {scanning ? 'Scanning...' : 'Scan RFID Card'}
              </Button>

              {scannedDriver && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    <strong>Card Scanned!</strong>
                  </Typography>
                  <Typography variant="caption" display="block">
                    RFID: {scannedDriver.rfidCard}
                  </Typography>
                  <Typography variant="caption" display="block">
                    Time: {scannedDriver.timestamp}
                  </Typography>
                </Alert>
              )}

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle2" gutterBottom>
                Quick Stats
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="textSecondary">
                  Driver ID:
                </Typography>
                <Typography variant="body2" fontWeight="bold">
                  {formData.driverId || 'Not generated'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="textSecondary">
                  RFID Card:
                </Typography>
                <Typography variant="body2" fontWeight="bold">
                  {formData.rfidCard || 'Not generated'}
                </Typography>
              </Box>
            </CardContent>
          </Card>

          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                📋 How to Use
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                1. Fill in driver details
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                2. Click "Scan RFID Card" to assign RFID
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                3. Add vehicle details
              </Typography>
              <Typography variant="body2" color="textSecondary">
                4. Click "Register Driver"
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default RfidRegistration;