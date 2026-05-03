import React, { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import "../style.css";

const Deposit = () => {
  const [productName, setProductName] = useState("");
  const [amountDeposit, setAmountDeposit] = useState("");
  const [products, setProducts] = useState([]);
  const [dateDeposit, setDateDeposit] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [recentDeposits, setRecentDeposits] = useState([]);
  const [depositSearch, setDepositSearch] = useState("");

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
        const [productRes, depositRes] = await Promise.all([
          axios.get("http://localhost:8800/products", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get("http://localhost:8800/deposits/recent", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        setProducts(productRes.data);
        setRecentDeposits(depositRes.data);
      } catch (err) {
        console.error("Fetch error:", err);
        alert("Failed to fetch data. Please check your login or permissions.");
      }
    };
    fetchData();
  }, [token, navigate]);

  const handleDeposit = async () => {
    if (!productName || !amountDeposit || !dateDeposit) {
      alert("Please fill in all required fields.");
      return;
    }

    if (Number(amountDeposit) < 1) {
      alert("Amount must be greater than 0.");
      return;
    }

    try {
      const selectedProduct = products.find((p) => p.productname === productName);
      if (!selectedProduct) {
        alert("Product not found in product list.");
        return;
      }

      await axios.put(
        "http://localhost:8800/deposit",
        { productName, amountDeposit },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      await axios.post(
        "http://localhost:8800/deposit/save",
        {
          product_id: selectedProduct.id,
          amount: amountDeposit,
          date_deposited: dateDeposit,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Product deposited and logged successfully.");
      setProductName("");
      setAmountDeposit("");
      setDateDeposit("");
      setSearchTerm("");
      setShowDropdown(false);

      const res = await axios.get("http://localhost:8800/deposits/recent", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecentDeposits(res.data);
      navigate("/deposit");
    } catch (err) {
      console.error(err);
      alert("Error depositing product. Please check your data or session.");
    }
  };

  const handleDelete = async (id) => {
    const confirm = window.confirm("Are you sure you want to delete this deposit?");
    if (!confirm) return;

    try {
      await axios.delete(`http://localhost:8800/deposits/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const res = await axios.get("http://localhost:8800/deposits/recent", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecentDeposits(res.data);
    } catch (err) {
      console.error(err);
      alert("Error deleting deposit. Please check your session.");
    }
  };

  const handleUndo = async (deposit) => {
    const confirm = window.confirm("Undo this deposit?");
    if (!confirm) return;

    try {
      await axios.delete(`http://localhost:8800/undo-deposit/${deposit.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const res = await axios.get("http://localhost:8800/deposits/recent", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecentDeposits(res.data);
    } catch (err) {
      console.error(err);
      alert("Error undoing deposit.");
    }
  };

  const filteredProducts = products.filter((product) =>
    product.productname.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredDeposits = recentDeposits.filter((d) => {
    const s = depositSearch.toLowerCase();
    return (
      d.productname?.toLowerCase().includes(s) ||
      new Date(d.date_deposited).toLocaleDateString().includes(s)
    );
  });

  return (
    <div style={{ display: "flex" }}>
      <Sidebar />
      <div style={{ marginLeft: "30px", flex: 1 }}>
        <div className="deposit-container">
          <h1 style={{ fontSize: "28px", fontWeight: "bold", marginBottom: "30px" }}>
            Deposit Product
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
                        setShowDropdown(false);
                      }}
                    >
                      {product.productname}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <input
              type="number"
              min="1"
              placeholder="Amount"
              value={amountDeposit}
              onChange={(e) => setAmountDeposit(e.target.value)}
              className="amount-input"
            />

            <input
              type="date"
              value={dateDeposit}
              onChange={(e) => setDateDeposit(e.target.value)}
              className="amount-input"
              style={{ width: "140px" }}
            />

            <button onClick={handleDeposit} className="deposit-btn">
              Deposit
            </button>
          </div>
        </div>

        <div className="deposit-table">
          <h2 style={{ margin: "40px 0 15px" }}>Recent Deposits</h2>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={thStyle}>Product</th>
                <th style={thStyle}>Amount</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Actions</th>
                <th style={thStyle}>
                  <input
                    type="text"
                    placeholder="Search"
                    value={depositSearch}
                    onChange={(e) => setDepositSearch(e.target.value)}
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
              {filteredDeposits.map((d) => (
                <tr key={d.id}>
                  <td style={tdStyle}>{d.productname}</td>
                  <td style={tdStyle}>{d.amount}</td>
                  <td style={tdStyle}>{new Date(d.date_deposited).toLocaleDateString()}</td>
                  <td style={tdStyle}>
                    <button onClick={() => handleUndo(d)} style={{ marginRight: "8px" }}>
                      Undo
                    </button>
                    <button onClick={() => handleDelete(d.id)}>Delete</button>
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

export default Deposit;
