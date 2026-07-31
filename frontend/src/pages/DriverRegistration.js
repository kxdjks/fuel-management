import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  Stepper,
  Step,
  StepLabel,
  Alert,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  Chip
} from '@mui/material';
import {
  PersonAdd,
  Email,
  Phone,
  Badge,
  QrCode,
  Lock,
  Visibility,
  VisibilityOff,
  DirectionsCar,
  CheckCircle,
  Refresh,
  AutoAwesome,
  ConfirmationNumber
} from '@mui/icons-material';

const DriverRegistration = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isConnected } = useSocket();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [registrationError, setRegistrationError] = useState('');
  const [generatingIds, setGeneratingIds] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    driverId: '',
    rfidCard: '',
    pinCode: '',
    vehicleRegistration: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    vehicleFuelType: 'petrol'
  });
  const [errors, setErrors] = useState({});
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [idsGenerated, setIdsGenerated] = useState(false);
  const [vehicleRegGenerated, setVehicleRegGenerated] = useState(false);

  const steps = ['Personal Information', 'Driver Details', 'Vehicle Information'];

  // Fetch next available IDs when component mounts or when entering step 2
  useEffect(() => {
    if (activeStep === 1 && !idsGenerated) {
      fetchNextIds();
    }
    // Fetch vehicle registration when entering step 3
    if (activeStep === 2 && !vehicleRegGenerated) {
      fetchNextVehicleReg();
    }
  }, [activeStep]);

  const fetchNextIds = async () => {
    try {
      setGeneratingIds(true);
      
      const driverIdRes = await axios.get('/api/drivers/next-driver-id');
      console.log('📊 Next Driver ID response:', driverIdRes.data);
      
      if (driverIdRes.data.success) {
        const driverId = driverIdRes.data.driverId;
        
        const rfidRes = await axios.get('/api/drivers/next-rfid');
        console.log('📊 Next RFID response:', rfidRes.data);
        
        if (rfidRes.data.success) {
          const rfidCard = rfidRes.data.rfidCard;
          
          setFormData(prev => ({
            ...prev,
            driverId: driverId,
            rfidCard: rfidCard
          }));
          setIdsGenerated(true);
          
          console.log(`✅ Generated sequential IDs: ${driverId}, ${rfidCard}`);
        } else {
          throw new Error('Failed to get RFID');
        }
      } else {
        throw new Error('Failed to get Driver ID');
      }
    } catch (error) {
      console.error('❌ Error fetching next IDs:', error);
      toast.error('Failed to generate IDs. Please try again.');
      setRegistrationError('Could not generate IDs. Please click "Regenerate IDs" to try again.');
    } finally {
      setGeneratingIds(false);
    }
  };

  const fetchNextVehicleReg = async () => {
    try {
      setGeneratingIds(true);
      
      const vehicleRegRes = await axios.get('/api/drivers/next-vehicle-reg');
      console.log('📊 Next Vehicle Registration response:', vehicleRegRes.data);
      
      if (vehicleRegRes.data.success) {
        const registrationNumber = vehicleRegRes.data.registrationNumber;
        
        setFormData(prev => ({
          ...prev,
          vehicleRegistration: registrationNumber
        }));
        setVehicleRegGenerated(true);
        
        console.log(`✅ Generated sequential vehicle registration: ${registrationNumber}`);
      } else {
        throw new Error('Failed to get Vehicle Registration');
      }
    } catch (error) {
      console.error('❌ Error fetching next vehicle registration:', error);
      // If API fails, allow manual entry
      toast.warning('Could not auto-generate vehicle registration. Please enter manually.');
    } finally {
      setGeneratingIds(false);
    }
  };

  const handleRegenerateIds = async () => {
    setIdsGenerated(false);
    await fetchNextIds();
    if (formData.driverId) {
      toast.info(`New sequential IDs generated: ${formData.driverId}, ${formData.rfidCard}`);
    }
  };

  const handleRegenerateVehicleReg = async () => {
    setVehicleRegGenerated(false);
    await fetchNextVehicleReg();
    if (formData.vehicleRegistration) {
      toast.info(`New vehicle registration generated: ${formData.vehicleRegistration}`);
    }
  };

  const handleNext = () => {
    let isValid = false;
    if (activeStep === 0) isValid = validateStep1();
    else if (activeStep === 1) isValid = validateStep2();
    else if (activeStep === 2) isValid = validateStep3();
    
    if (isValid) {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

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
      setRegistrationError('');
      return;
    }
    
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    setRegistrationError('');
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
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};
    if (!formData.driverId) newErrors.driverId = 'Driver ID is required';
    if (!formData.rfidCard) newErrors.rfidCard = 'RFID card number is required';
    if (!formData.pinCode) newErrors.pinCode = 'PIN code is required';
    else if (formData.pinCode.length < 4) newErrors.pinCode = 'PIN must be at least 4 digits';
    else if (formData.pinCode.length > 6) newErrors.pinCode = 'PIN must be at most 6 digits';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep3 = () => {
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

  const handleSubmit = async () => {
    if (!validateStep3()) return;
    
    setLoading(true);
    setRegistrationError('');
    
    try {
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
      
      console.log('📥 Driver registration response:', driverResponse.data);
      
      if (driverResponse.data.success) {
        const token = driverResponse.data.token;
        localStorage.setItem('token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        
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
        toast.success('🎉 Registration successful! You can now login.');
        
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      }
    } catch (error) {
      console.error('❌ Registration error:', error);
      console.error('Error response:', error.response?.data);
      
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      
      const errorMessage = error.response?.data?.message || 'Registration failed. Please try again.';
      setRegistrationError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                Personal Information
              </Typography>
              <Divider sx={{ mb: 2 }} />
            </Grid>
            <Grid item xs={12}>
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
            <Grid item xs={12}>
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
                type={showPassword ? 'text' : 'password'}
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
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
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
                type={showPassword ? 'text' : 'password'}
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
          </Grid>
        );
      
      case 1:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6">
                  Driver Details
                </Typography>
                <Button
                  size="small"
                  startIcon={<Refresh />}
                  onClick={handleRegenerateIds}
                  variant="outlined"
                  disabled={generatingIds}
                >
                  {generatingIds ? 'Generating...' : 'Regenerate IDs'}
                </Button>
              </Box>
              <Divider sx={{ mb: 2 }} />
              <Alert severity="info" sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <AutoAwesome sx={{ mr: 1 }} />
                  Driver ID and RFID Card numbers are auto-generated sequentially.
                  {formData.driverId && (
                    <Chip 
                      label={`Next: ${formData.driverId}`} 
                      size="small" 
                      color="primary" 
                      sx={{ ml: 1 }}
                    />
                  )}
                </Box>
              </Alert>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Driver ID"
                name="driverId"
                value={formData.driverId}
                onChange={handleChange}
                error={!!errors.driverId}
                helperText={errors.driverId || `Sequential ID (DRV001, DRV002, ...)`}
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
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="RFID Card Number"
                name="rfidCard"
                value={formData.rfidCard}
                onChange={handleChange}
                error={!!errors.rfidCard}
                helperText={errors.rfidCard || 'Sequential RFID number'}
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <QrCode />
                    </InputAdornment>
                  ),
                  readOnly: true
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="PIN Code"
                name="pinCode"
                type="password"
                value={formData.pinCode}
                onChange={handleChange}
                error={!!errors.pinCode}
                helperText={errors.pinCode || '4-6 digit PIN for authentication'}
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
          </Grid>
        );
      
      case 2:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6">
                  Vehicle Information
                </Typography>
                <Button
                  size="small"
                  startIcon={<Refresh />}
                  onClick={handleRegenerateVehicleReg}
                  variant="outlined"
                  disabled={generatingIds}
                >
                  {generatingIds ? 'Generating...' : 'Regenerate Vehicle Reg'}
                </Button>
              </Box>
              <Divider sx={{ mb: 2 }} />
              <Alert severity="info" sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <ConfirmationNumber sx={{ mr: 1 }} />
                  Vehicle registration number is auto-generated sequentially.
                  {formData.vehicleRegistration && (
                    <Chip 
                      label={`Next: ${formData.vehicleRegistration}`} 
                      size="small" 
                      color="primary" 
                      sx={{ ml: 1 }}
                    />
                  )}
                </Box>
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
                helperText={errors.vehicleRegistration || 'Sequential registration (VH001, VH002, ...)'}
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <DirectionsCar />
                    </InputAdornment>
                  ),
                  readOnly: true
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
          </Grid>
        );
      
      default:
        return 'Unknown step';
    }
  };

  if (registrationSuccess) {
    return (
      <Container maxWidth="sm">
        <Box sx={{ mt: 8, textAlign: 'center' }}>
          <Paper sx={{ p: 4 }}>
            <CheckCircle sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
            <Typography variant="h4" gutterBottom>
              Registration Successful! 🎉
            </Typography>
            <Typography variant="body1" color="textSecondary" sx={{ mb: 1 }}>
              Your driver account has been created successfully.
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              Driver ID: <strong>{formData.driverId}</strong> | RFID Card: <strong>{formData.rfidCard}</strong>
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              Vehicle Registration: <strong>{formData.vehicleRegistration}</strong>
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              You will be redirected to the login page.
            </Typography>
            <CircularProgress size={30} />
          </Paper>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Paper sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
            <PersonAdd sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
            <Typography variant="h4" component="h1">
              Driver Registration
            </Typography>
          </Box>

          <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
            Register as a driver to start tracking your fuel usage. You will receive
            credentials for RFID login at fuel stations.
          </Typography>

          {registrationError && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {registrationError}
            </Alert>
          )}

          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          <Box sx={{ mt: 2 }}>
            {getStepContent(activeStep)}
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
            {activeStep > 0 && (
              <Button onClick={handleBack} sx={{ mr: 1 }}>
                Back
              </Button>
            )}
            {activeStep < steps.length - 1 ? (
              <Button
                variant="contained"
                onClick={handleNext}
                disabled={loading}
              >
                Next
              </Button>
            ) : (
              <Button
                variant="contained"
                color="primary"
                onClick={handleSubmit}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : null}
              >
                {loading ? 'Registering...' : 'Register'}
              </Button>
            )}
          </Box>

          <Divider sx={{ my: 3 }} />
          
          <Typography variant="body2" align="center" color="textSecondary">
            Already have an account? <a href="/login" style={{ color: '#1976d2' }}>Login here</a>
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default DriverRegistration;