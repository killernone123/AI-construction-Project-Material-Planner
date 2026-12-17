import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiPlus,
  FiSearch,
  FiMapPin,
  FiCalendar,
  FiEye,
  FiEdit2,
  FiTrash2,
  FiFolder,
} from "react-icons/fi";
import API from "../../api/axios";
import useDebounce from "../../hooks/useDebounce";
import { formatCurrency, formatDate } from "../../utils/format";
import StatusBadge from "../../components/StatusBadge";
import Loader from "../../components/Loader";
import Alert from "../../components/Alert";
import Pagination from "../../components/Pagination";
import ConfirmDialog from "../../components/ConfirmDialog";
import FormSelect from "../../components/FormSelect";

const statusOptions = [
  { value: "", label: "All Status" },
  { value: "planning", label: "Planning" },
  { value: "in-progress", label: "In Progress" },
  { value: "on-hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
];

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProjects, setTotalProjects] = useState(0);

  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 500);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const params = { page, limit: 6 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;

      const res = await API.get("/projects/my-projects", { params });
      setProjects(res.data.projects);
      setTotalPages(res.data.totalPages);
      setTotalProjects(res.data.totalProjects);
    } catch (err) {
      if (err.response?.status === 404) {
        setProjects([]);
        setTotalPages(1);
        setTotalProjects(0);
      } else {
        setError(err.response?.data?.msg || "Failed to load projects");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [debouncedSearch, status, page]);

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatus = (e) => {
    setStatus(e.target.value);
    setPage(1);
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await API.delete(`/projects/delete/${projectToDelete._id}`);
      toast.success(res.data.msg);
      setProjectToDelete(null);

      if (projects.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        fetchProjects();
      }
    } catch (err) {
      toast.error(err.response?.data?.msg || "Failed to delete project");
    } finally {
      setDeleting(false);
    }
  };

  const isFiltering = debouncedSearch.trim() || status;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Projects</h1>
          <p className="mt-1 text-sm text-slate-600">
            {totalProjects} project{totalProjects === 1 ? "" : "s"} found
          </p>
        </div>
        <Link
          to="/manager/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-amber-400"
        >
          <FiPlus /> New Project
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={handleSearch}
            placeholder="Search by project name..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
          />
        </div>
        <div className="sm:w-48">
          <FormSelect
            name="status"
            value={status}
            onChange={handleStatus}
            options={statusOptions}
          />
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <Loader text="Loading projects..." />
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <FiFolder size={24} />
          </span>
          <p className="mt-4 font-semibold">
            {isFiltering ? "No projects match your filters" : "No projects yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {isFiltering
              ? "Try a different search or status."
              : "Create your first project to get started."}
          </p>
          {!isFiltering && (
            <Link
              to="/manager/projects/new"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <FiPlus /> Create Project
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => (
              <div
                key={p._id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:border-amber-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="line-clamp-1 text-base font-semibold">
                    {p.projectName}
                  </h3>
                  <StatusBadge value={p.status} />
                </div>

                <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                  {p.description}
                </p>

                <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                  <p className="flex items-center gap-2">
                    <FiMapPin className="text-slate-400" /> {p.location}
                  </p>
                  <p className="flex items-center gap-2">
                    <FiCalendar className="text-slate-400" />
                    {formatDate(p.startDate)} - {formatDate(p.endDate)}
                  </p>
                </div>

                <p className="mt-4 text-lg font-bold">
                  {formatCurrency(p.budget)}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                  <Link
                    to={`/manager/projects/${p._id}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    <FiEye /> View
                  </Link>
                  <Link
                    to={`/manager/projects/${p._id}/edit`}
                    className="rounded-lg border border-slate-300 p-2.5 text-slate-600 hover:bg-slate-100"
                  >
                    <FiEdit2 />
                  </Link>
                  <button
                    onClick={() => setProjectToDelete(p)}
                    className="rounded-lg border border-red-200 p-2.5 text-red-600 hover:bg-red-50"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={!!projectToDelete}
        title="Delete project?"
        message={`"${projectToDelete?.projectName}" will be permanently deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
};

export default Projects;
