import React, { createContext, useState, useEffect } from 'react';
import API from '../api/axios';

export const AuthContext = createContext();

// Native helper to decode JWT payloads without extra dependencies
const decodeToken = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        const decoded = decodeToken(storedToken);
        // Check if token has expired
        if (decoded && decoded.exp * 1000 > Date.now()) {
          setToken(storedToken);
          setUser(decoded);
          
          // Verify profile with backend to keep state fresh
          try {
            const res = await API.get('/auth/profile');
            setUser(res.data);
          } catch (err) {
            console.warn('Token validation on startup failed, logging out:', err.message);
            handleLogout();
          }
        } else {
          // Token expired
          handleLogout();
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const handleRegister = async (name, email, password) => {
    setError(null);
    try {
      const res = await API.post('/auth/register', { name, email, password });
      const { token, user: newUser } = res.data;
      localStorage.setItem('token', token);
      setToken(token);
      setUser(newUser);
      return { success: true };
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Registration failed';
      setError(errMsg);
      return { success: false, error: errMsg };
    }
  };

  const handleLogin = async (email, password) => {
    setError(null);
    try {
      const res = await API.post('/auth/login', { email, password });
      const { token, user: loggedUser } = res.data;
      localStorage.setItem('token', token);
      setToken(token);
      setUser(loggedUser);
      return { success: true };
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Invalid credentials';
      setError(errMsg);
      return { success: false, error: errMsg };
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        isAuthenticated: !!user,
        register: handleRegister,
        login: handleLogin,
        logout: handleLogout,
        setError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
