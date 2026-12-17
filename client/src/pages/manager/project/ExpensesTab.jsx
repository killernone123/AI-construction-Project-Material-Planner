import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiCalendar,
  FiCreditCard,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import API from "../../../api/axios";
import useDebounce from "../../../hooks/useDebounce";
import { formatCurrency, formatDate, toInputDate } from "../../../utils/format";
import { getErrorMsg, todayInput } from "../../../utils/helpers";
import { expenseCategoryOptions, withAll } from "../../../utils/constants";
import Loader from "../../../components/Loader";
import Alert from "../../../components/Alert";
import Modal from "../../../components/Modal";
import Pagination from "../../../components/Pagination";
import ConfirmDialog from "../../../components/ConfirmDialog";
import FormInput from "../../../components/FormInput";
import FormSelect from "../../../components/FormSelect";
import FormTextarea from "../../../components/FormTextarea";
import BudgetSummaryCard from "../../../components/BudgetSummaryCard";

const categoryStyles = {
  material: "bg-amber-100 text-amber-700",
  labour: "bg-sky-100 text-sky-700",
  equipment: "bg-violet-100 text-violet-700",
  transport: "bg-emerald-100 text-emerald-700",
  permit: "bg-rose-100 text-rose-700",
  other: "bg-slate-100 text-slate-700",
};

const makeEmptyForm = () => ({
  title: "",
  category: "material",
  amount: "",
  expenseDate: todayInput(),
  note: "",
});

const ExpenseFormModal = ({ open, expense, projectId, onClose, onSaved }) => {
  const isEdit = !!expense;
  const [form, setForm] = useState(makeEmptyForm());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      expense
        ? {
            title: expense.title,
            category: expense.category,
            amount: String(expense.amount),
            expenseDate: toInputDate(expense.expenseDate),
            note: expense.note || "",
          }
        : makeEmptyForm(),
    );
  }, [open, expense]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const validate = () => {
    const newErrors = {};
    const title = form.title.trim();
    const note = form.note.trim();

    if (!title) newErrors.title = "Expense title is required";
    else if (title.length < 3 || title.length > 100)
      newErrors.title = "Title must be 3 to 100 characters";

    if (form.amount === "") newErrors.amount = "Amount is required";
    else if (isNaN(Number(form.amount)) || Number(form.amount) <= 0)
      newErrors.amount = "Amount must be greater than 0";

    if (!form.expenseDate) newErrors.expenseDate = "Date is required";

    if (note && (note.length < 10 || note.length > 300))
      newErrors.note = "Note must be 10 to 300 characters";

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
      category: form.category,
      amount: Number(form.amount),
      expenseDate: form.expenseDate,
    };
    if (form.note.trim()) payload.note = form.note.trim();

    try {
      setSaving(true);
      const res = isEdit
        ? await API.put(`/expenses/update/${expense._id}`, payload)
        : await API.post("/expenses/add-expense", { ...payload, projectId });
      toast.success(res.data.msg);
      if (res.data.isOverBudget) {
        toast.warning("This project is now over budget");
      }
      onSaved();
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? "Edit Expense" : "Add Expense"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormInput
          label="Title"
          name="title"
          placeholder="Cement purchase - 200 bags"
          value={form.title}
          onChange={handleChange}
          error={errors.title}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormSelect
            label="Category"
            name="category"
            value={form.category}
            onChange={handleChange}
            options={expenseCategoryOptions}
          />
          <FormInput
            label="Amount"
            icon={FaRupeeSign}
            type="number"
            name="amount"
            min="1"
            placeholder="84000"
            value={form.amount}
            onChange={handleChange}
            error={errors.amount}
          />
        </div>
        <FormInput
          label="Expense Date"
          icon={FiCalendar}
          type="date"
          name="expenseDate"
          value={form.expenseDate}
          onChange={handleChange}
          error={errors.expenseDate}
        />
        <FormTextarea
          label="Note (optional)"
          name="note"
          rows={3}
          placeholder="Add any details about this expense (10 to 300 characters)"
          value={form.note}
          onChange={handleChange}
          error={errors.note}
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
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Expense"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const ExpensesTab = ({ projectId }) => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalExpenses, setTotalExpenses] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const debouncedSearch = useDebounce(search, 500);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      setError("");

      const params = { page, limit: 8 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (category) params.category = category;

      const res = await API.get(`/expenses/project-expenses/${projectId}`, {
        params,
      });
      setExpenses(res.data.expenses);
      setTotalPages(res.data.totalPages);
      setTotalExpenses(res.data.totalExpenses);
    } catch (err) {
      if (err.response?.status === 404 && /no expenses/i.test(err.response.data?.msg)) {
        setExpenses([]);
        setTotalPages(1);
        setTotalExpenses(0);
      } else {
        setError(getErrorMsg(err, "Failed to load expenses"));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [projectId, debouncedSearch, category, page]);

  const afterChange = () => {
    setRefreshKey((k) => k + 1);
    fetchExpenses();
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await API.delete(`/expenses/delete/${toDelete._id}`);
      toast.success(res.data.msg);
      setToDelete(null);
      setRefreshKey((k) => k + 1);
      if (expenses.length === 1 && page > 1) setPage(page - 1);
      else fetchExpenses();
    } catch (err) {
      toast.error(getErrorMsg(err, "Failed to delete expense"));
    } finally {
      setDeleting(false);
    }
  };

  const isFiltering = debouncedSearch.trim() || category;

  return (
    <div className="space-y-6">
      <BudgetSummaryCard projectId={projectId} refreshKey={refreshKey} />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Expenses</h2>
            <p className="text-sm text-slate-500">{totalExpenses} total</p>
          </div>
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-amber-400"
          >
            <FiPlus /> Add Expense
          </button>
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
              placeholder="Search expenses..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
            />
          </div>
          <FormSelect
            name="category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            options={withAll(expenseCategoryOptions, "All Categories")}
          />
        </div>

        {error && <Alert>{error}</Alert>}

        {loading ? (
          <Loader text="Loading expenses..." />
        ) : expenses.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <FiCreditCard size={22} />
            </span>
            <p className="mt-3 font-semibold">
              {isFiltering ? "No expenses match your filters" : "No expenses yet"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Record expenses to track your budget.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {expenses.map((e) => (
                <div
                  key={e._id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{e.title}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          categoryStyles[e.category] || categoryStyles.other
                        }`}
                      >
                        {e.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(e.expenseDate)}
                      {e.note ? ` · ${e.note}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold">
                      {formatCurrency(e.amount)}
                    </span>
                    <button
                      onClick={() => {
                        setEditing(e);
                        setFormOpen(true);
                      }}
                      className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100"
                    >
                      <FiEdit2 size={15} />
                    </button>
                    <button
                      onClick={() => setToDelete(e)}
                      className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                    >
                      <FiTrash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      <ExpenseFormModal
        open={formOpen}
        expense={editing}
        projectId={projectId}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          afterChange();
        }}
      />

      <ConfirmDialog
        open={!!toDelete}
        title="Delete expense?"
        message={`"${toDelete?.title}" will be permanently deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
};

export default ExpensesTab;
