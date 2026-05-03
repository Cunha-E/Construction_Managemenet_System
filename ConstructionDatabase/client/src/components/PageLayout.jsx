// src/components/PageLayout.jsx
import React from "react";
import Sidebar from "./Sidebar"; // adjust the path if needed

const PageLayout = ({ children }) => {
  return (
    <div style={{ display: "flex" }}>
      <Sidebar />
      <div style={{ flex: 1, padding: "20px" }}>{children}</div>
    </div>
  );
};

export default PageLayout;