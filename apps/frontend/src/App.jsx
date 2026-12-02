import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import PacientesPage from './pages/PacientesPage';
import EstudiosPage from './pages/EstudiosPage';
import PuntoVentaPage from './pages/PuntoVentaPage';
import InventarioPage from './pages/InventarioPage';
import { estaAutenticado } from './services/auth.service.js';

function RutaProtegida({ children }) {
  if (!estaAutenticado()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<RutaProtegida><DashboardPage /></RutaProtegida>} />
        <Route path="/usuarios" element={<RutaProtegida><UsersPage /></RutaProtegida>} />
        <Route path="/pacientes" element={<RutaProtegida><PacientesPage /></RutaProtegida>} />
        <Route path="/estudios" element={<RutaProtegida><EstudiosPage /></RutaProtegida>} />
        <Route path="/punto-venta" element={<RutaProtegida><PuntoVentaPage /></RutaProtegida>} />
        <Route path="/inventario" element={<RutaProtegida><InventarioPage /></RutaProtegida>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
