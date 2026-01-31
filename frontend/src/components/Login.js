import React, { useState } from "react";
import axios from "../axiosConfig";
import { useNavigate, Link } from "react-router-dom";
import "./AuthForm.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student"); // default
  const [studentClass, setStudentClass] = useState("1st Year"); // default
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setMsg("");
    setLoading(true);

    try {
      const payload = {
        email, password, role, student_class: role === "student" ? studentClass : undefined,
      };

      const response = await axios.post("/login", payload);

      if (response.data?.role) {
        sessionStorage.setItem("user", JSON.stringify(response.data));
        sessionStorage.setItem("role", response.data.role);
        if (response.data.class) {
          sessionStorage.setItem("student_class", response.data.class);
        }

        if (response.data.role === "admin") navigate("/admindashboard");
        else if (response.data.role === "student") navigate("/mainhome");
        else setMsg("Unknown role received from server");
      } else if (response.data?.success) {
        navigate("/mainhome");
      } else {
        setMsg(response.data?.error || "Login failed");
      }
    } catch (err) {
      setMsg(err.response?.data?.error || "Server error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Login</h2>
        {msg && <p className="message">{msg}</p>}
        <form onSubmit={handleLogin}>
          <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)}/>
          <input type="password" placeholder="Password" required value={password}  onChange={(e) => setPassword(e.target.value)} />

          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>

          {role === "student" && (
            <select required value={studentClass} onChange={(e) => setStudentClass(e.target.value)} >
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
            </select>
          )}

          <button type="submit" disabled={loading}> {loading ? "Logging in…" : "Login"} </button>
        </form>
        <p> New user? <Link to="/signup">Sign up</Link></p>
      </div>
    </div>
  );
}

export default Login;
