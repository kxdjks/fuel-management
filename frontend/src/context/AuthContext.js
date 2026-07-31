import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Use sessionStorage instead of localStorage
  const getToken = () => sessionStorage.getItem('token');
  const setTokenStorage = (token) => {
    if (token) {
      sessionStorage.setItem('token', token);
    } else {
      sessionStorage.removeItem('token');
    }
  };
  
  const [token, setToken] = useState(getToken());

  // Set axios default header
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  useEffect(() => {
    const validateToken = async () => {
      if (token) {
        await loadUser();
      } else {
        setLoading(false);
      }
    };
    
    validateToken();
    // eslint-disable-next-line
  }, [token]);

  const loadUser = async () => {
    try {
      const response = await axios.get('/api/auth/me');
      setUser(response.data.user);
      setLoading(false);
    } catch (error) {
      console.error('Error loading user:', error);
      sessionStorage.removeItem('token');
      setToken(null);
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
      setLoading(false);
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post('/api/auth/login', { email, password });
      const { token, user } = response.data;
      
      setTokenStorage(token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setToken(token);
      setUser(user);
      
      toast.success('Login successful!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const rfidLogin = async (rfidCard, pinCode) => {
    try {
      const response = await axios.post('/api/auth/rfid-login', { rfidCard, pinCode });
      const { token, user } = response.data;
      
      setTokenStorage(token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setToken(token);
      setUser(user);
      
      toast.success('RFID Login successful!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'RFID Login failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const logout = () => {
    sessionStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
    toast.info('Logged out successfully');
    window.location.href = '/login';
  };

  const value = {
    user,
    loading,
    login,
    rfidLogin,
    logout,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isOperator: user?.role === 'operator' || user?.role === 'admin',
    isDriver: user?.role === 'driver'
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};