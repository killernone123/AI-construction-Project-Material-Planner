import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  FiSearch,
  FiEye,
  FiSlash,
  FiCheckCircle,
  FiTrash2,
  FiUsers,
} from "react-icons/fi";
import API from "../../api/axios";
import useDebounce from "../../hooks/useDebounce";
import { formatDate } from "../../utils/format";
import { getErrorMsg } from "../../utils/helpers";
import Loader from "../../components/Loader";
import Alert from "../../components/Alert";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import ConfirmDialog from "../../components/ConfirmDialog";
import FormSelect from "../../components/FormSelect";

const blockedOptions = [
  { value: "", label: "All Users" },
  { value: "false", label: "Active" },
  { value: "true", label: "Blocked" },
];

const UserDetailsModal = ({ userId, onClose }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    setData(null);
    setLoading(true);
    setError("");

    const fetchUser = async () => {
      try {
        const res = await API.get(`/admin/get-user/${userId}`);
        setData(res.data);
      } catch (err) {
        setError(getErrorMsg(err, "Failed to load user"));
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [userId]);

  return (
    <Modal open={!!userId} title="User Details" onClose={onClose}>
      {loading && <Loader text="Loading user..." />}
      {error && <Alert>{error}</Alert>}
      {data && (
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-xl font-bold text-white">
              {data.user.fullName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{data.user.fullName}</p>
              <p className="truncate text-sm text-slate-500">{data.user.email}</p>
              <p className="text-sm text-slate-500">{data.user.phone}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                data.user.isBlocked
                  ? "bg-red-100 text-red-700"
                  : "bg-green-100 text-green-700"
              }`}
            >
              {data.user.isBlocked ? "Blocked" : "Active"}
            </span>
            <span className="text-slate-500">
              Joined {formatDate(data.user.createdAt)}
            </span>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-700">Activity</h4>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {[
                { label: "Projects", value: data.activity.totalProjects },
                { label: "Tasks", value: data.activity.totalTasks },
                { label: "Materials", value: data.activity.totalMaterials },
                { label: "Expenses", value: data.activity.totalExpenses },
              ].map((a) => (
                <div key={a.label} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">{a.label}</p>
                  <p className="mt-0.5 text-xl font-bold">{a.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [blocked, setBlocked] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  const [viewId, setViewId] = useState(null);
  const [blockTarget, setBlockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [working, setWorking] = useState(false);

  const debouncedSearch = useDebounce(search, 500);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const params = { page, limit: 8 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (blocked) params.blocked = blocked;

      const res = await API.get("/admin/all-users", { params });
      setUsers(res.data.users);
      setTotalPages(res.data.totalPages);
      setTotalUsers(res.data.totalUsers);
    } catch (err) {
      if (err.response?.status === 404 && /no users/i.test(err.response.data?.msg)) {
        setUsers([]);
        setTotalPages(1);
        setTotalUsers(0);
      } else {
        setError(getErrorMsg(err, "Failed to load users"));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [debouncedSearch, blocked, page]);

  const handleBlock = async () => {
    try {
      setWorking(true);
      const res = await API.put(`/admin/block-user/${blockTarget._id}`);
      toast.success(res.data.msg);
      setBlockTarget(null);
      fetchUsers();
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setWorking(false);
    }
  };

  const handleDelete = async () => {
    try {
      setWorking(true);
      const res = await API.delete(`/admin/delete-user/${deleteTarget._id}`);
      toast.success(res.data.msg);
      setDeleteTarget(null);
      if (users.length === 1 && page > 1) setPage(page - 1);
      else fetchUsers();
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setWorking(false);
    }
  };

  const isFiltering = debouncedSearch.trim() || blocked;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manage Users</h1>
        <p className="mt-1 text-sm text-slate-600">
          {totalUsers} manager{totalUsers === 1 ? "" : "s"} found
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or email..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
          />
        </div>
        <FormSelect
          name="blocked"
          value={blocked}
          onChange={(e) => {
            setBlocked(e.target.value);
            setPage(1);
          }}
          options={blockedOptions}
        />
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <Loader text="Loading users..." />
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <FiUsers size={24} />
          </span>
          <p className="mt-4 font-semibold">
            {isFiltering ? "No users match your filters" : "No managers yet"}
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Manager</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                          {u.fullName.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{u.fullName}</p>
                          <p className="truncate text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.phone}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          u.isBlocked
                            ? "bg-red-100 text-red-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {u.isBlocked ? "Blocked" : "Active"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setViewId(u._id)}
                          title="View details"
                          className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100"
                        >
                          <FiEye size={15} />
                        </button>
                        <button
                          onClick={() => setBlockTarget(u)}
                          title={u.isBlocked ? "Unblock" : "Block"}
                          className={`rounded-lg border p-2 ${
                            u.isBlocked
                              ? "border-green-200 text-green-600 hover:bg-green-50"
                              : "border-amber-200 text-amber-600 hover:bg-amber-50"
                          }`}
                        >
                          {u.isBlocked ? <FiCheckCircle size={15} /> : <FiSlash size={15} />}
                        </button>
                        <button
                          onClick={() => setDeleteTarget(u)}
                          title="Delete"
                          className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <UserDetailsModal userId={viewId} onClose={() => setViewId(null)} />

      <ConfirmDialog
        open={!!blockTarget}
        title={blockTarget?.isBlocked ? "Unblock user?" : "Block user?"}
        message={
          blockTarget?.isBlocked
            ? `${blockTarget?.fullName} will be able to login again.`
            : `${blockTarget?.fullName} will not be able to login until unblocked.`
        }
        confirmText={blockTarget?.isBlocked ? "Unblock" : "Block"}
        loading={working}
        onConfirm={handleBlock}
        onCancel={() => setBlockTarget(null)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete user?"
        message={`${deleteTarget?.fullName} and all their projects, tasks, materials and expenses will be permanently deleted.`}
        loading={working}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default Users;
