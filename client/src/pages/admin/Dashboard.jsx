import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiUsers,
  FiUserCheck,
  FiUserX,
  FiFolder,
  FiClipboard,
  FiBox,
  FiAlertTriangle,
  FiRefreshCw,
} from "react-icons/fi";
import API from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency, formatDate } from "../../utils/format";
import { getErrorMsg } from "../../utils/helpers";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import Loader from "../../components/Loader";
import Alert from "../../components/Alert";

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get("/admin/platform-stats");
      setStats(res.data.stats);
    } catch (err) {
      setError(getErrorMsg(err, "Failed to load platform stats"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) return <Loader text="Loading platform stats..." />;

  if (error) {
    return (
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <button
          onClick={fetchStats}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <FiRefreshCw /> Retry
        </button>
      </div>
    );
  }

  const utilization =
    stats.totalBudget > 0
      ? Math.round((stats.totalSpent / stats.totalBudget) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome, {user.fullName.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          A snapshot of everything happening on the platform.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FiUsers} label="Total Managers" value={stats.totalManagers} />
        <StatCard
          icon={FiUserCheck}
          label="Active Managers"
          value={stats.activeManagers}
          tone="success"
        />
        <StatCard
          icon={FiUserX}
          label="Blocked Managers"
          value={stats.blockedManagers}
          tone={stats.blockedManagers > 0 ? "danger" : "default"}
        />
        <StatCard
          icon={FiFolder}
          label="Total Projects"
          value={stats.totalProjects}
          tone="info"
        />
        <StatCard icon={FiClipboard} label="Total Tasks" value={stats.totalTasks} tone="info" />
        <StatCard icon={FiBox} label="Total Materials" value={stats.totalMaterials} tone="success" />
        <StatCard
          icon={FiAlertTriangle}
          label="Low Stock Items"
          value={stats.lowStockCount}
          tone={stats.lowStockCount > 0 ? "danger" : "default"}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Platform Budget</h2>
          <span className="text-sm font-semibold text-slate-700">
            {utilization}% spent
          </span>
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${
              utilization > 100
                ? "bg-red-500"
                : utilization >= 80
                  ? "bg-amber-500"
                  : "bg-green-500"
            }`}
            style={{ width: `${Math.min(utilization, 100)}%` }}
          />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">Total Budget (all projects)</p>
            <p className="mt-1 text-lg font-bold">{formatCurrency(stats.totalBudget)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Spent</p>
            <p className="mt-1 text-lg font-bold">{formatCurrency(stats.totalSpent)}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold">Projects by Status</h2>
          <div className="mt-4 space-y-3">
            {Object.entries(stats.projectsByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between">
                <StatusBadge value={status} />
                <span className="text-sm font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent Managers</h2>
            <Link
              to="/admin/users"
              className="text-sm font-medium text-amber-700 hover:underline"
            >
              View all
            </Link>
          </div>
          {stats.recentManagers.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No managers yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {stats.recentManagers.map((m) => (
                <li key={m._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                      {m.fullName.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{m.fullName}</p>
                      <p className="truncate text-xs text-slate-500">{m.email}</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">
                    {formatDate(m.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
