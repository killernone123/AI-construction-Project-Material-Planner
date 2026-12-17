import { useState } from "react";
import { toast } from "react-toastify";
import {
  FiCpu,
  FiTrash2,
  FiSave,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertTriangle,
  FiArrowRight,
  FiPlus,
} from "react-icons/fi";
import API from "../../../api/axios";
import { formatCurrency } from "../../../utils/format";
import { getErrorMsg } from "../../../utils/helpers";
import { priorityOptions } from "../../../utils/constants";
import FormInput from "../../../components/FormInput";
import FormSelect from "../../../components/FormSelect";
import FormTextarea from "../../../components/FormTextarea";

const sections = [
  { key: "checklist", label: "Task Checklist" },
  { key: "summary", label: "Project Summary" },
  { key: "budget", label: "Budget Insights" },
];

const AiLoading = ({ text }) => (
  <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white py-14 text-slate-500">
    <div className="h-9 w-9 animate-spin rounded-full border-4 border-violet-100 border-t-violet-500" />
    <p className="text-sm">{text}</p>
  </div>
);

const BulletList = ({ title, items, icon: Icon, tone }) => {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
            <Icon className={`mt-0.5 shrink-0 ${tone}`} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const ChecklistSection = ({ projectId }) => {
  const [count, setCount] = useState("8");
  const [countError, setCountError] = useState("");
  const [tasks, setTasks] = useState([]);
  const [errors, setErrors] = useState({});
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleGenerate = async () => {
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1 || n > 15) {
      setCountError("Enter a number between 1 and 15");
      return;
    }

    try {
      setGenerating(true);
      setCountError("");
      setErrors({});
      const res = await API.post("/ai/generate-checklist", {
        projectId,
        noOfTasks: n,
      });
      setTasks(res.data.tasks.map((t) => ({ ...t, dueDate: "" })));
      toast.success(res.data.msg);
    } catch (err) {
      toast.error(getErrorMsg(err, "Could not generate tasks"));
    } finally {
      setGenerating(false);
    }
  };

  const updateTask = (index, field, value) => {
    setTasks(tasks.map((t, i) => (i === index ? { ...t, [field]: value } : t)));
    setErrors({ ...errors, [`${index}-${field}`]: "" });
  };

  const removeTask = (index) => {
    setTasks(tasks.filter((_, i) => i !== index));
    setErrors({});
  };

  const validate = () => {
    const newErrors = {};
    tasks.forEach((t, i) => {
      const title = t.title.trim();
      const desc = t.description.trim();
      if (title.length < 3 || title.length > 100)
        newErrors[`${i}-title`] = "Title must be 3 to 100 characters";
      if (desc && (desc.length < 25 || desc.length > 500))
        newErrors[`${i}-description`] =
          "Description must be 25 to 500 characters (or leave it empty)";
    });
    return newErrors;
  };

  const handleSave = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted tasks");
      return;
    }

    const payload = tasks.map((t) => {
      const item = { title: t.title.trim(), priority: t.priority };
      if (t.description.trim()) item.description = t.description.trim();
      if (t.dueDate) item.dueDate = t.dueDate;
      return item;
    });

    try {
      setSaving(true);
      const res = await API.post("/ai/save-tasks", { projectId, tasks: payload });
      toast.success(res.data.msg);
      setTasks([]);
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
            <FiCpu />
          </span>
          <div>
            <h3 className="font-semibold">Generate a task checklist</h3>
            <p className="mt-0.5 text-sm text-slate-600">
              AI drafts tasks based on your project. Review and edit them, then
              save the ones you want.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <div className="w-40">
            <FormInput
              label="Number of tasks"
              type="number"
              name="count"
              min="1"
              max="15"
              value={count}
              onChange={(e) => {
                setCount(e.target.value);
                setCountError("");
              }}
              error={countError}
            />
          </div>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {tasks.length > 0 ? <FiRefreshCw /> : <FiCpu />}
            {generating
              ? "Generating..."
              : tasks.length > 0
                ? "Regenerate"
                : "Generate Checklist"}
          </button>
        </div>
      </div>

      {generating && <AiLoading text="AI is drafting your checklist..." />}

      {!generating && tasks.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-700">
              {tasks.length} task{tasks.length === 1 ? "" : "s"} ready to review
            </p>
            <button
              onClick={() =>
                setTasks([
                  ...tasks,
                  { title: "", description: "", priority: "medium", dueDate: "" },
                ])
              }
              className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 hover:underline"
            >
              <FiPlus /> Add another task
            </button>
          </div>

          {tasks.map((t, i) => (
            <div
              key={i}
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-start gap-3">
                <span className="mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <FormInput
                    name={`title-${i}`}
                    placeholder="Task title"
                    value={t.title}
                    onChange={(e) => updateTask(i, "title", e.target.value)}
                    error={errors[`${i}-title`]}
                  />
                </div>
                <button
                  onClick={() => removeTask(i)}
                  className="mt-0.5 rounded-lg border border-red-200 p-2.5 text-red-600 hover:bg-red-50"
                >
                  <FiTrash2 size={15} />
                </button>
              </div>

              <FormTextarea
                name={`description-${i}`}
                rows={2}
                placeholder="Description (optional)"
                value={t.description}
                onChange={(e) => updateTask(i, "description", e.target.value)}
                error={errors[`${i}-description`]}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <FormSelect
                  name={`priority-${i}`}
                  value={t.priority}
                  onChange={(e) => updateTask(i, "priority", e.target.value)}
                  options={priorityOptions}
                />
                <FormInput
                  type="date"
                  name={`due-${i}`}
                  value={t.dueDate}
                  onChange={(e) => updateTask(i, "dueDate", e.target.value)}
                />
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiSave />
              {saving ? "Saving..." : `Save ${tasks.length} Task${tasks.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const SummarySection = ({ projectId }) => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    try {
      setLoading(true);
      const res = await API.post(`/ai/generate-summary/${projectId}`);
      setReport(res.data.report);
      toast.success(res.data.msg);
    } catch (err) {
      toast.error(getErrorMsg(err, "Could not generate summary"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
              <FiCpu />
            </span>
            <div>
              <h3 className="font-semibold">Project summary report</h3>
              <p className="mt-0.5 text-sm text-slate-600">
                A short report of progress, risks and next steps from your live
                project data.
              </p>
            </div>
          </div>
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {report ? <FiRefreshCw /> : <FiCpu />}
            {loading ? "Generating..." : report ? "Regenerate" : "Generate Summary"}
          </button>
        </div>
      </div>

      {loading && <AiLoading text="AI is analysing your project..." />}

      {!loading && report && (
        <div className="space-y-4">
          <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-5">
            <h3 className="text-sm font-semibold text-violet-900">Overview</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {report.summary}
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <BulletList
              title="Highlights"
              items={report.highlights}
              icon={FiCheckCircle}
              tone="text-green-600"
            />
            <BulletList
              title="Risks"
              items={report.risks}
              icon={FiAlertTriangle}
              tone="text-amber-600"
            />
            <BulletList
              title="Next Steps"
              items={report.nextSteps}
              icon={FiArrowRight}
              tone="text-sky-600"
            />
          </div>
        </div>
      )}
    </div>
  );
};

const BudgetSection = ({ projectId }) => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    try {
      setLoading(true);
      const res = await API.post(`/ai/budget-insights/${projectId}`);
      setResult({ budget: res.data.budget, insights: res.data.insights });
      toast.success(res.data.msg);
    } catch (err) {
      toast.error(getErrorMsg(err, "Could not generate insights"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
              <FiCpu />
            </span>
            <div>
              <h3 className="font-semibold">Budget insights</h3>
              <p className="mt-0.5 text-sm text-slate-600">
                AI compares your spending with time passed and tasks completed.
              </p>
            </div>
          </div>
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {result ? <FiRefreshCw /> : <FiCpu />}
            {loading ? "Analysing..." : result ? "Regenerate" : "Get Insights"}
          </button>
        </div>
      </div>

      {loading && <AiLoading text="AI is analysing your budget..." />}

      {!loading && result && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              { label: "Total Budget", value: formatCurrency(result.budget.totalBudget) },
              { label: "Total Spent", value: formatCurrency(result.budget.totalSpent) },
              { label: "Remaining", value: formatCurrency(result.budget.remainingBudget) },
              { label: "Used", value: `${result.budget.utilizationPercent}%` },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className="mt-1 text-lg font-bold">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-5">
            <h3 className="text-sm font-semibold text-violet-900">Overview</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {result.insights.overview}
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <BulletList
              title="Insights"
              items={result.insights.insights}
              icon={FiCheckCircle}
              tone="text-sky-600"
            />
            <BulletList
              title="Risks"
              items={result.insights.risks}
              icon={FiAlertTriangle}
              tone="text-amber-600"
            />
            <BulletList
              title="Suggestions"
              items={result.insights.suggestions}
              icon={FiArrowRight}
              tone="text-green-600"
            />
          </div>
        </div>
      )}
    </div>
  );
};

const AITab = ({ projectId }) => {
  const [section, setSection] = useState("checklist");

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-lg bg-slate-100 p-1">
        {sections.map((s) => (
          <button
            key={s.key}
            onClick={() => setSection(s.key)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              section === s.key
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className={section === "checklist" ? "" : "hidden"}>
        <ChecklistSection projectId={projectId} />
      </div>
      <div className={section === "summary" ? "" : "hidden"}>
        <SummarySection projectId={projectId} />
      </div>
      <div className={section === "budget" ? "" : "hidden"}>
        <BudgetSection projectId={projectId} />
      </div>
    </div>
  );
};

export default AITab;
