import React, { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import "../style.css";

const Gas = () => {
  const [fuelType, setFuelType] = useState("");
  const [liters, setLiters] = useState("");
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
    fetchGasLogs(token, setRecentLogs);
  }, [token, navigate]);
  
  const handleWithdrawalSubmit = async () => {
    if (!fuelType || !liters || !dateTaken) {
      alert("Please fill in all required fields.");
      return;
    }

    if (Number(liters) <= 0) {
      alert("Liters must be greater than 0.");
      return;
    }

    try {
      await axios.post(
        "http://localhost:8800/gas/save",
        {
          fuel_type: fuelType,
          liters,
          date_taken: dateTaken,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      alert("Gas withdrawal logged.");
      setFuelType("");
      setLiters("");
      setDateTaken("");
      fetchGasLogs(token, setRecentLogs);
    } catch (err) {
      console.error(err);
      alert("Error saving withdrawal.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this entry?")) return;

    try {
      await axios.delete(`http://localhost:8800/gas/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      fetchGasLogs(token, setRecentLogs);
    } catch (err) {
      console.error(err);
      alert("Error deleting gas entry.");
    }
  };

  const fetchGasLogs = async (token, setRecentLogs) => {
    try {
      const res = await axios.get("http://localhost:8800/gas/recent", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecentLogs(res.data);
    } catch (err) {
      console.error("Fetch error:", err);
      alert("Failed to fetch gas logs.");
    }
  };

  const filteredLogs = recentLogs.filter((log) =>
    log.fuel_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    new Date(log.date_taken).toLocaleDateString().includes(searchTerm)
  );

  return (
    <div style={{ display: "flex" }}>
      <Sidebar />
      <div style={{ marginLeft: "30px", flex: 1 }}>
        <div className="withdraw-container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h1 style={{ fontSize: "28px", fontWeight: "bold", marginBottom: "30px" }}>
              Gas Withdrawal
            </h1>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "flex-start" }}>
            <select
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
              className="amount-input"
              style={{ width: "150px" }}
            >
              <option value="">Select Fuel</option>
              <option value="Gasoline">Gasoline</option>
              <option value="Diesel">Diesel</option>
            </select>

            <input
              type="number"
              placeholder="Liters"
              value={liters}
              onChange={(e) => setLiters(e.target.value)}
              className="amount-input"
              min="1"
            />

            <input
              type="date"
              value={dateTaken}
              onChange={(e) => setDateTaken(e.target.value)}
              className="amount-input"
              style={{ width: "140px" }}
            />

            <button onClick={handleWithdrawalSubmit} className="withdraw-btn">
              Save
            </button>
          </div>
        </div>

        <div className="withdraw-table">
          <h2 style={{ margin: "40px 0 15px" }}>Recent Gas Withdrawals</h2>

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
                <th style={thStyle}>Fuel Type</th>
                <th style={thStyle}>Liters</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((entry) => (
                <tr key={entry.id}>
                  <td style={tdStyle}>{entry.fuel_type}</td>
                  <td style={tdStyle}>{entry.liters}</td>
                  <td style={tdStyle}>{new Date(entry.date_taken).toLocaleDateString()}</td>
                  <td style={tdStyle}>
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

export default Gas;
 