import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from './firebase';
import { ref, get, onValue, update, push, remove } from 'firebase/database';
import Login from './Login';
import Dashboard from './Dashboard';
import SeatingApp from './SeatingApp';
import Conferences from './Conferences';
import Sales from './Sales';
import Procurement from './Procurement';
import Summary from './Summary';
import TaskList from './TaskList';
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


 if (loadingAuth) {
   return <div className="loading-screen">Authenticating...</div>;
 }


 if (!user) {
   return <Login />;
 }
  if (userRole === 'task') {
   if (loadingTasks) {
     return <div className="loading-screen">Loading Tasks...</div>;
   }
   return (
     <div className="App">
       <TaskList tasks={tasks} onTaskComplete={handleTaskComplete} userRole="task" />
     </div>
   );
 }


 // Admin users see the modular application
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
     case 'summary':
       return <Summary onNavigate={setCurrentModule} />;
     default:
       return <Dashboard onNavigate={setCurrentModule} />;
   }
 };


 return (
   <div className="App">
     {renderModule()}
   </div>
 );
}


export default App;







