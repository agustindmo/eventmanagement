import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { ref, onValue } from 'firebase/database';
import { 
  DollarSign, 
  Users, 
  Store, 
  Wallet, 
  Mic2, 
  Timer,
  LayoutDashboard
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import './Dashboard.css';

function Dashboard() {
  const [stats, setStats] = useState({
    sales: 0,
    participants: 0,
    boothsReserved: 0,
    boothsAvailable: 0,
    budgetAllocated: 0,
    budgetExecuted: 0,
    confEvents: 0,
    confSpeakers: 0
  });
  
  const [eventDate, setEventDate] = useState(null); // Dynamic Date
  const [daysLeft, setDaysLeft] = useState(0);

  useEffect(() => {
    // Fetch Event Date from General Config
    const dateRef = ref(db, 'eventInfo/general/inaugurationDate');
    onValue(dateRef, (snapshot) => {
        if(snapshot.exists()) {
            setEventDate(snapshot.val());
        }
    });

    const fetchData = () => {
      // Sales
      onValue(ref(db, 'sales/booths'), (snapshot) => {
        const data = snapshot.val() || {};
        const booths = Object.values(data);
        const sold = booths.filter(b => b.status === 'Reserved' || b.status === 'Booked');
        const salesTotal = sold.reduce((sum, b) => sum + (parseFloat(b.clientInfo?.price) || 0), 0);
        
        setStats(prev => ({
          ...prev,
          sales: salesTotal,
          participants: sold.length, 
          boothsReserved: sold.length,
          boothsAvailable: booths.filter(b => !b.status || b.status === 'Available').length
        }));
      });

      // Procurement
      onValue(ref(db, 'procurement'), (snapshot) => {
        const data = snapshot.val() || {};
        const items = Object.values(data);
        const allocated = items.reduce((sum, i) => sum + (parseFloat(i.budget) || 0), 0);
        const executed = items
          .filter(i => i.status === 'Confirmed')
          .reduce((sum, i) => sum + (parseFloat(i.offer1_price || 0)), 0);

        setStats(prev => ({ ...prev, budgetAllocated: allocated, budgetExecuted: executed }));
      });

      // Conferences
      onValue(ref(db, 'conferences/events'), (snapshot) => {
        const data = snapshot.val() || {};
        const events = Object.values(data);
        const speakers = new Set();
        events.forEach(e => {
            if(e.participants) e.participants.forEach(p => speakers.add(p.name));
        });

        setStats(prev => ({ ...prev, confEvents: events.length, confSpeakers: speakers.size }));
      });
    };

    fetchData();
  }, []);

  // Recalculate countdown when eventDate changes
  useEffect(() => {
    if (eventDate) {
        const target = new Date(`${eventDate}T09:00:00`);
        const now = new Date();
        const diffTime = target - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        setDaysLeft(diffDays > 0 ? diffDays : 0);
    }
  }, [eventDate]);

  const formatCurrency = (value) => `$${value.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,')}`;

  const boothPieData = [
    { name: 'Reservados', value: stats.boothsReserved },
    { name: 'Disponibles', value: stats.boothsAvailable },
  ];

  const totalStands = stats.boothsReserved + stats.boothsAvailable;

  const eventMetrics = [
    { name: 'Clientes', value: stats.participants },
    { name: 'Conferencias', value: stats.confEvents },
    { name: 'Speakers', value: stats.confSpeakers },
    { name: 'Stands', value: totalStands },
  ];

  const boothColors = ['#6C63FF', '#34D399'];

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-left">
            <div className="header-icon-bg">
              <LayoutDashboard size={28} color="#6C63FF" />
            </div>
            <div className="header-text">
                <h1 className="app-title">Dashboard General</h1>
                <p className="subtitle">Resumen del estado del evento</p>
            </div>
        </div>
        <div className="countdown-widget">
            <div className="countdown-icon"><Timer size={24} /></div>
            <div>
              <span className="days-number">{daysLeft}</span>
              <span className="days-label">{eventDate ? 'Días Restantes' : 'Fecha no definida'}</span>
            </div>
        </div>
      </header>
      
      <div className="stats-grid">
        {/* Sales Card */}
        <div className="stat-card large-card">
          <div className="card-header">
            <h3><DollarSign size={18} /> Ventas Totales</h3>
          </div>
          <div className="card-body">
            <div className="big-number">{formatCurrency(stats.sales)}</div>
            <div className="sub-stat">
                <Users size={16} style={{marginRight: '5px', verticalAlign: 'text-bottom'}}/>
                <span>{stats.participants}</span> Clientes / Partners
            </div>
          </div>
        </div>

        {/* Booths Card */}
        <div className="stat-card">
            <div className="card-header">
                <h3><Store size={18} /> Stands</h3>
            </div>
            <div className="card-body">
                <div className="chart-row">
                    <span className="dot dot-green"></span>
                    <span className="label">Disponibles</span>
                    <span className="value">{stats.boothsAvailable}</span>
                </div>
                <div className="chart-row">
                    <span className="dot dot-blue"></span>
                    <span className="label">Ocupados</span>
                    <span className="value">{stats.boothsReserved}</span>
                </div>
                <div className="mini-progress">
                    <div className="bar" style={{width: `${(stats.boothsReserved / (Math.max(stats.boothsReserved + stats.boothsAvailable, 1))) * 100}%`}}></div>
                </div>
            </div>
        </div>

        {/* Budget Card */}
        <div className="stat-card">
             <div className="card-header">
                <h3><Wallet size={18} /> Presupuesto</h3>
            </div>
            <div className="card-body">
                <div className="budget-row">
                    <span className="label">Asignado:</span>
                    <span className="value">{formatCurrency(stats.budgetAllocated)}</span>
                </div>
                <div className="budget-row">
                    <span className="label">Ejecutado:</span>
                    <span className="value">{formatCurrency(stats.budgetExecuted)}</span>
                </div>
                <div className="mini-progress red-track">
                    <div className="bar red-bar" style={{width: `${Math.min((stats.budgetExecuted / Math.max(stats.budgetAllocated, 1)) * 100, 100)}%`}}></div>
                </div>
            </div>
        </div>

        {/* Conferences Card */}
        <div className="stat-card">
             <div className="card-header">
                <h3><Mic2 size={18} /> Conferencias</h3>
            </div>
            <div className="card-body centered-body">
                <div className="stat-pair">
                    <strong>{stats.confEvents}</strong>
                    <span>Sesiones</span>
                </div>
                <div className="vertical-divider"></div>
                <div className="stat-pair">
                    <strong>{stats.confSpeakers}</strong>
                    <span>Speakers</span>
                </div>
            </div>
        </div>
      </div>
      <div className="chart-grid">
        <div className="chart-panel">
          <div className="panel-header-row">
            <div>
              <h3>Ocupación de Stands</h3>
              <p>Distribución entre espacios disponibles y reservados.</p>
            </div>
            <span className="chart-badge">{totalStands} Stands</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={boothPieData}
                dataKey="value"
                nameKey="name"
                innerRadius="55%"
                outerRadius="90%"
                paddingAngle={5}
              >
                {boothPieData.map((entry, index) => (
                  <Cell key={`cell-${entry.name}`} fill={boothColors[index % boothColors.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`${value}`, 'Stands']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-panel">
          <div className="panel-header-row">
            <div>
              <h3>Impulso del Evento</h3>
              <p>Comparativa rápida de métricas clave.</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={eventMetrics} margin={{ top: 12, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#6C63FF" radius={[12, 12, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
