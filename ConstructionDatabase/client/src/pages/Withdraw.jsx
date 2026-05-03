import React, { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import "../style.css";

const Withdraw = () => {
  const [productName, setProductName] = useState("");
  const [amountTaken, setAmountTaken] = useState("");
  const [products, setProducts] = useState([]);
  const [jobsite, setJobsite] = useState("");
  const [foreman, setForeman] = useState("");
  const [dateWithdrawn, setDateWithdrawn] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [recentWithdrawals, setRecentWithdrawals] = useState([]);
  const [withdrawalSearch, setWithdrawalSearch] = useState("");

  // 🆕 New state for stock display & warning
  const [selectedProductQty, setSelectedProductQty] = useState(null);
  const [overdrawWarning, setOverdrawWarning] = useState(false);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      alert("Session expired. Please log in again.");
      navigate("/login");
      return;
    }

    const fetchData = async () => {
      try {
        const [productRes, withdrawalRes] = await Promise.all([
          axios.get("http://localhost:8800/products", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get("http://localhost:8800/withdrawals/recent", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        setProducts(productRes.data);
        setRecentWithdrawals(withdrawalRes.data);
      } catch (err) {
        console.error("Fetch error:", err);
        alert("Failed to fetch data. Please check your login or permissions.");
      }
    };
    fetchData();
  }, [token, navigate]);

  const handleWithdraw = async () => {
    if (!productName || !amountTaken || !foreman || !dateWithdrawn) {
      alert("Please fill in all required fields (Jobsite Is Optional).");
      return;
    }

    if (Number(amountTaken) < 1) {
      alert("Amount must be greater than 0.");
      return;
    }

    const selectedProduct = products.find((p) => p.productname === productName);
    if (!selectedProduct) {
      alert("Product not found in product list.");
      return;
    }

    if (Number(amountTaken) > selectedProduct.productammount) {
      alert("Not enough stock available.");
      return;
    }

    try {
      await axios.put(
        "http://localhost:8800/withdraw",
        { productName, amountTaken },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      await axios.post(
        "http://localhost:8800/withdraw/save",
        {
          product_id: selectedProduct.id,
          amount: amountTaken,
          jobsite,
          foreman,
          date_withdrawn: dateWithdrawn,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Product withdrawn and logged successfully.");
      setProductName("");
      setAmountTaken("");
      setJobsite("");
      setForeman("");
      setDateWithdrawn("");
      setSearchTerm("");
      setShowDropdown(false);
      setSelectedProductQty(null);
      setOverdrawWarning(false);

      const res = await axios.get("http://localhost:8800/withdrawals/recent", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecentWithdrawals(res.data);

      navigate("/withdraw");
    } catch (err) {
      console.error(err);
      alert("Error withdrawing product. Please check your data or session.");
    }
  };

  const handleDelete = async (id) => {
    const confirm = window.confirm("Are you sure you want to delete this withdrawal?");
    if (!confirm) return;

    try {
      await axios.delete(`http://localhost:8800/withdrawals/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const res = await axios.get("http://localhost:8800/withdrawals/recent", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecentWithdrawals(res.data);
    } catch (err) {
      console.error(err);
      alert("Error deleting withdrawal. Please check your session.");
    }
  };

  const handleUndo = async (withdrawal) => {
    const confirm = window.confirm("Undo this withdrawal?");
    if (!confirm) return;

    try {
      await axios.delete(`http://localhost:8800/undo-withdrawal/${withdrawal.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const res = await axios.get("http://localhost:8800/withdrawals/recent", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecentWithdrawals(res.data);
    } catch (err) {
      console.error(err);
      alert("Error undoing withdrawal.");
    }
  };

  const filteredProducts = products.filter((product) =>
    product.productname.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredWithdrawals = recentWithdrawals.filter((w) => {
    const search = withdrawalSearch.toLowerCase();
    return (
      w.productname?.toLowerCase().includes(search) ||
      w.jobsite?.toLowerCase().includes(search) ||
      w.foreman?.toLowerCase().includes(search) ||
      new Date(w.date_withdrawn).toLocaleDateString().includes(search)
    );
  });

  return (
    <div style={{ display: "flex" }}>
      <Sidebar />
      <div style={{ marginLeft: "30px", flex: 1 }}>
        <div className="withdraw-container">
          <h1 style={{ fontSize: "28px", fontWeight: "bold", marginBottom: "30px" }}>
            Withdraw Product
          </h1>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "flex-start" }}>
            <div className="search-container" style={{ position: "relative" }}>
              <input
                type="text"
                placeholder="Search product"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
                style={{
                  padding: "8px",
                  width: "200px",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                }}
              />
              {showDropdown && (
                <div className="dropdown-menu" style={{ gridTemplateColumns: "1fr" }}>
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="dropdown-item"
                      onClick={() => {
                        setProductName(product.productname);
                        setSearchTerm(product.productname);
                        setSelectedProductQty(product.productammount); // 🆕
                        setShowDropdown(false);
                      }}
                    >
                      {product.productname}
                    </div>
                  ))}
                </div>
              )}
              {selectedProductQty !== null && (
                <div style={{ fontSize: "12px", color: "#888", marginTop: "4px" }}>
                  Available: {selectedProductQty}
                </div>
              )}
            </div>

            <div>
              <input
                type="number"
                min="1"
                placeholder="Amount"
                value={amountTaken}
                onChange={(e) => {
                  const value = e.target.value;
                  setAmountTaken(value);
                  setOverdrawWarning(
                    selectedProductQty !== null && Number(value) > selectedProductQty
                  );
                }}
                className="amount-input"
              />
              {overdrawWarning && (
                <div style={{ color: "red", fontSize: "12px", marginTop: "2px" }}>
                  ⚠️ Not enough stock available
                </div>
              )}
            </div>

            <input
              type="text"
              placeholder="Jobsite (optional)"
              value={jobsite}
              onChange={(e) => setJobsite(e.target.value)}
              className="amount-input"
              style={{ width: "180px" }}
            />

            <input
              type="text"
              placeholder="Foreman (required)"
              value={foreman}
              onChange={(e) => setForeman(e.target.value)}
              className="amount-input"
              style={{ width: "180px" }}
            />

            <input
              type="date"
              value={dateWithdrawn}
              onChange={(e) => setDateWithdrawn(e.target.value)}
              className="amount-input"
              style={{ width: "140px" }}
            />

            <button onClick={handleWithdraw} className="withdraw-btn">
              Withdraw
            </button>
          </div>
        </div>

        <div className="withdraw-table">
          <h2 style={{ margin: "40px 0 15px" }}>Recent Withdrawals</h2>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={thStyle}>Product</th>
                <th style={thStyle}>Amount</th>
                <th style={thStyle}>Jobsite</th>
                <th style={thStyle}>Foreman</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Actions</th>
                <th style={thStyle}>
                  <input
                    type="text"
                    placeholder="Search"
                    value={withdrawalSearch}
                    onChange={(e) => setWithdrawalSearch(e.target.value)}
                    style={{
                      width: "100px",
                      padding: "4px",
                      fontSize: "12px",
                      border: "1px solid #ccc",
                      borderRadius: "4px",
                    }}
                  />
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredWithdrawals.map((w) => (
                <tr key={w.id}>
                  <td style={tdStyle}>{w.productname || "Deleted Product"}</td>
                  <td style={tdStyle}>{w.amount}</td>
                  <td style={tdStyle}>{w.jobsite || "-"}</td>
                  <td style={tdStyle}>{w.foreman}</td>
                  <td style={tdStyle}>{new Date(w.date_withdrawn).toLocaleDateString()}</td>
                  <td style={tdStyle}>
                    <button onClick={() => handleUndo(w)} style={{ marginRight: "8px" }}>
                      Undo
                    </button>
                    <button onClick={() => handleDelete(w.id)}>Delete</button>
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

export default Withdraw;