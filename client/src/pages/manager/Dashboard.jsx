import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiFolder,
  FiClipboard,
  FiBox,
  FiAlertTriangle,
  FiPlus,
  FiRefreshCw,
} from "react-icons/fi";
import API from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency, formatDate } from "../../utils/format";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import Loader from "../../components/Loader";
import Alert from "../../components/Alert";

const barColor = (percent) => {
  if (percent > 100) return "bg-red-500";
  if (percent >= 80) return "bg-amber-500";
  return "bg-green-500";
};

const Dashboard = () => {
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await API.get("/dashboard/manager-dashboard");

      setData(res.data.dashboard);
    } catch (err) {
      setError(err.response?.data?.msg || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <Loader text="Loading dashboard..." />;

  if (error) {
    return (
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <button
          onClick={fetchDashboard}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <FiRefreshCw /> Retry
        </button>
      </div>
    );
  }

  const {
    totalProjects,
    projectsByStatus,
    totalTasks,
    tasksByStatus,
    pendingHighPriorityTasks,
    totalMaterials,
    lowStockCount,
    budget,
    recentProjects,
    recentExpenses,
  } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome back, {user.fullName.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Here is what is happening across your projects.
          </p>
        </div>
        <Link
          to="/manager/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-amber-400"
        >
          <FiPlus /> New Project
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={FiFolder}
          label="Total Projects"
          value={totalProjects}
        />
        <StatCard
          icon={FiClipboard}
          label="Total Tasks"
          value={totalTasks}
          tone="info"
          hint={`${pendingHighPriorityTasks} high priority pending`}
        />
        <StatCard
          icon={FiBox}
          label="Materials"
          value={totalMaterials}
          tone="success"
        />
        <StatCard
          icon={FiAlertTriangle}
          label="Low Stock Items"
          value={lowStockCount}
          tone={lowStockCount > 0 ? "danger" : "default"}
          hint={lowStockCount > 0 ? "Needs restocking" : "All stock is healthy"}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Budget Utilization</h2>
          <span className="text-sm font-semibold text-slate-700">
            {budget.utilizationPercent}% used
          </span>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${barColor(budget.utilizationPercent)}`}
            style={{ width: `${Math.min(budget.utilizationPercent, 100)}%` }}
          />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Total Budget</p>
            <p className="mt-1 text-lg font-bold">
              {formatCurrency(budget.totalBudget)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Spent</p>
            <p className="mt-1 text-lg font-bold">
              {formatCurrency(budget.totalSpent)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Remaining</p>
            <p
              className={`mt-1 text-lg font-bold ${
                budget.remainingBudget < 0 ? "text-red-600" : "text-green-600"
              }`}
            >
              {formatCurrency(budget.remainingBudget)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold">Projects by Status</h2>
          <div className="mt-4 space-y-3">
            {Object.entries(projectsByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between">
                <StatusBadge value={status} />
                <span className="text-sm font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold">Tasks by Status</h2>
          <div className="mt-4 space-y-3">
            {Object.entries(tasksByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between">
                <StatusBadge value={status} />
                <span className="text-sm font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent Projects</h2>
            <Link
              to="/manager/projects"
              className="text-sm font-medium text-amber-700 hover:underline"
            >
              View all
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No projects yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {recentProjects.map((p) => (
                <li key={p._id}>
                  <Link
                    to={`/manager/projects/${p._id}`}
                    className="flex items-center justify-between gap-3 py-3 hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {p.projectName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {p.location} · {formatCurrency(p.budget)}
                      </p>
                    </div>
                    <StatusBadge value={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold">Recent Expenses</h2>

          {recentExpenses.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No expenses yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {recentExpenses.map((e) => (
                <li
                  key={e._id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{e.title}</p>
                    <p className="truncate text-xs capitalize text-slate-500">
                      {e.projectId?.projectName} · {e.category} ·{" "}
                      {formatDate(e.expenseDate)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatCurrency(e.amount)}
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
