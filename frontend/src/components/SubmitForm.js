import React, { useState, useEffect } from "react";
import axios from "../axiosConfig";
import "./SubmitForm.css";

function SubmitForm({ onClose, onSuccess }) {
  const [activity, setActivity] = useState("");
  const [hours, setHours] = useState("");
  const [file, setFile] = useState(null);
  const [studentClass, setStudentClass] = useState("");

  useEffect(() => {
    axios.get("/check_session", { withCredentials: true })
      .then(res => {
        if (res.data.logged_in && res.data.role === "student") {
          setStudentClass(res.data.student_class || "Not Assigned");
        }
      })
      .catch(err => console.error("Error fetching session:", err));}, []);

    const handleSubmit = async (e) => {
      e.preventDefault();

      if (!activity || !file) {
        alert("Please fill in all fields.");
        return;}

  const formData = new FormData();
  formData.append("activity", activity);
  formData.append("hours", hours);
  formData.append("file", file);

  try {
    await axios.post("/activity", formData, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    });

    
    if (window.confirm("Activity submitted successfully! Click OK to return.")) {
      if (onSuccess) onSuccess();
      onClose(); }} 
    catch (err) {
    console.error("Error submitting activity:", err);
    alert("Failed to submit activity.");
  }
};

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2 className="modal-title">Submit Activity</h2>
        <form onSubmit={handleSubmit}>
          <label>Activity Name:
            <input type="text" value={activity} onChange={(e) => setActivity(e.target.value)} required/>
          </label>

          <label><p className="class-info">Class: {studentClass}</p>
            <input type="number" placeholder="Enter hours" value={hours} onChange={(e) => setHours(e.target.value)} required />
          </label>

          <label>Upload File("Only PDF"):
            <input type="file" accept=".pdf" onChange={(e) => setFile(e.target.files[0])} required/>
          </label>

          <div className="modal-buttons">
            <button type="submit" className="submit-btn">Submit</button>
            <button type="button" className="cancel-btn" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SubmitForm;
