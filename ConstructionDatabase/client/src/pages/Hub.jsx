import React, {useEffect} from "react";
import { Link } from "react-router-dom";
import {  Box, ShoppingCart, PiggyBank, Fuel, CylinderIcon } from "lucide-react";
import "../Hub.css";
import { useNavigate } from "react-router-dom";

const Hub = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Session expired. Please log in again.");
      navigate("/login");
    }
  }, [navigate]);

  return (
    <div className="hub-container">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <Link to="/products" className="sidebar-item">
          <Box />
          <span>Products</span>
        </Link>

        <Link to="/withdraw" className="sidebar-item">
          <ShoppingCart />
          <span>Withdraw</span>
        </Link>

        <Link to="/deposit" className="sidebar-item">
          <PiggyBank />
          <span>Deposit</span>
        </Link>

        <Link to="/gas" className="sidebar-item">
          <Fuel />
          <span>Gas</span>
        </Link>

        <Link to="/propane" className="sidebar-item">
          <CylinderIcon />
          <span>Propane</span>
        </Link>
      </aside>
      
      {/* Main Content */}
      <main className="hub-main">
        <h1>Dashboard</h1>
        <div className="grid-container">

          <Link to="/products" className="hub-grid-item">
            <Box size={50} />
            <span>Products</span>
          </Link>

          <Link to="/withdraw" className="hub-grid-item">
            <ShoppingCart size={50} />
            <span>Withdraw</span>
          </Link>

          <Link to="/deposit" className="hub-grid-item">
            <PiggyBank size={50} />
            <span>Deposit</span>
          </Link>

          <Link to="/gas" className="hub-grid-item">
            <Fuel size={50} />
            <span>Gas</span>
          </Link>

          <Link to="/propane" className="hub-grid-item">
            <CylinderIcon size={50} />
            <span>Propane</span>
          </Link>

        </div>
      </main>
    </div>
  );
};

export default Hub;