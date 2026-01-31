import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import axios from './axiosConfig';
import EventsPage from "./components/EventsPage"; 
import Home from './components/Home';
import MainHome from './components/MainHome';
import Login from './components/Login';
import Signup from './components/Signup';
import AdminDashboard from './components/AdminDashboard';
import StudentDashboard from "./components/StudentDashboard";
import SubmitForm from './components/SubmitForm';
import Inbox from "./components/Inbox";

function App() {
  const [user, setUser] = useState(null);
  useEffect(() => {
    axios.get("/check_session")
      .then((res) => {
        if (res.data.logged_in) {
          setUser(res.data.user);
        } else {
          setUser(null);
        }
      })
      .catch((err) => console.error("Session check error:", err));
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/mainhome" element={<MainHome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/admindashboard" element={<AdminDashboard />} />
        <Route path="/submit" element={<SubmitForm user={user} />} />
        <Route path="/my-dashboard" element={<StudentDashboard user={user} />} />
        <Route path="/events" element={<EventsPage />} />
         <Route path="/inbox" element={<Inbox />} />
      </Routes>
    </Router>
  );
}

export default App;
