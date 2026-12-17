import {
  FiGrid,
  FiFolder,
  FiAlertTriangle,
  FiUser,
  FiUsers,
} from "react-icons/fi";

export const managerLinks = [
  { to: "/manager/dashboard", label: "Dashboard", icon: FiGrid },
  { to: "/manager/projects", label: "My Projects", icon: FiFolder },
  { to: "/manager/low-stock", label: "Low Stock", icon: FiAlertTriangle },
  { to: "/manager/profile", label: "Profile", icon: FiUser },
];

export const adminLinks = [
  { to: "/admin/dashboard", label: "Dashboard", icon: FiGrid },
  { to: "/admin/users", label: "Manage Users", icon: FiUsers },
];
