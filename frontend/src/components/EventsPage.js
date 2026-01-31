import React, { useEffect, useState } from "react";
import axios from "../axiosConfig";
import { useNavigate } from "react-router-dom";
import "./EventsPage.css";

const BASE_URL = "http://localhost:5000";

function EventsPage() {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    date: "",
    venue: "",
    organizer: "",
  });
  const [venues, setVenues] = useState([]);
  const [organizers, setOrganizers] = useState([]);
  const navigate = useNavigate();

  // Function to fetch events from backend
  const fetchEvents = () => {
    axios
      .get(`${BASE_URL}/get_events`, { withCredentials: true })
      .then((res) => {
        const eventsData = res.data || [];
        // Use backend data directly
        setEvents(eventsData);
        setFilteredEvents(eventsData);

        const uniqueVenues = [...new Set(eventsData.map((e) => e.venue))];
        const uniqueOrganizers = [...new Set(eventsData.map((e) => e.organizer))];
        setVenues(uniqueVenues);
        setOrganizers(uniqueOrganizers);
      })
      .catch((err) => console.error("Error fetching events:", err));
  };

  // Initial fetch on mount
  useEffect(() => {
    fetchEvents(); // initial fetch
    const interval = setInterval(fetchEvents, 10000); // refresh every 10 sec
    return () => clearInterval(interval); // cleanup on unmount
  }, []);

  // Filters logic
  useEffect(() => {
    let result = events;

    if (filters.search) {
      result = result.filter((e) =>
        e.title.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    if (filters.date) {
      result = result.filter((e) => e.event_date === filters.date);
    }

    if (filters.venue) {
      result = result.filter((e) => e.venue === filters.venue);
    }

    if (filters.organizer) {
      result = result.filter((e) => e.organizer === filters.organizer);
    }

    setFilteredEvents(result);
  }, [filters, events]);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  return (
    <div className="events-page">
      <header className="events-header">
        <h1>{"\uD83D\uDCE3"} Upcoming Events</h1>
        <button className="back-btn" onClick={() => navigate("/mainhome")}>
          {"\u2B05"} Back
        </button>
      </header>

      <div className="filters">
        <input
          type="text"
          name="search"
          placeholder="Search by title..."
          value={filters.search}
          onChange={handleFilterChange}
        />
        <input
          type="date"
          name="date"
          value={filters.date}
          onChange={handleFilterChange}
        />

        <select
          name="venue"
          value={filters.venue}
          onChange={handleFilterChange}
        >
          <option value="">All Venues</option>
          {venues.map((venue, i) => (
            <option key={i} value={venue}>
              {venue}
            </option>
          ))}
        </select>
        <select
          name="organizer"
          value={filters.organizer}
          onChange={handleFilterChange}
        >
          <option value="">All Organizers</option>
          {organizers.map((org, i) => (
            <option key={i} value={org}>
              {org}
            </option>
          ))}
        </select>

        <button
          className="reset-btn"
          onClick={() =>
            setFilters({ search: "", date: "", venue: "", organizer: "" })
          }
        >
          Reset
        </button>
      </div>

      {filteredEvents.length ? (
        <div className="events-grid">
          {filteredEvents.map((event) => (
            <div key={event.id} className="event-card">
              <h2>{event.title}</h2>
              <p>
                <strong>{"\uD83D\uDCCD"} Venue:</strong> {event.venue}
              </p>
              <p>
                <strong>{"\uD83D\uDCC5"} Date:</strong> {event.event_date}{" "}
              </p>
              <p>
                <strong>{"\u23F0"} Time:</strong> {event.event_time}
              </p>
              <p>
                <strong>{"\uD83D\uDC64"} Organizer:</strong> {event.organizer}
              </p>
              <p className="desc"><strong>{'\u{1F4DD}'}  Description: </strong>{event.description}</p>
              <small>Posted at: {event.posted_at}</small>
            </div>
          ))}
        </div>
      ) : (
        <p>No events match your filters.</p>
      )}
    </div>
  );
}

export default EventsPage;
