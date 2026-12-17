import { Routes, Route } from "react-router-dom";
import MainLayout from "./components/layouts/MainLayout";
import DashboardLayout from "./components/layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { managerLinks, adminLinks } from "./config/navLinks";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import NotFound from "./pages/NotFound";
import ManagerDashboard from "./pages/manager/Dashboard";
import Profile from "./pages/manager/Profile";
import Projects from "./pages/manager/Projects";
import ProjectForm from "./pages/manager/ProjectForm";
import ProjectDetails from "./pages/manager/ProjectDetails";
import LowStock from "./pages/manager/LowStock";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminUsers from "./pages/admin/Users";

const App = () => {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        element={
          <ProtectedRoute allowedRoles={["manager"]}>
            <DashboardLayout links={managerLinks} panelLabel="Manager Panel" />
          </ProtectedRoute>
        }
      >
        <Route path="/manager/dashboard" element={<ManagerDashboard />} />
        <Route path="/manager/projects" element={<Projects />} />
        <Route path="/manager/projects/new" element={<ProjectForm />} />
        <Route path="/manager/projects/:id" element={<ProjectDetails />} />
        <Route path="/manager/projects/:id/edit" element={<ProjectForm />} />
        <Route path="/manager/low-stock" element={<LowStock />} />
        <Route path="/manager/profile" element={<Profile />} />
      </Route>

      <Route
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <DashboardLayout links={adminLinks} panelLabel="Admin Panel" />
          </ProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/users" element={<AdminUsers />} />
      </Route>
    </Routes>
  );
};

export default App;
