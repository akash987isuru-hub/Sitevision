import { Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import AdminDashboard from "./pages/AdminDashboard";
import CompanyDashboard from "./pages/CompanyDashboard";
import ClientDashboard from "./pages/ClientDashboard";
import SupplierDashboard from "./pages/SupplierDashboard";
import SupervisorDashboard from "./pages/SupervisorDashboard";

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
      </Route>

      <Route path="/signup" element={<Auth />} />
      <Route path="/login" element={<Auth />} />

      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/company/dashboard" element={<CompanyDashboard />} />
      <Route path="/client/dashboard" element={<ClientDashboard />} />
      <Route path="/supplier/dashboard" element={<SupplierDashboard />} />
      <Route path="/supervisor/dashboard" element={<SupervisorDashboard />} />
    </Routes>
  );
}

export default App;