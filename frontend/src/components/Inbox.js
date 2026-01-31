import React, { useState, useEffect } from "react";
import axios from "../axiosConfig";
import "./Inbox.css";
import { useNavigate } from "react-router-dom";

const BASE_URL = "http://localhost:5000";

function Inbox() {
  const [activeTab, setActiveTab] = useState("received");
  const [receivedMessages, setReceivedMessages] = useState([]);
  const [sentMessages, setSentMessages] = useState([]);
  const [receiver, setReceiver] = useState("");
  const [subject, setSubject] = useState("");
  const [newContent, setNewContent] = useState(""); // editable part
  const [quotedContent, setQuotedContent] = useState(""); // fixed previous message
  const [file, setFile] = useState(null);
  const [isReply, setIsReply] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchReceived();
    fetchSent();
  }, []);

  const fetchReceived = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/messages/inbox`, {
        withCredentials: true,
      });
      setReceivedMessages(res.data || []);
    } catch (err) {
      console.error("Error fetching received:", err);
    }
  };

  const fetchSent = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/messages/sent`, {
        withCredentials: true,
      });
      setSentMessages(res.data || []);
    } catch (err) {
      console.error("Error fetching sent:", err);
    }
  };

  const handleSend = async () => {
    if (!receiver || !subject || (!newContent && !quotedContent)) {
      alert("Please fill in all fields!");
      return;
    }

    const finalContent = quotedContent
      ? newContent + "\n\n" + quotedContent
      : newContent;

    const formData = new FormData();
    formData.append("receiver", receiver);
    formData.append("subject", subject);
    formData.append("content", finalContent);
    if (file) formData.append("file", file);

    try {
      await axios.post(`${BASE_URL}/messages/send`, formData, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });

      alert("Message sent!");
      fetchSent();
      setReceiver("");
      setSubject("");
      setNewContent("");
      setQuotedContent("");
      setFile(null);
      setIsReply(false);
      setActiveTab("sent");
    } catch (err) {
      console.error("Error sending message:", err);
      alert("Failed to send message.");
    }
  };

  const handleReply = (msg) => {
    setActiveTab("create");
    setReceiver(msg.sender_email || "");
    setSubject(`Re: ${msg.subject}`);
    setNewContent("");
    setQuotedContent(`--- Previous message ---\n${msg.content}`);
    setIsReply(true);
  };

  const markAsRead = async (msgId) => {
    try {
      await axios.post(`${BASE_URL}/messages/read/${msgId}`, {}, { withCredentials: true });
      fetchReceived();
    } catch (err) {
      console.error("Error marking as read:", err);
    }
  };
  return (
    <div className="inbox-container">
      <h2 className="inbox-title">{"\uD83D\uDCE7"} Inbox</h2>
      <button className="back-btn" onClick={() => navigate(-1)}>{"\u2B05"} Back</button>
      <div className="inbox-tabs">
        <button className={activeTab === "received" ? "active" : ""}
          onClick={() => setActiveTab("received")}>{"\uD83D\uDCE5"} Received</button>
        <button className={activeTab === "sent" ? "active" : ""}
          onClick={() => setActiveTab("sent")}>{"\uD83D\uDCE4"} Sent</button>
        <button
          className={activeTab === "create" ? "active" : ""}
          onClick={() => {
            setIsReply(false);
            setReceiver("");
            setSubject("");
            setNewContent("");
            setQuotedContent("");
            setFile(null);
            setActiveTab("create");
          }}
        >{"\u2709\uFE0F"} Create</button>
      </div>
      {activeTab === "received" && (
        <div>
          {receivedMessages.length ? (
            receivedMessages.map((msg, i) => (
              <div key={i} className={`message-card ${msg.is_read ? "" : "unread"}`}
                onClick={() => markAsRead(msg.id)} >
                <strong>{msg.subject}</strong> from {msg.sender} <br />
                <p>{msg.content}</p>
                {msg.file_url && (
                  <a href={`${BASE_URL}/uploads/messages/${msg.file_url}`}
                     target="_blank" rel="noreferrer">{"\uD83D\uDCCE"} View Attachment </a>
                )}
                <br />
                <button onClick={() => handleReply(msg)}>Reply</button>
              </div>
            ))
          ) : (
            <p>No received messages.</p>
          )}
        </div>
      )}

      {activeTab === "sent" && (
        <div>
          {sentMessages.length ? (
            sentMessages.map((msg, i) => (
              <div key={i} className="message-card">
                <strong>Subject: {msg.subject}</strong> to {msg.receiver} <br />
                <p>{msg.content}</p>
                {msg.file_url && (
                  <a href={`${BASE_URL}/uploads/messages/${msg.file_url}`} target="_blank" rel="noreferrer">
                    {"\uD83D\uDCCE"} View Attachment</a>
                )}
              </div>
            ))
          ) : (
            <p>No sent messages.</p>
          )}
        </div>
      )}

      {activeTab === "create" && (
        <div className="inbox-form">
          <input type="email" placeholder="Receiver email" value={receiver}
          onChange={(e) => setReceiver(e.target.value)} readOnly={isReply}/>
          <input
  type="text"
  placeholder="Subject"
  value={subject}
  onChange={(e) => setSubject(e.target.value)}
/>

          <textarea placeholder="Write your message..." value={newContent}onChange={(e) => setNewContent(e.target.value)}></textarea>
          {quotedContent && (
            <textarea value={quotedContent} readOnly className="quoted-box" />
          )}
          <input type="file" onChange={(e) => setFile(e.target.files[0])} />
          <div className="action-buttons">
            <button className="submit-btn" onClick={handleSend}>Send</button>
            <button className="cancel-btn"onClick={() => setActiveTab("received")}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
export default Inbox;
