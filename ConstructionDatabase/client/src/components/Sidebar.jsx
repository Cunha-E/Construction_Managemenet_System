import React from "react";
import { Link, useLocation } from "react-router-dom";
import "../Sidebar.css";

const Sidebar = () => {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <div className="sidebar">
      <Link to="/" className={`icon-wrapper ${isActive("/") ? "active" : ""}`}>
        <span role="img" aria-label="hub" style={{ fontSize: "24px" }}>🏠</span>
      </Link>
      <Link to="/products" className={`icon-wrapper ${isActive("/products") ? "active" : ""}`}>
        <span role="img" aria-label="products" style={{ fontSize: "24px" }}>📦</span>
      </Link>
      <Link to="/withdraw" className={`icon-wrapper ${isActive("/withdraw") ? "active" : ""}`}>
        <span role="img" aria-label="withdraw" style={{ fontSize: "24px" }}>📤</span>
      </Link>
      <Link to="/deposit" className={`icon-wrapper ${isActive("/deposit") ? "active" : ""}`}>
        <span role="img" aria-label="deposit" style={{ fontSize: "24px" }}>📥</span>
      </Link>
      <Link to="/gas" className={`icon-wrapper ${isActive("/gas") ? "active" : ""}`}>
        <span role="img" aria-label="gas" style={{ fontSize: "24px" }}>⛽</span>
      </Link>
      <Link to="/propane" className={`icon-wrapper ${isActive("/propane") ? "active" : ""}`}>
        <span role="img" aria-label="gas" style={{ fontSize: "24px" }}>🛢️</span>
      </Link>
    </div>
  );
};

export default Sidebar;