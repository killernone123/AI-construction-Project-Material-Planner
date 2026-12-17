import { useState } from "react";
import { toast } from "react-toastify";
import { FiCalendar, FiMapPin, FiClock } from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import API from "../../../api/axios";
import { formatCurrency, formatDate } from "../../../utils/format";
import { getErrorMsg } from "../../../utils/helpers";
import { projectStatusOptions } from "../../../utils/constants";
import FormSelect from "../../../components/FormSelect";
import BudgetSummaryCard from "../../../components/BudgetSummaryCard";

const OverviewTab = ({ project, onUpdated }) => {
  const [status, setStatus] = useState(project.status);
  const [saving, setSaving] = useState(false);

  const start = new Date(project.startDate);
  const end = new Date(project.endDate);
  const now = new Date();
  const totalDays = Math.max(Math.ceil((end - start) / 86400000), 1);
  const daysLeft = Math.ceil((end - now) / 86400000);
  const elapsedPercent = Math.min(
    100,
    Math.max(0, Math.round(((now - start) / (end - start)) * 100) || 0),
  );

  const handleStatusUpdate = async () => {
    try {
      setSaving(true);
      const res = await API.put(`/projects/update/${project._id}`, { status });
      toast.success(res.data.msg);
      onUpdated();
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div>
            <h2 className="text-base font-semibold">About this project</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {project.description}
            </p>
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <FiMapPin />
              </span>
              <div>
                <p className="text-xs text-slate-500">Location</p>
                <p className="text-sm font-medium">{project.location}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <FaRupeeSign />
              </span>
              <div>
                <p className="text-xs text-slate-500">Budget</p>
                <p className="text-sm font-medium">
                  {formatCurrency(project.budget)}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <FiCalendar />
              </span>
              <div>
                <p className="text-xs text-slate-500">Start Date</p>
                <p className="text-sm font-medium">{formatDate(project.startDate)}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <FiCalendar />
              </span>
              <div>
                <p className="text-xs text-slate-500">End Date</p>
                <p className="text-sm font-medium">{formatDate(project.endDate)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold">Update Status</h2>
            <div className="mt-4 space-y-3">
              <FormSelect
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                options={projectStatusOptions}
              />
              <button
                onClick={handleStatusUpdate}
                disabled={saving || status === project.status}
                className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Updating..." : "Update Status"}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <FiClock className="text-slate-400" />
              <h2 className="text-base font-semibold">Timeline</h2>
            </div>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-sky-500"
                style={{ width: `${elapsedPercent}%` }}
              />
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {daysLeft > 0
                ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} left of ${totalDays}`
                : daysLeft === 0
                  ? "Ends today"
                  : `Ended ${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? "" : "s"} ago`}
            </p>
          </div>
        </div>
      </div>

      <BudgetSummaryCard projectId={project._id} />
    </div>
  );
};

export default OverviewTab;
