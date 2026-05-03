import React, { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import "../style.css";

// Moved outside to satisfy ESLint dependencies
const fetchPropaneLogs = async (token, setRecentLogs) => {
  try {
    const res = await axios.get("http://localhost:8800/propane/recent", {
      headers: { Authorization: `Bearer ${token}` },
    });
    setRecentLogs(res.data);
  } catch (err) {
    console.error("Fetch error:", err);
    alert("Failed to fetch propane logs.");
  }
};

const Propane = () => {
  const [tankSize, setTankSize] = useState("");
  const [foreman, setForeman] = useState("");
  const [dateTaken, setDateTaken] = useState("");
  const [recentLogs, setRecentLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      alert("Session expired. Please log in again.");
      navigate("/login");
      return;
    }
    fetchPropaneLogs(token, setRecentLogs);
  }, [token, navigate]);

  const handleSubmit = async () => {
    if (!tankSize || !foreman || !dateTaken) {
      alert("Please fill in all fields.");
      return;
    }

    try {
      await axios.post(
        "http://localhost:8800/propane/save",
        {
          size: tankSize,
          foreman,
          date_taken: dateTaken,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      alert("Propane withdrawal saved.");
      setTankSize("");
      setForeman("");
      setDateTaken("");
      fetchPropaneLogs(token, setRecentLogs);
    } catch (err) {
      console.error(err);
      alert("Error saving propane withdrawal.");
    }
  };

  const handleReturn = async (id) => {
    if (!window.confirm("Mark this propane tank as returned?")) return;
  
    try {
      await axios.put(
        `http://localhost:8800/propane/return/${id}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
  
      fetchPropaneLogs(token, setRecentLogs); // Refresh table after update
    } catch (err) {
      console.error(err);
      alert("Error marking propane as returned.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this entry?")) return;

    try {
      await axios.delete(`http://localhost:8800/propane/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      fetchPropaneLogs(token, setRecentLogs);
    } catch (err) {
      console.error(err);
      alert("Error deleting propane entry.");
    }
  };

  const filteredLogs = recentLogs.filter((log) =>
    log.size.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.foreman.toLowerCase().includes(searchTerm.toLowerCase()) ||
    new Date(log.date_taken).toLocaleDateString().includes(searchTerm)
  );

  return (
    <div style={{ display: "flex" }}>
      <Sidebar />
      <div style={{ marginLeft: "30px", flex: 1 }}>
        <div className="withdraw-container">
          <h1 style={{ fontSize: "28px", fontWeight: "bold", marginBottom: "30px" }}>
            Propane Withdrawal
          </h1>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "flex-start" }}>
            <select
              value={tankSize}
              onChange={(e) => setTankSize(e.target.value)}
              className="amount-input"
              style={{ width: "150px" }}
            >
              <option value="">Select Size</option>
              <option value="Small">Small</option>
              <option value="Large">Large</option>
            </select>

            <input
              type="text"
              placeholder="Foreman Name"
              value={foreman}
              onChange={(e) => setForeman(e.target.value)}
              className="amount-input"
            />

            <input
              type="date"
              value={dateTaken}
              onChange={(e) => setDateTaken(e.target.value)}
              className="amount-input"
              style={{ width: "140px" }}
            />

            <button onClick={handleSubmit} className="withdraw-btn">
              Save
            </button>
          </div>
        </div>

        <div className="withdraw-table">
          <h2 style={{ margin: "40px 0 15px" }}>Recent Propane Withdrawals</h2>

          <input
            type="text"
            placeholder="Search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              marginBottom: "10px",
              padding: "6px",
              width: "180px",
              borderRadius: "4px",
              border: "1px solid #ccc",
            }}
          />

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={thStyle}>Tank Size</th>
                <th style={thStyle}>Foreman</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Date Returned</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((entry) => (
                <tr key={entry.id}>
                  <td style={tdStyle}>{entry.size}</td>
                  <td style={tdStyle}>{entry.foreman}</td>
                  <td style={tdStyle}>{new Date(entry.date_taken).toLocaleDateString()}</td>
                  <td style={tdStyle}>
                   {entry.date_returned ? new Date(entry.date_returned).toLocaleDateString() : "Not Returned"}
                  </td>
                  <td style={tdStyle}>
                    {!entry.date_returned && (
                    <button onClick={() => handleReturn(entry.id)}>Mark as Returned</button>
                  )}
                    <button onClick={() => handleDelete(entry.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const thStyle = {
  borderBottom: "2px solid #ccc",
  textAlign: "left",
  padding: "10px",
  background: "#f5f5f5",
};

const tdStyle = {
  padding: "10px",
  borderBottom: "1px solid #eee",
};

export default Propane;
