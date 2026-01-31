import React, { useState, useEffect } from "react";
import "./MainHome.css";
import axios from "../axiosConfig";
import { useNavigate } from "react-router-dom";
import SubmitForm from "./SubmitForm";

axios.defaults.withCredentials = true;
const BASE_URL = "http://localhost:5000";

function MainHome() {
  const [showForm, setShowForm] = useState(false);
  const [eventList, setEventList] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [session, setSession] = useState(null);
  const [summary, setSummary] = useState({
    submitted: 0, approved: 0, pending: 0, rejected: 0,
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0); // 🔹 new state
  const navigate = useNavigate();

  useEffect(() => {
    axios
      .get(`${BASE_URL}/check_session`, { withCredentials: true })
      .then((res) => {
        if (!res.data.logged_in) return navigate("/login");
        if (res.data.role === "admin") setIsAdmin(true);
        else if (res.data.role !== "student") navigate("/login");

        setSession(res.data);
      })
      .catch(() => navigate("/login"));

    fetchEvents();
    fetchSummary();
    fetchUnreadCount();

    // refresh unread count every 10s
    const interval = setInterval(fetchUnreadCount, 10000);
    return () => clearInterval(interval);
  }, [navigate]);

  const fetchEvents = () => {
    axios
      .get(`${BASE_URL}/get_events`, { withCredentials: true })
      .then((res) => setEventList(res.data || []))
      .catch((err) => console.error("Event fetch error:", err));
  };

  const fetchSummary = () => {
    axios
      .get(`${BASE_URL}/get_summary`, { withCredentials: true })
      .then((res) =>
        setSummary(
          res.data || { submitted: 0, approved: 0, pending: 0, rejected: 0 }
        )
      )
      .catch((err) => console.error("Summary fetch error:", err));
  };

  // 🔹 unread inbox messages
  const fetchUnreadCount = () => {
    axios
      .get(`${BASE_URL}/messages/unread_count`, { withCredentials: true })
      .then((res) => setUnreadCount(res.data.count || 0))
      .catch((err) => console.error("Unread count error:", err));
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${BASE_URL}/logout`, {}, { withCredentials: true });
      setSession(null);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Logout failed. Please try again.");
    }
  };

  return (
    <div className="dashboard">
      <button
        className={`hamburger ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <h2>{"\uD83D\uDCCC"} Dashboard</h2>
        {session && (
          <p className="welcome">{"\uD83D\uDC4B"} Hi, {session.username}</p>
        )}
        <nav>
          {!isAdmin && (
            <button onClick={() => setShowForm(true)}>
              {"\uD83D\uDCE4"} Submit Activity
            </button>
          )}
          <button onClick={() => navigate("/my-dashboard")}>
            {"\uD83D\uDCCA"} My Dashboard
          </button>
          <button onClick={() => navigate("/events")}>
            {"\uD83D\uDCE3"} Events
          </button>

         <button
  className={unreadCount > 0 ? "unread" : ""}
  onClick={() => {
    console.log("Inbox clicked. unreadCount before reset:", unreadCount);
    navigate("/inbox");
    setUnreadCount(0);
  }}
>
  {"\uD83D\uDCE8"} Inbox {unreadCount > 0 && `(${unreadCount})`}
</button>


          {session && (
            <button onClick={handleLogout}>{"\uD83D\uDD13"} Logout</button>
          )}
        </nav>
      </aside>

      <main className="main-content">
        <header className="hero">
          <h1>{"\uD83C\uDF93"} CC Activity Tracker</h1>
          <p>Track and Boost Your Co-Curricular Journey!</p>
        </header>

        <section className="summary">
          <div className="summary-card submitted">
            <h3>{summary.submitted}</h3>
            <p>Total Submitted</p>
          </div>
          <div className="summary-card pending">
            <h3>{summary.pending}</h3>
            <p>Pending Approval</p>
          </div>
          <div className="summary-card approved">
            <h3>{summary.approved}</h3>
            <p>Approved Activities</p>
          </div>
          <div className="summary-card rejected">
            <h3>{summary.rejected}</h3>
            <p>Rejected Activities</p>
          </div>
        </section>

        <section className="events">
          <h2>{"\uD83D\uDCC6"} Upcoming Events</h2>
          <ul className="event-list">
            {eventList.length ? (
              eventList.map((event, index) => (
                <li key={index}>
                  <strong>{event.title}</strong> — {event.date}
                  <p>{event.description}</p>
                </li>
              ))
            ) : (
              <li>No events posted yet.</li>
            )}
          </ul>
        </section>

        <footer className="footer">
          <p>&copy; 2025 CC Activity Tracker | Designed for Students</p>
        </footer>
      </main>

      {showForm && (
        <SubmitForm session={session} onClose={() => setShowForm(false)} />
      )}
    </div>
  );
}

export default MainHome;
