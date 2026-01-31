import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';

function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-page">
      <header className="hero">
        <h1>{"\uD83C\uDF93"} CC Activity Tracker</h1>
        <p>Track and Boost Your Co-Curricular Journey!</p>
      </header>

      <section className="section intro">
        <h2>{"\u2728"} Why Use This Platform?</h2>
        <p>Easily manage and showcase your achievements beyond the classroom — digitally and securely!</p>
      </section>

      <section className="section quick-links">
        <h2>{"\uD83D\uDCCE"} Quick Links</h2>
        <div className="buttons">
          <button onClick={() => navigate('/login')}>{"\uD83D\uDCE5"} Submit Activity</button>
          <button onClick={() => navigate('/login')}>{"\uD83D\uDC64"} My Dashboard</button>
          <button onClick={() => navigate('/login')}>{"\uD83D\uDCE2"} Event Announcements</button>
          <button onClick={() => navigate('/login')}>{"\uD83D\uDD13"} Login</button>
          <button onClick={() => navigate('/signup')}>{"\u2795"} SignUp</button>
        </div>
      </section>

      <section className="section features">
        <h2>{"\u2728"} Platform Features</h2>
        <div className="feature-grid">
          <div className="feature-card">{"\uD83D\uDCC5"} Event Listings</div>
          <div className="feature-card">{"\uD83D\uDCDD"} Submissions with Proof</div>
          <div className="feature-card">{"\u2705"} Admin Approval System</div>
          <div className="feature-card">{"\uD83D\uDCCA"} Track Your Activity</div>
          <div className="feature-card">{"\uD83C\uDFC6"} Awards & Points</div>
          <div className="feature-card">{"\uD83D\uDCC2"} Exportable Records</div>
        </div>
      </section>

      <section className="section events">
        <h2>{"\uD83D\uDCF0"} Upcoming Events</h2>
        <ul className="event-list">
          <li><strong>{"\uD83C\uDFA4"} Debate Competition</strong> - July 15, 2025</li>
          <li><strong>{"\uD83C\uDFA8"} Art Fest</strong> - August 2, 2025</li>
          <li><strong>{"\uD83C\uDFB6"} Music Night</strong> - August 20, 2025</li>
        </ul>
      </section>

      <section className="section testimonials">
        <h2>{"\uD83D\uDCAC"} Student Testimonials</h2>
        <div className="testimonial-grid">
          <div className="testimonial">
            <p>"This tracker helped me keep all my certificates and records organized!"</p>
            <span>— Ayesha (BSc CS)</span>
          </div>
          <div className="testimonial">
            <p>"Best part of our college system. Admin approval is so smooth now."</p>
            <span>— Rohan (BA English)</span>
          </div>
          <div className="testimonial">
            <p>"I used this for my internship application. Everything was verified!"</p>
            <span>— Fatima (BCom)</span>
          </div>
        </div>
      </section>

      <footer className="footer">
        <p>&copy; 2025 CC Activity Tracker | Designed for Students</p>
      </footer>
    </div>
  );
}

export default Home;
