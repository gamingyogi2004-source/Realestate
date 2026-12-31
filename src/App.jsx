import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Properties from './pages/Properties';
import PropertyDetail from './pages/PropertyDetail';
import { Login, Register, ForgotPassword, ResetPassword, Forbidden } from './pages/AuthPages';
import Account from './pages/Account';
import Saved from './pages/Saved';
import About from './pages/About';
import Contact from './pages/Contact';
import Dashboard from './pages/dashboard/Dashboard';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Layout({ children }) {
  const { pathname } = useLocation();
  const isAuth = ['/login', '/register', '/forgot-password', '/reset-password'].includes(pathname);
  const isDashboard = pathname.startsWith('/dashboard');
  return (
    <>
      <ScrollToTop />
      {!isAuth && !isDashboard && <Navbar />}
      {children}
      {!isAuth && !isDashboard && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/properties" element={<Properties />} />
              <Route path="/properties/:slug" element={<PropertyDetail />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/forbidden" element={<Forbidden />} />
              <Route path="/saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
              <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute roles={['admin', 'agent']}><Dashboard /></ProtectedRoute>} />
              <Route path="*" element={<Forbidden />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
