import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Products from "./pages/Products";
import Login from "./pages/Login";
import Withdraw from "./pages/Withdraw";
import Deposit from "./pages/Deposit";
import Hub from "./pages/Hub";
import Gas from "./pages/Gas";
import Propane from "./pages/Propane";
import ProtectedRoute from "./components/ProtectedRoute";
import "./style.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/hub" />} /> {/* Default route to dashboard */}
        <Route path="/login" element={<Login />} />
        <Route
          path="/hub"
          element={<ProtectedRoute><Hub /></ProtectedRoute>}
        />
        <Route
          path="/products"
          element={<ProtectedRoute><Products /></ProtectedRoute>}
        />
        <Route
          path="/withdraw"
          element={<ProtectedRoute><Withdraw /></ProtectedRoute>}
        />
        <Route
          path="/deposit"
          element={<ProtectedRoute><Deposit /></ProtectedRoute>}
        />  
        <Route
          path="/gas"
          element={<ProtectedRoute><Gas /></ProtectedRoute>}
        />  
        <Route
          path="/propane"
          element={<ProtectedRoute><Propane /></ProtectedRoute>}
        /> 
        <Route path="*" element={<Navigate to="/hub" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;