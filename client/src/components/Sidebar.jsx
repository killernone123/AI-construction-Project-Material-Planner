import { Link, NavLink } from "react-router-dom";
import { FaHardHat } from "react-icons/fa";

const Sidebar = ({ links, panelLabel, onNavigate }) => {
  return (
    <div className="flex h-full flex-col">
      <Link
        to="/"
        onClick={onNavigate}
        className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-slate-900">
          <FaHardHat size={18} />
        </span>
        <span className="text-lg font-bold tracking-tight text-slate-900">
          Build<span className="text-amber-600">Planner</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-amber-50 text-amber-800"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-400">
        {panelLabel}
      </div>
    </div>
  );
};

export default Sidebar;
