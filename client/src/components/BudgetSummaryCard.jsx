import { useEffect, useState } from "react";
import API from "../api/axios";
import { formatCurrency } from "../utils/format";
import { getErrorMsg } from "../utils/helpers";
import Loader from "./Loader";
import Alert from "./Alert";

const statusStyles = {
  safe: { label: "On Track", badge: "bg-green-100 text-green-700", bar: "bg-green-500" },
  warning: { label: "Nearing Limit", badge: "bg-amber-100 text-amber-700", bar: "bg-amber-500" },
  "over-budget": { label: "Over Budget", badge: "bg-red-100 text-red-700", bar: "bg-red-500" },
};

const BudgetSummaryCard = ({ projectId, refreshKey = 0 }) => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setError("");
        const res = await API.get(`/expenses/budget-summary/${projectId}`);
        setSummary(res.data.budgetSumaary || res.data.budgetSummary);
      } catch (err) {
        setError(getErrorMsg(err, "Failed to load budget summary"));
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, [projectId, refreshKey]);

  if (loading) return <Loader text="Loading budget..." />;
  if (error) return <Alert>{error}</Alert>;
  if (!summary) return null;

  const style = statusStyles[summary.budgetStatus] || statusStyles.safe;
  const maxCategory = Math.max(...summary.categoryWise.map((c) => c.total), 1);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Budget Utilization</h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${style.badge}`}
        >
          {style.label} · {summary.utilizationPercent}% used
        </span>
      </div>

      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${style.bar}`}
          style={{ width: `${Math.min(summary.utilizationPercent, 100)}%` }}
        />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-500">Total Budget</p>
          <p className="mt-1 text-lg font-bold">
            {formatCurrency(summary.totalBudget)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Total Spent</p>
          <p className="mt-1 text-lg font-bold">
            {formatCurrency(summary.totalSpent)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Remaining</p>
          <p
            className={`mt-1 text-lg font-bold ${
              summary.remainingBudget < 0 ? "text-red-600" : "text-green-600"
            }`}
          >
            {formatCurrency(summary.remainingBudget)}
          </p>
        </div>
      </div>

      {summary.categoryWise.length > 0 && (
        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-700">
            Spending by Category
          </h3>
          <div className="mt-3 space-y-3">
            {summary.categoryWise.map((c) => (
              <div key={c.category}>
                <div className="flex justify-between text-sm">
                  <span className="capitalize text-slate-600">{c.category}</span>
                  <span className="font-medium">{formatCurrency(c.total)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${(c.total / maxCategory) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BudgetSummaryCard;
