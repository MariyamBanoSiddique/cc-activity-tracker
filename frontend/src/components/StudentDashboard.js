import React, { useState, useEffect } from "react";
import axios from "../axiosConfig";
import { useNavigate } from "react-router-dom";
import "./StudentDashboard.css";

const BASE_URL = "http://localhost:5000";

function StudentDashboard() {
  const [activities, setActivities] = useState([]);
  const [previewFile, setPreviewFile] = useState(null);
  const [studentInfo, setStudentInfo] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    axios
      .get(`${BASE_URL}/check_session`, { withCredentials: true })
      .then((res) => {
        if (!res.data.role || res.data.role !== "student") {
          return navigate("/login");
        }
        setStudentInfo(res.data);
        fetchActivities();
      })
      .catch(() => navigate("/login"));
  }, [navigate]);

  const fetchActivities = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/student/activities`, {
        withCredentials: true,
      });
      setActivities(res.data || []);
    } catch (err) {
      console.error("Error fetching activities:", err);
    }
  };

  return (
    <div className="student-dashboard">
      <div className="dashboard-top">
        <button className="back-btn" onClick={() => navigate(-1)}>{"\u2190"} Back </button>
        {studentInfo && (
          <div className="student-header">
            <h2>Hey {studentInfo.username} {"\uD83D\uDC4B"}</h2>
            <div className="activities-list">
              <div className="student-info">
                <p><strong>Class:</strong> {studentInfo.student_class}</p>
                <p><strong>Email:</strong> {studentInfo.email}</p>
              </div>
            </div>
          </div>
        )}
      </div>
      <h2 className="section-title">My Activities</h2>
      {activities.length === 0 ? (
        <p className="no-activities">No activities submitted yet.</p>
      ) : (
        <div className="activities-list">
          {activities.map((act) => (
            <div key={act.id} className="activity-card">
              <p><strong>Activity:</strong> {act.activity}</p>
              <p><strong>Class:</strong> {act.student_class}</p>
              <p><strong>Hours:</strong> {act.hours}</p>
              <p><strong>Status:</strong>{" "}
                <span className={`status-tag ${act.status?.toLowerCase()}`}>{act.status || "Pending"}</span></p>
              {act.file_url && (
                <button className="view-attachment-btn" onClick={() => setPreviewFile(act.file_url)}>
                  {"\uD83D\uDCCE"} View Attachment</button>
              )}
            </div>
          ))}
        </div>
      )}
      {previewFile && (
        <div className="preview-overlay">
          <div className="preview-modal">
            <div className="preview-header">
              <h3>{"\uD83D\uDCC4"} File Preview</h3>
            </div>
            <div className="preview-content">
              <iframe src={`${BASE_URL}/uploads/${previewFile}`} className="preview-iframe"title="File Preview" />
            </div>
            <div className="preview-footer">
              <button className="preview-ok-btn"onClick={() => setPreviewFile(null)}>OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDashboard;
