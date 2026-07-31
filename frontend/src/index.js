import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Clear any potentially invalid tokens on app start
const token = localStorage.getItem('token');
if (token) {
  // Validate token format
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      localStorage.removeItem('token');
      console.log('Invalid token format, cleared');
    }
  } catch (e) {
    localStorage.removeItem('token');
    console.log('Invalid token, cleared');
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

reportWebVitals();