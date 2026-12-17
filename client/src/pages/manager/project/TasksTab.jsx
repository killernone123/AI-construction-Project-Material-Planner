import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiCalendar,
  FiCpu,
  FiClipboard,
} from "react-icons/fi";
import API from "../../../api/axios";
import useDebounce from "../../../hooks/useDebounce";
import { formatDate, toInputDate } from "../../../utils/format";
import { getErrorMsg } from "../../../utils/helpers";
import {
  taskStatusOptions,
  priorityOptions,
  withAll,
} from "../../../utils/constants";
import StatusBadge from "../../../components/StatusBadge";
import Loader from "../../../components/Loader";
import Alert from "../../../components/Alert";
import Modal from "../../../components/Modal";
import Pagination from "../../../components/Pagination";
import ConfirmDialog from "../../../components/ConfirmDialog";
import FormInput from "../../../components/FormInput";
import FormSelect from "../../../components/FormSelect";
import FormTextarea from "../../../components/FormTextarea";

const emptyForm = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "",
};

const TaskFormModal = ({ open, task, projectId, onClose, onSaved }) => {
  const isEdit = !!task;
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      task
        ? {
            title: task.title,
            description: task.description || "",
            status: task.status,
            priority: task.priority,
            dueDate: toInputDate(task.dueDate),
          }
        : emptyForm,
    );
  }, [open, task]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const validate = () => {
    const newErrors = {};
    const title = form.title.trim();
    const desc = form.description.trim();

    if (!title) newErrors.title = "Task title is required";
    else if (title.length < 3 || title.length > 100)
      newErrors.title = "Title must be 3 to 100 characters";

    if (desc && (desc.length < 25 || desc.length > 500))
      newErrors.description = "Description must be 25 to 500 characters";

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      title: form.title.trim(),
      status: form.status,
      priority: form.priority,
    };
    if (form.description.trim()) payload.description = form.description.trim();
    if (form.dueDate) payload.dueDate = form.dueDate;

    try {
      setSaving(true);
      const res = isEdit
        ? await API.put(`/tasks/update/${task._id}`, payload)
        : await API.post("/tasks/add-task", { ...payload, projectId });
      toast.success(res.data.msg);
      onSaved();
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={isEdit ? "Edit Task" : "Add Task"} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormInput
          label="Title"
          name="title"
          placeholder="Lay foundation reinforcement"
          value={form.title}
          onChange={handleChange}
          error={errors.title}
        />
        <FormTextarea
          label="Description (optional)"
          name="description"
          rows={3}
          placeholder="Add details about this task (25 to 500 characters)"
          value={form.description}
          onChange={handleChange}
          error={errors.description}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormSelect
            label="Status"
            name="status"
            value={form.status}
            onChange={handleChange}
            options={taskStatusOptions}
          />
          <FormSelect
            label="Priority"
            name="priority"
            value={form.priority}
            onChange={handleChange}
            options={priorityOptions}
          />
        </div>
        <FormInput
          label="Due Date (optional)"
          icon={FiCalendar}
          type="date"
          name="dueDate"
          value={form.dueDate}
          onChange={handleChange}
        />

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Task"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const TasksTab = ({ projectId }) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 500);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const params = { page, limit: 6 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;
      if (priority) params.priority = priority;

      const res = await API.get(`/tasks/project-tasks/${projectId}`, { params });
      setTasks(res.data.tasks);
      setTotalPages(res.data.totalPages);
      setTotalTasks(res.data.totalTasks);
    } catch (err) {
      if (err.response?.status === 404 && /no tasks/i.test(err.response.data?.msg)) {
        setTasks([]);
        setTotalPages(1);
        setTotalTasks(0);
      } else {
        setError(getErrorMsg(err, "Failed to load tasks"));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [projectId, debouncedSearch, status, priority, page]);

  const openAdd = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleSaved = () => {
    setModalOpen(false);
    fetchTasks();
  };

  const handleQuickStatus = async (task, newStatus) => {
    try {
      const res = await API.put(`/tasks/update/${task._id}`, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t._id === task._id ? res.data.updatedTask : t)),
      );
      toast.success(res.data.msg);
    } catch (err) {
      toast.error(getErrorMsg(err));
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await API.delete(`/tasks/delete/${taskToDelete._id}`);
      toast.success(res.data.msg);
      setTaskToDelete(null);
      if (tasks.length === 1 && page > 1) setPage(page - 1);
      else fetchTasks();
    } catch (err) {
      toast.error(getErrorMsg(err, "Failed to delete task"));
    } finally {
      setDeleting(false);
    }
  };

  const isFiltering = debouncedSearch.trim() || status || priority;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Tasks</h2>
          <p className="text-sm text-slate-500">{totalTasks} total</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-amber-400"
        >
          <FiPlus /> Add Task
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_11rem_11rem]">
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search tasks..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
          />
        </div>
        <FormSelect
          name="status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          options={withAll(taskStatusOptions, "All Status")}
        />
        <FormSelect
          name="priority"
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          options={withAll(priorityOptions, "All Priority")}
        />
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <Loader text="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <FiClipboard size={22} />
          </span>
          <p className="mt-3 font-semibold">
            {isFiltering ? "No tasks match your filters" : "No tasks yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {isFiltering
              ? "Try changing the search or filters."
              : "Add a task manually or generate a checklist with AI."}
          </p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {tasks.map((t) => {
              const due = toInputDate(t.dueDate);
              const overdue = due && due < today && t.status !== "completed";
              return (
                <div
                  key={t._id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-semibold ${
                          t.status === "completed" ? "text-slate-400 line-through" : ""
                        }`}
                      >
                        {t.title}
                      </h3>
                      {t.isAIGenerated && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">
                          <FiCpu size={11} /> AI
                        </span>
                      )}
                    </div>
                    {t.description && (
                      <p className="mt-1 text-sm text-slate-600">{t.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                      <StatusBadge value={t.priority} />
                      {due && (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            overdue ? "font-semibold text-red-600" : "text-slate-500"
                          }`}
                        >
                          <FiCalendar /> {formatDate(t.dueDate)}
                          {overdue && " (overdue)"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={t.status}
                      onChange={(e) => handleQuickStatus(t, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium outline-none focus:border-amber-500"
                    >
                      {taskStatusOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => openEdit(t)}
                      className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100"
                    >
                      <FiEdit2 size={15} />
                    </button>
                    <button
                      onClick={() => setTaskToDelete(t)}
                      className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                    >
                      <FiTrash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <TaskFormModal
        open={modalOpen}
        task={editingTask}
        projectId={projectId}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={!!taskToDelete}
        title="Delete task?"
        message={`"${taskToDelete?.title}" will be permanently deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
};

export default TasksTab;
