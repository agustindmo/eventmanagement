import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from './firebase';
import { ref, get, onValue, update } from 'firebase/database';
import Login from './Login';
import Dashboard from './Dashboard';
import SeatingApp from './SeatingApp';
import Conferences from './Conferences';
import Sales from './Sales';
import Procurement from './Procurement';
// import Summary from './Summary'; // Merged into Dashboard, can be removed
import TaskList from './TaskList';
import Sidebar from './Sidebar';
import EventSetup from './EventSetup';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [currentModule, setCurrentModule] = useState('dashboard');
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRoleRef = ref(db, `users/${currentUser.uid}/role`);
        const snapshot = await get(userRoleRef);
        const role = snapshot.val() || 'admin';
        setUserRole(role);

        if (role === 'task') {
          setLoadingTasks(true);
          const tasksRef = ref(db, 'tasks');
          onValue(tasksRef, (snapshot) => {
            const tasksData = snapshot.val() ? Object.values(snapshot.val()).sort((a, b) => a.order - b.order) : [];
            setTasks(tasksData);
            setLoadingTasks(false);
          });
        }
      } else {
        setUserRole(null);
      }
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  const handleTaskComplete = async (task) => {
    const updates = {};
    updates[`/seats/${task.seatId}/status`] = 'taken';
    updates[`/seats/${task.seatId}/taskPending`] = null;
    updates[`/tasks/${task.key}`] = null;
    await update(ref(db), updates);
  };

  const handleLogout = () => {
    signOut(auth);
  };

  if (loadingAuth) {
    return <div className="loading-screen">Iniciando BTM26...</div>;
  }

  if (!user) {
    return <Login />;
  }

  if (userRole === 'task') {
    if (loadingTasks) {
      return <div className="loading-screen">Cargando Tareas...</div>;
    }
    return (
      <div className="App task-view-only">
        <TaskList tasks={tasks} onTaskComplete={handleTaskComplete} userRole="task" />
        <button className="logout-float-btn" onClick={handleLogout}>Salir</button>
      </div>
    );
  }

  // Helper to render the correct component
  const renderModule = () => {
    switch (currentModule) {
      case 'seating':
        return <SeatingApp onNavigate={setCurrentModule} />;
      case 'conferences':
        return <Conferences onNavigate={setCurrentModule} />;
      case 'sales':
        return <Sales onNavigate={setCurrentModule} />;
      case 'procurement':
        return <Procurement onNavigate={setCurrentModule} />;
      case 'setup':
        return <EventSetup onNavigate={setCurrentModule} />;
      default:
        return <Dashboard onNavigate={setCurrentModule} />;
    }
  };

  return (
    <div className="App app-layout">
      <Sidebar 
        currentModule={currentModule} 
        onNavigate={setCurrentModule} 
        onLogout={handleLogout}
      />
      <main className="main-content">
        {renderModule()}
      </main>
    </div>
  );
}

export default App;