import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { ref, onValue } from 'firebase/database';
import { 
  Users, 
  Store, 
  Timer,
  LayoutDashboard,
  Mic2,
  TrendingUp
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

function Dashboard({ onNavigate }) {
  const [stats, setStats] = useState({
    sales: 0,
    participants: 0,
    boothsReserved: 0,
    boothsAvailable: 0,
    sponsorsReserved: 0,
    sponsorsAvailable: 0,
    participantsStands: 0,
    participantsSponsors: 0,
    budgetAllocated: 0,
    budgetExecuted: 0,
    profit: 0,
    confEvents: 0,
    confSpeakers: 0,
    confNat: 0,
    confInt: 0,
  });

  const [eventDate, setEventDate] = useState(null);
  const [daysLeft, setDaysLeft] = useState(0);

  useEffect(() => {
    onValue(ref(db, 'eventInfo/general/inaugurationDate'), (s) => {
      if (s.exists()) setEventDate(s.val());
    });

    onValue(ref(db, 'sales'), (snapshot) => {
      const data = snapshot.val() || {};
      const booths = data.booths ? Object.values(data.booths) : [];
      const sponsors = data.sponsorships ? Object.values(data.sponsorships) : [];

      const boothReserved = booths.filter(b => b.status && b.status !== 'Available');
      const sponsorReserved = sponsors.filter(s => s.status && s.status !== 'Available');

      const boothRevenue = boothReserved.reduce((sum, b) => sum + (parseFloat(b.clientInfo?.price) || parseFloat(b.price) || 0), 0);
      const sponsorRevenue = sponsorReserved.reduce((sum, s) => sum + (parseFloat(s.clientInfo?.price) || parseFloat(s.price) || 0), 0);
      const totalRevenue = boothRevenue + sponsorRevenue;

      setStats(prev => ({
        ...prev,
        sales: totalRevenue,
        participants: boothReserved.length + sponsorReserved.length,
        boothsReserved: boothReserved.length,
        boothsAvailable: booths.length - boothReserved.length,
        sponsorsReserved: sponsorReserved.length,
        sponsorsAvailable: sponsors.length - sponsorReserved.length,
        participantsStands: boothReserved.length,
        participantsSponsors: sponsorReserved.length,
        profit: totalRevenue - prev.budgetExecuted
      }));
    });

    onValue(ref(db, 'procurement'), (snapshot) => {
      const data = snapshot.val() || {};
      const items = Object.values(data);
      const allocated = items.reduce((sum, i) => sum + (parseFloat(i.budget) || 0), 0);
      const executed = items.filter(i => i.status === 'Confirmed').reduce((sum, i) => sum + (parseFloat(i.offer1_price || 0)), 0);
      setStats(prev => ({ ...prev, budgetAllocated: allocated, budgetExecuted: executed, profit: prev.sales - executed }));
    });

    onValue(ref(db, 'conferences/events'), (snapshot) => {
      const data = snapshot.val() || {};
      const events = Object.values(data);
      const speakers = new Set();
      let nat = 0; let intl = 0;
      events.forEach(e => {
        if (e.participants) {
          const arr = Array.isArray(e.participants) ? e.participants : Object.values(e.participants);
          arr.forEach(p => {
            if (p?.name) speakers.add(p.name);
            if (p?.nationality && p.nationality.toLowerCase().includes('int')) intl += 1;
            else if (p?.nationality) nat += 1;
          });
        }
      });
      setStats(prev => ({ ...prev, confEvents: events.length, confSpeakers: speakers.size, confNat: nat, confInt: intl }));
    });
  }, []);

  useEffect(() => {
    if (eventDate) {
      const diff = new Date(`${eventDate}T09:00:00`) - new Date();
      const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
      setDaysLeft(days > 0 ? days : 0);
    }
  }, [eventDate]);

  const formatCurrency = (value) => `$${value.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

  const inventoryData = [
    { name: 'Stands', Reservados: stats.boothsReserved, Disponibles: stats.boothsAvailable },
    { name: 'Auspicios', Reservados: stats.sponsorsReserved, Disponibles: stats.sponsorsAvailable },
  ];

  const financeData = [
    { name: 'Ingresos', monto: stats.sales },
    { name: 'Gasto Ejecutado', monto: stats.budgetExecuted },
    { name: 'Presupuesto', monto: stats.budgetAllocated },
  ];

  const speakerSplit = [
    { name: 'Nacionales', value: stats.confNat || 0 },
    { name: 'Internacionales', value: stats.confInt || 0 },
  ];

  const speakerColors = ['#6366f1', '#22c55e'];

  return (
    <div className="dashboard-container">
      <header className="dashboard-hero">
        <div className="hero-left">
          <div className="eyebrow"><LayoutDashboard size={16}/> Visión general</div>
          <h1>EventLytiks Panel</h1>
          <p>Estado en tiempo real de ventas, agenda y operaciones.</p>
          <div className="hero-chips">
            <span className="chip"><Users size={14}/> Clientes: {stats.participants}</span>
            <span className="chip"><Store size={14}/> Stands vendidos: {stats.boothsReserved}</span>
            <span className="chip"><Mic2 size={14}/> Speakers: {stats.confSpeakers}</span>
          </div>
        </div>
        <div className="hero-right">
          <div className="countdown-widget">
            <div className="countdown-icon"><Timer size={24} /></div>
            <div>
              <span className="days-number">{daysLeft}</span>
              <span className="days-label">{eventDate ? 'Días restantes' : 'Fecha no definida'}</span>
            </div>
          </div>
          <div className="profit-card">
            <p>Utilidad estimada</p>
            <h2>{formatCurrency(Math.max(stats.profit, 0))}</h2>
            <span>Ingresos - ejecutado</span>
          </div>
        </div>
      </header>

      <div className="quick-stats">
        <div className="stat-card">
          <p>Ingresos totales</p>
          <h3>{formatCurrency(stats.sales)}</h3>
          <span><TrendingUp size={14}/> Stand + auspicios</span>
        </div>
        <div className="stat-card">
          <p>Presupuesto asignado</p>
          <h3>{formatCurrency(stats.budgetAllocated)}</h3>
          <span>Ejecutado: {formatCurrency(stats.budgetExecuted)}</span>
        </div>
        <div className="stat-card">
          <p>Conferencias</p>
          <h3>{stats.confEvents}</h3>
          <span>{stats.confSpeakers} speakers ({stats.confNat} nat / {stats.confInt} int)</span>
        </div>
      </div>

      <div className="chart-grid">
        <div className="chart-panel">
          <div className="panel-header-row">
            <div>
              <h3>Inventario Comercial</h3>
              <p>Reservados vs disponibles</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={inventoryData} stackOffset="expand" margin={{ top: 12, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip />
              <Bar dataKey="Reservados" stackId="a" fill="#6366f1" radius={[10, 10, 0, 0]} />
              <Bar dataKey="Disponibles" stackId="a" fill="#22c55e" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mini-legend">
            <span className="pill swatch purple"></span> Reservados
            <span className="pill swatch green"></span> Disponibles
          </div>
        </div>

        <div className="chart-panel">
          <div className="panel-header-row">
            <div>
              <h3>Finanzas rápidas</h3>
              <p>Ingresos vs presupuesto</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={financeData} margin={{ top: 12, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} />
              <Tooltip formatter={(val) => formatCurrency(val)} />
              <Bar dataKey="monto" fill="#2563EB" radius={[12, 12, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-panel slim">
          <div className="panel-header-row">
            <div>
              <h3>Speakers</h3>
              <p>Nacionales vs internacionales</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={speakerSplit} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%">
                {speakerSplit.map((entry, index) => (
                  <Cell key={entry.name} fill={speakerColors[index % speakerColors.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mini-grid">
        <div className="mini-card">
          <h4>Clientes por tipo</h4>
          <div className="split">
            <div><strong>{stats.participantsStands}</strong><span>Stands</span></div>
            <div><strong>{stats.participantsSponsors}</strong><span>Auspicios</span></div>
          </div>
        </div>
        <div className="mini-card">
          <h4>Disponibles</h4>
          <div className="split">
            <div><strong>{stats.boothsAvailable}</strong><span>Stands</span></div>
            <div><strong>{stats.sponsorsAvailable}</strong><span>Auspicios</span></div>
          </div>
        </div>
        <div className="mini-card">
          <h4>Conferencias</h4>
          <div className="split">
            <div><strong>{stats.confEvents}</strong><span>Sesiones</span></div>
            <div><strong>{stats.confSpeakers}</strong><span>Speakers</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
