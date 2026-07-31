import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import PrivateRoute from './components/PrivateRoute';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Vehicles from './pages/Vehicles';
import Drivers from './pages/Drivers';
import FuelInventory from './pages/FuelInventory';
import Transactions from './pages/Transactions';
import Reports from './pages/Reports';
import Stations from './pages/Stations';
import Users from './pages/Users';
import DispenseFuel from './pages/DispenseFuel';
import DriverRegistration from './pages/DriverRegistration';

// Layout
import Layout from './components/Layout';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
});

// Role-based route wrapper
const RoleRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

// Wrapper component to handle redirects
const AppRoutes = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={
        isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
      } />
      <Route path="/register" element={
        isAuthenticated ? <Navigate to="/dashboard" replace /> : <DriverRegistration />
      } />
      <Route path="/" element={<PrivateRoute />}>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" />} />
          
          <Route path="dashboard" element={<Dashboard />} />
          
          <Route path="dispense" element={
            <RoleRoute allowedRoles={['admin', 'operator']}>
              <DispenseFuel />
            </RoleRoute>
          } />
          
          <Route path="vehicles" element={
            <RoleRoute allowedRoles={['admin', 'operator']}>
              <Vehicles />
            </RoleRoute>
          } />
          
          <Route path="drivers" element={
            <RoleRoute allowedRoles={['admin', 'operator']}>
              <Drivers />
            </RoleRoute>
          } />
          
          <Route path="fuel-inventory" element={
            <RoleRoute allowedRoles={['admin', 'operator']}>
              <FuelInventory />
            </RoleRoute>
          } />
          
          <Route path="transactions" element={
            <RoleRoute allowedRoles={['admin', 'operator']}>
              <Transactions />
            </RoleRoute>
          } />
          
          <Route path="reports" element={
            <RoleRoute allowedRoles={['admin', 'operator']}>
              <Reports />
            </RoleRoute>
          } />
          
          <Route path="stations" element={
            <RoleRoute allowedRoles={['admin']}>
              <Stations />
            </RoleRoute>
          } />
          
          <Route path="users" element={
            <RoleRoute allowedRoles={['admin']}>
              <Users />
            </RoleRoute>
          } />
        </Route>
      </Route>
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <SocketProvider>
          <Router>
            <AppRoutes />
            <ToastContainer 
              position="top-right" 
              autoClose={3000} 
              hideProgressBar={false}
              newestOnTop
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="light"
            />
          </Router>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;