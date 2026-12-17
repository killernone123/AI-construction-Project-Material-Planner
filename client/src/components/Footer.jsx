import { FaHardHat } from "react-icons/fa";

const Footer = () => {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-semibold text-slate-700">
          <FaHardHat className="text-amber-600" />
          BuildPlanner
        </div>
        <p>© 2026 AI Construction Project & Material Planner. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
