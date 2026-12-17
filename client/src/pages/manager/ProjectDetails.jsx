import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FiArrowLeft, FiEdit2, FiTrash2 } from "react-icons/fi";
import API from "../../api/axios";
import { getErrorMsg } from "../../utils/helpers";
import StatusBadge from "../../components/StatusBadge";
import Loader from "../../components/Loader";
import Alert from "../../components/Alert";
import ConfirmDialog from "../../components/ConfirmDialog";
import OverviewTab from "./project/OverviewTab";
import TasksTab from "./project/TasksTab";
import MaterialsTab from "./project/MaterialsTab";
import ExpensesTab from "./project/ExpensesTab";
import AITab from "./project/AITab";

const tabs = [
  { key: "overview", label: "Overview" },
  { key: "tasks", label: "Tasks" },
  { key: "materials", label: "Materials" },
  { key: "expenses", label: "Expenses" },
  { key: "ai", label: "AI Assistant" },
];

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = tabs.some((t) => t.key === searchParams.get("tab"))
    ? searchParams.get("tab")
    : "overview";

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchProject = async () => {
    try {
      const res = await API.get(`/projects/get-project/${id}`);
      setProject(res.data.project);
    } catch (err) {
      setError(getErrorMsg(err, "Failed to load project"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setError("");
    fetchProject();
  }, [id]);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await API.delete(`/projects/delete/${id}`);
      toast.success(res.data.msg);
      navigate("/manager/projects");
    } catch (err) {
      toast.error(getErrorMsg(err, "Failed to delete project"));
      setDeleting(false);
    }
  };

  if (loading) return <Loader text="Loading project..." />;
  if (error) {
    return (
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <Link
          to="/manager/projects"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:underline"
        >
          <FiArrowLeft /> Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/manager/projects"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <FiArrowLeft /> All Projects
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">
                {project.projectName}
              </h1>
              <StatusBadge value={project.status} />
            </div>
            <p className="mt-1 text-sm text-slate-600">{project.location}</p>
          </div>

          <div className="flex gap-2">
            <Link
              to={`/manager/projects/${id}/edit`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <FiEdit2 /> Edit
            </Link>
            <button
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <FiTrash2 /> Delete
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border-b border-slate-200">
        <div className="flex min-w-max gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSearchParams({ tab: tab.key })}
              className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                activeTab === tab.key
                  ? "border-amber-500 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "overview" && (
        <OverviewTab project={project} onUpdated={fetchProject} />
      )}
      {activeTab === "tasks" && <TasksTab projectId={id} />}
      {activeTab === "materials" && <MaterialsTab projectId={id} />}
      {activeTab === "expenses" && <ExpensesTab projectId={id} />}
      {activeTab === "ai" && <AITab projectId={id} />}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete project?"
        message="This will permanently delete the project along with all its tasks, materials and expenses."
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
};

export default ProjectDetails;
