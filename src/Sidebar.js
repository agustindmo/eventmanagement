import React from 'react';
import { 
  LayoutDashboard, 
  Armchair, 
  Mic, 
  TrendingUp, 
  ShoppingCart, 
  LogOut,
  Settings 
} from 'lucide-react';
import './Sidebar.css';

function Sidebar({ currentModule, onNavigate, onLogout }) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'seating', label: 'Evento', icon: <Armchair size={20} /> },
    { id: 'conferences', label: 'Conferencias', icon: <Mic size={20} /> },
    { id: 'sales', label: 'Ventas', icon: <TrendingUp size={20} /> },
    { id: 'procurement', label: 'Compras', icon: <ShoppingCart size={20} /> },
    { id: 'setup', label: 'Configuración', icon: <Settings size={20} /> },
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2 className="brand-logo">EventLytiks</h2>
      </div>
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${currentModule === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="nav-item logout-btn" onClick={onLogout}>
          <span className="nav-icon"><LogOut size={20} /></span>
          <span className="nav-label">Salir</span>
        </button>
      </div>
    </div>
  );
}

export default Sidebar;
