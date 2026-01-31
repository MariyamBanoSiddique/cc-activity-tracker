import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';
import axios from 'axios';

function AdminDashboard() {
  const [submissions, setSubmissions] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventIdToDelete, setEventIdToDelete] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentActivities, setStudentActivities] = useState([]);
  const [studentTotalHours, setStudentTotalHours] = useState(0); 
  const [previewFile, setPreviewFile] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [inboxTab, setInboxTab] = useState("received");
  const [receivedMessages, setReceivedMessages] = useState([]);
  const [sentMessages, setSentMessages] = useState([]);
  const [newMessage, setNewMessage] = useState({ to: '', subject: '', body: '', file: null });
  const [quotedContent, setQuotedContent] = useState("");
  const [isReply, setIsReply] = useState(false);
  const [eventSearch, setEventSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [adminName, setAdminName] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentSection, setCurrentSection] = useState("all");
  const navigate = useNavigate();
  const unreadCount = receivedMessages.filter(msg => msg.is_read === 0).length;

  const fetchEvents = () => {
    axios.get('http://localhost:5000/get_events', { withCredentials: true })
      .then(res => setEvents(res.data))
      .catch(err => console.error('Error fetching events:', err)); };

  const fetchSubmissions = () => {
    axios.get('http://localhost:5000/admin/view_students_with_submissions', { withCredentials: true })
      .then(res => setSubmissions(res.data))
      .catch(err => console.error('Error fetching submissions:', err));};

  const fetchInbox = () => {
    axios.get('http://localhost:5000/messages/inbox', { withCredentials: true })
      .then(res => setReceivedMessages(res.data))
      .catch(err => console.error("Inbox received error:", err));

    axios.get('http://localhost:5000/messages/sent', { withCredentials: true })
      .then(res => setSentMessages(res.data))
      .catch(err => console.error("Inbox sent error:", err));};

  const filteredEvents = events.filter(ev =>
    ev.title.toLowerCase().includes(eventSearch.toLowerCase()) ||
    ev.id.toString().includes(eventSearch) );

  const filteredStudents = submissions.filter(st =>
    st.username.toLowerCase().includes(studentSearch.toLowerCase()) ||
    st.user_id.toString().includes(studentSearch));
  useEffect(() => {
    fetchEvents();
    fetchSubmissions();
    fetchInbox();

    axios.get('http://localhost:5000/check_session', { withCredentials: true })
      .then(res => {
        if (res.data.logged_in && res.data.role === "admin") {
          setAdminName(res.data.username);}})
      .catch(err => console.error("Error fetching session:", err));}, []);

  const handlePostEvent = () => {
    if (!title || !description || !venue || !eventDate || !eventTime || !organizer) {
      alert("⚠ Please fill all fields");
      return;}

    axios.post('http://localhost:5000/admin/post_event', {
      title,description, venue, event_date: eventDate, event_time: eventTime, organizer, posted_at: new Date().toISOString().slice(0, 19).replace('T', ' ')
    }, { withCredentials: true })
      .then(res => {
        alert(res.data.message || "Event posted successfully!");
        setTitle('');
        setDescription('');
        setVenue('');
        setEventDate('');
        setEventTime('');
        setOrganizer('');
        fetchEvents();
      })
      .catch(() => {
        alert("Failed to post event. Please try again.");});};

  const handleDeleteEvent = () => {
    if (!eventIdToDelete) {
      alert("Please provide Event ID to delete");
      return;}
      const id = Number(eventIdToDelete); // <-- convert to number
  if (isNaN(id)) {
    alert("Event ID must be a number");
    return;
  }
    axios.post('http://localhost:5000/admin/delete_event', { id: eventIdToDelete }, { withCredentials: true })
      .then(res => {
        alert(res.data.message || "Event deleted");
        setEventIdToDelete('');
        fetchEvents();})
      .catch(err => {
        console.error("Delete error:", err);
        alert("Could not delete event."); });};

  const handleStatus = (activityId, status) => {
    axios.post('http://localhost:5000/admin/update_status',
      { activity_id: activityId, status },
      { withCredentials: true }
    )
      .then(() => {
        setStudentActivities(prev =>
          prev.map(act =>
            act.id === activityId ? { ...act, status } : act
          )
        ); fetchSubmissions();
      }).catch(err => console.error('Status error:', err));};

  const viewStudentActivities = (student) => {
    setSelectedStudent(student);
    axios.get(`http://localhost:5000/admin/student_activities/${student.user_id}`, { withCredentials: true })
      .then(res => {
        setStudentActivities(res.data.activities);   
        setStudentTotalHours(res.data.total_hours);  
      }).catch(err => console.error('Error fetching student activities:', err)); };

  const backToAllSubmissions = () => {
    setSelectedStudent(null);
    setStudentActivities([]);
    setStudentTotalHours(0); };

  const handleLogout = () => {
    axios.post('http://localhost:5000/logout', {}, { withCredentials: true })
      .then(() => {
        navigate('/login');
      }).catch(err => console.error('Logout error:', err));};

  const handleSendMessage = () => {
    if (!newMessage.to || !newMessage.subject || (!newMessage.body && !quotedContent)) {
      alert("⚠ Please fill all fields");
      return; }

  const finalContent = quotedContent
    ? newMessage.body + "\n\n" + quotedContent
    : newMessage.body;

  const formData = new FormData();
    formData.append("receiver", newMessage.to);
    formData.append("subject", newMessage.subject);
    formData.append("content", finalContent);
    if (newMessage.file) formData.append("file", newMessage.file);

    axios.post('http://localhost:5000/messages/send', formData, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" }
    })
      .then(res => {
        alert(res.data.message || "Message sent!");
        setNewMessage({ to: '', subject: '', body: '', file: null });
        setQuotedContent("");
        setIsReply(false);
        fetchInbox();
        setInboxTab("sent"); 
      }).catch(err => console.error("Send message error:", err));};

  const handleMenuClick = (section) => {
    setCurrentSection(section);
    setSidebarOpen(false);};

  return (
<div className="admin-dashboard">
  <div className={`sidebar ${sidebarOpen ? "open" : ""}`}>
    <button onClick={() => handleMenuClick("all")}>&#128221; All Sections</button>
    <button onClick={() => handleMenuClick("post-event")}>&#128204; Post Event</button>
    <button onClick={() => handleMenuClick("delete-event")}>&#128465;&#65039; Delete Event</button>
    <button onClick={() => handleMenuClick("all-events")}>&#128197; All Events</button>
    <button onClick={() => handleMenuClick("student-submissions")}>&#128104;&#8205;&#127891; Student Submissions</button>
    <button onClick={() => handleMenuClick("inbox")} className={`inbox-btn ${unreadCount > 0 ? "new-message" : ""}`}>
      &#128229; Inbox {unreadCount > 0 && `(${unreadCount})`}
    </button>
    <button className="logout-btn" onClick={handleLogout}>&#128682; Logout</button>
  </div>

  {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

  <div className="content">
    <div className="dashboard-header">
      <button className="hamburger" onClick={() => setSidebarOpen(!sidebarOpen)}>&#9776;</button>
      <h2>Admin Dashboard</h2>
      <span className="admin-welcome"><h2>&#128075; Welcome, {adminName}</h2></span>
      <button className="logout-btn" onClick={handleLogout}>&#128682; Logout</button>
    </div>

    {(currentSection === "all" || currentSection === "inbox") && (
      <div id="inbox" className="dashboard-section">
        <h3>&#128228; Inbox</h3>
        <div className="inbox-tabs">
          <button onClick={() => setInboxTab("received")} className={inboxTab === "received" ? "active" : ""}>&#128228;&#65039; Received</button>
          <button onClick={() => setInboxTab("sent")} className={inboxTab === "sent" ? "active" : ""}>&#128227; Sent</button>
          <button onClick={() => {
            setInboxTab("create");
            setIsReply(false);
            setNewMessage({ to: '', subject: '', body: '', file: null });
            setQuotedContent("");
          }} className={inboxTab === "create" ? "active" : ""}>&#9993;&#65039; Create</button>
        </div>
        {inboxTab === "received" && (
          <div>
            {receivedMessages.length === 0 ? (
              <p>No received messages.</p>
            ) : (
              receivedMessages.map((msg, i) => (
                <div key={i} className={`message-card ${msg.is_read === 0 ? "unread" : ""}`}
                  onClick={() => {
                    if (msg.is_read === 0) {
                      axios.post(`http://localhost:5000/messages/read/${msg.id}`, {}, { withCredentials: true }).then(() => fetchInbox());
                    }}}>
                  <p><strong>From:</strong> {msg.sender}</p>
                  <p><strong>Subject:</strong> {msg.subject}</p>
                  <p>{msg.content}</p>

                  {msg.file_url && (
                    <button onClick={(e) => { e.stopPropagation(); setPreviewFile(msg.file_url); }}
                     className="view-attachment-btn"> &#128206; View Attachment</button> )}
                  <p><small>{msg.created_at}</small></p>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setNewMessage({
                        to: msg.sender_email || "",
                        subject: `Re: ${msg.subject}`,
                        body: "",
                        file: null,
                      });
                      setQuotedContent(`--- Previous message ---\n${msg.content}`);
                      setIsReply(true);
                      setInboxTab("create");
                    }}> Reply </button>
                </div>
              ))
            )}
          </div>
        )}

        {inboxTab === "sent" && (
          <div>
            {sentMessages.length === 0 ? <p>No sent messages.</p> :
              sentMessages.map((msg, i) => (
                <div key={i} className="message-card">
                  <p><strong>To:</strong> {msg.receiver}</p>
                  <p><strong>Subject:</strong> {msg.subject}</p>
                  <p>{msg.content}</p>
                  {msg.file_url && (
                    <button onClick={() => setPreviewFile(msg.file_url)} className="view-attachment-btn">&#128206; View Attachment</button>
                  )}
                  <p><small>{msg.created_at}</small></p>
                </div>
              ))
            }
          </div>
        )}

        {inboxTab === "create" && (
          <div className="create-message-form">
            <input className="form-input"  type="email" placeholder="To (Receiver email)" value={newMessage.to} 
              onChange={e => setNewMessage({ ...newMessage, to: e.target.value })} 
              readOnly={isReply} />
              
            <input className="form-input"  placeholder="Subject"  value={newMessage.subject} 
              onChange={e => setNewMessage({ ...newMessage, subject: e.target.value })} />

            <textarea className="form-textarea" placeholder="Message" value={newMessage.body} 
              onChange={e => setNewMessage({ ...newMessage, body: e.target.value })}></textarea>

            {quotedContent && (
              <textarea className="form-textarea quoted-box" value={quotedContent} readOnly />
            )}
            <input type="file" onChange={(e) => setNewMessage({ ...newMessage, file: e.target.files[0] })} />
            <button onClick={handleSendMessage}>Send</button>
          </div>
        )}
      </div>
    )}

    {(currentSection === "all" || currentSection === "post-event") && (
      <div id="post-event" className="dashboard-section">
        <h3>Post Event</h3>
        <input className="form-input" placeholder="Event Title" value={title} onChange={e => setTitle(e.target.value)} />
        <textarea className="form-textarea" placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} />
        <input className="form-input" placeholder="Venue" value={venue} onChange={e => setVenue(e.target.value)} />
        <input type="date" className="form-input" value={eventDate} onChange={e => setEventDate(e.target.value)} />
        <input type="time" className="form-input" value={eventTime} onChange={e => setEventTime(e.target.value)} />
        <input className="form-input" placeholder="Organizer" value={organizer} onChange={e => setOrganizer(e.target.value)} />
        <div className="dashboard-buttons">
          <button onClick={handlePostEvent}>Post</button>
        </div>
      </div>
    )}

    {(currentSection === "all" || currentSection === "delete-event") && (
      <div id="delete-event" className="dashboard-section">
        <h3>Delete Event</h3>
        <input className="form-input" placeholder="Event ID" value={eventIdToDelete} onChange={e => setEventIdToDelete(e.target.value)} />
        <div className="dashboard-buttons">
          <button onClick={handleDeleteEvent}>&#128465;&#65039; Remove Event</button>
        </div>
      </div>
    )}

    {(currentSection === "all" || currentSection === "all-events") && (
      <div id="all-events" className="dashboard-section">
        <h3>All Events</h3>
        <input className="form-input" placeholder="&#128269; Search by Event ID or Title" value={eventSearch} onChange={e => setEventSearch(e.target.value)} />
        {filteredEvents.length === 0 ? <p>No matching events.</p> :
          filteredEvents.map((ev, index) => (
            <div key={index} className="submission-card">
              <p><strong>ID:</strong> {ev.id}</p>
              <p><strong>Title:</strong> {ev.title}</p>
              <p><strong>Description:</strong> {ev.description}</p>
              <p><strong>Venue:</strong> {ev.venue}</p>
              <p><strong>Date:</strong> {ev.event_date}</p>
              <p><strong>Time:</strong> {ev.event_time}</p>
              <p><strong>Organizer:</strong> {ev.organizer}</p>
              <p><strong>Posted At:</strong> {ev.posted_at}</p>
            </div>
          ))
        }
      </div>
    )}

    {(currentSection === "all" || currentSection === "student-submissions") && (
      <div id="student-submissions" className="dashboard-section">
        <h3>{selectedStudent ? `Activities of ${selectedStudent.username}` : "Student Submissions"}</h3>

        {selectedStudent && (
          <button onClick={backToAllSubmissions} className="back-button">&#8592; Back to all students</button>
        )}

        {!selectedStudent && (
          <input className="form-input" placeholder="&#128269; Search by Student ID or Name" value={studentSearch} onChange={e => setStudentSearch(e.target.value)} />
        )}

        {selectedStudent ? (
          <>
            <h4>Total Approved Hours: {studentTotalHours}</h4>
            {studentActivities.length === 0 ? <p>No activities submitted.</p> :
              studentActivities.map((act) => (
                <div key={act.id} className="submission-item">
                  <p><strong>Activity:</strong> {act.activity}</p>
                  <p><strong>Class:</strong> {act.student_class}</p>
                  <p><strong>Hours:</strong> {act.hours}</p>
                  <p><strong>Status:</strong> {act.status || "Pending"}</p>
                  {act.file_url && (
                    <button onClick={() => setPreviewFile(act.file_url)} className="view-attachment-btn">&#128206; View Attachment</button>
                  )}
                  {(!act.status || act.status.toLowerCase() === "pending") && (
                    <div className="dashboard-buttons">
                      <button onClick={() => handleStatus(act.id, 'approved')}>Approve</button>
                      <button onClick={() => handleStatus(act.id, 'rejected')}>Reject</button>
                    </div>
                  )}
                </div>
              ))}
          </>
        ) : (
          filteredStudents.length === 0 ? <p>No matching students.</p> :
            filteredStudents.map(student => (
              <div key={student.user_id} className="submission-item">
                <p><strong>Student:</strong> {student.username}</p>
                <p><strong>Class:</strong> {student.student_class}</p>
                <p><strong>Total Approved Hours:</strong> {student.total_hours}</p> 
                <div className="dashboard-buttons">
                  <button onClick={() => viewStudentActivities(student)}>View Activities</button>
                </div>
              </div>
            ))
        )}
      </div>
    )}
  </div>

  {previewFile && (
    <div className="preview-overlay">
      <div className="preview-modal">
        <div className="preview-header">
          <h3>&#128196; File Preview</h3>
        </div>
        <div className="preview-content">
          <iframe src={`http://localhost:5000/uploads/${previewFile}`} className="preview-iframe" title="File Preview" />
        </div>
        <div className="preview-footer">
          <button className="preview-ok-btn" onClick={() => setPreviewFile(null)}>OK</button>
        </div>
      </div>
    </div>
  )}
</div> 
);
 }
export default AdminDashboard;
