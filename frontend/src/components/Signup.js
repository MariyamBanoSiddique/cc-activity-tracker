import React, { useState } from "react";
import axios from "../axiosConfig";
import { useNavigate, Link } from "react-router-dom";
import "./AuthForm.css";

function Signup() {
  const [role, setRole] = useState("student"); 
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [studentClass, setStudentClass] = useState("1st Year");
  const [msg, setMsg] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
  e.preventDefault();
  setMsg("");
  setSuccess(false);
  setLoading(true);

  try {
    const payload = {
      role,
      username,
      email,
      password,
      student_class: role === "student" ? studentClass : null,
    };

    const response = await axios.post("/signup", payload);

    setSuccess(true);
    setMsg(response.data.message || "Signup successful! Redirecting to login…");

    // Redirect after 1.2s
    setTimeout(() => navigate("/login"), 1200);

  } catch (err) {
    setSuccess(false);
    setMsg(err.response?.data?.message || "Server error");
  } finally {
    setLoading(false);
  }
};
  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Signup</h2>
        {msg && (
          <p className={success ? "success-message" : "error-message"}>{msg}</p>
        )}

        <form onSubmit={handleSignup}>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>

          <input type="text" placeholder="Username" required value={username} onChange={(e) => setUsername(e.target.value)} />
          <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" placeholder="Password" required value={password} onChange={(e) => setPassword(e.target.value)}/>

          {role === "student" && (
            <select required value={studentClass} onChange={(e) => setStudentClass(e.target.value)} >
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
            </select>
          )}

          <button type="submit" disabled={loading}> {loading ? "Signing up…" : "Signup"} </button>
        </form>
        <p>Already have an account? <Link to="/login">Login</Link></p>
      </div>
    </div>
  );
}

export default Signup;
