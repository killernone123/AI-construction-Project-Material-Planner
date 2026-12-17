import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiBox,
  FiAlertTriangle,
  FiRepeat,
} from "react-icons/fi";
import API from "../../../api/axios";
import useDebounce from "../../../hooks/useDebounce";
import { formatCurrency } from "../../../utils/format";
import { getErrorMsg } from "../../../utils/helpers";
import { unitOptions } from "../../../utils/constants";
import Loader from "../../../components/Loader";
import Alert from "../../../components/Alert";
import Modal from "../../../components/Modal";
import Pagination from "../../../components/Pagination";
import ConfirmDialog from "../../../components/ConfirmDialog";
import FormInput from "../../../components/FormInput";
import FormSelect from "../../../components/FormSelect";

const emptyForm = {
  materialName: "",
  unit: "bag",
  quantity: "",
  minStockLevel: "",
  costPerUnit: "",
};

const MaterialFormModal = ({ open, material, projectId, onClose, onSaved }) => {
  const isEdit = !!material;
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      material
        ? {
            materialName: material.materialName,
            unit: material.unit,
            quantity: String(material.quantity),
            minStockLevel: String(material.minStockLevel),
            costPerUnit: String(material.costPerUnit),
          }
        : emptyForm,
    );
  }, [open, material]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const isNegative = (v) => isNaN(Number(v)) || Number(v) < 0;

  const validate = () => {
    const newErrors = {};
    const name = form.materialName.trim();

    if (!name) newErrors.materialName = "Material name is required";
    else if (name.length < 2 || name.length > 100)
      newErrors.materialName = "Name must be 2 to 100 characters";

    if (!isEdit) {
      if (form.quantity === "") newErrors.quantity = "Quantity is required";
      else if (isNegative(form.quantity))
        newErrors.quantity = "Quantity cannot be negative";
    }

    if (form.minStockLevel !== "" && isNegative(form.minStockLevel))
      newErrors.minStockLevel = "Cannot be negative";

    if (form.costPerUnit === "") newErrors.costPerUnit = "Cost per unit is required";
    else if (isNegative(form.costPerUnit))
      newErrors.costPerUnit = "Cost cannot be negative";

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
      materialName: form.materialName.trim(),
      unit: form.unit,
      minStockLevel: Number(form.minStockLevel || 0),
      costPerUnit: Number(form.costPerUnit),
    };

    try {
      setSaving(true);
      const res = isEdit
        ? await API.put(`/materials/update/${material._id}`, payload)
        : await API.post("/materials/add-material", {
            ...payload,
            quantity: Number(form.quantity),
            projectId,
          });
      toast.success(res.data.msg);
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
      title={isEdit ? "Edit Material" : "Add Material"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormInput
          label="Material Name"
          name="materialName"
          placeholder="Cement (OPC 53)"
          value={form.materialName}
          onChange={handleChange}
          error={errors.materialName}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormSelect
            label="Unit"
            name="unit"
            value={form.unit}
            onChange={handleChange}
            options={unitOptions}
          />
          {!isEdit && (
            <FormInput
              label="Opening Quantity"
              type="number"
              name="quantity"
              min="0"
              placeholder="100"
              value={form.quantity}
              onChange={handleChange}
              error={errors.quantity}
            />
          )}
          <FormInput
            label="Min Stock Level"
            type="number"
            name="minStockLevel"
            min="0"
            placeholder="20"
            value={form.minStockLevel}
            onChange={handleChange}
            error={errors.minStockLevel}
          />
          <FormInput
            label="Cost Per Unit (₹)"
            type="number"
            name="costPerUnit"
            min="0"
            placeholder="400"
            value={form.costPerUnit}
            onChange={handleChange}
            error={errors.costPerUnit}
          />
        </div>
        {isEdit && (
          <p className="text-xs text-slate-500">
            To change the quantity, use the Update Stock option.
          </p>
        )}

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
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Material"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const StockModal = ({ open, material, onClose, onSaved }) => {
  const [action, setAction] = useState("add");
  const [quantity, setQuantity] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setAction("add");
      setQuantity("");
      setError("");
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const qty = Number(quantity);

    if (quantity === "" || isNaN(qty) || qty <= 0) {
      setError("Quantity must be greater than 0");
      return;
    }
    if (action === "use" && qty > material.quantity) {
      setError(`Only ${material.quantity} ${material.unit} available in stock`);
      return;
    }

    try {
      setSaving(true);
      const res = await API.put(`/materials/update-stock/${material._id}`, {
        action,
        quantity: qty,
      });
      toast.success(res.data.msg);
      if (res.data.isLowStock) {
        toast.warning(`${material.materialName} is now low on stock`);
      }
      onSaved();
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  if (!material) return null;

  return (
    <Modal open={open} title="Update Stock" onClose={onClose} size="max-w-md">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <p className="font-semibold">{material.materialName}</p>
          <p className="text-slate-600">
            Current stock: {material.quantity} {material.unit}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "add", label: "Add Stock" },
            { value: "use", label: "Use Stock" },
          ].map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                setAction(o.value);
                setError("");
              }}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                action === o.value
                  ? "border-amber-500 bg-amber-50 text-amber-800"
                  : "border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <FormInput
          label={`Quantity (${material.unit})`}
          type="number"
          name="quantity"
          min="0"
          placeholder="10"
          value={quantity}
          onChange={(e) => {
            setQuantity(e.target.value);
            setError("");
          }}
          error={error}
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
            {saving ? "Updating..." : "Update Stock"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const MaterialsTab = ({ projectId }) => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMaterials, setTotalMaterials] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [stockTarget, setStockTarget] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 500);

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      setError("");

      const params = { page, limit: 8 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await API.get(`/materials/project-materials/${projectId}`, {
        params,
      });
      setMaterials(res.data.materials);
      setTotalPages(res.data.totalPages);
      setTotalMaterials(res.data.totalMaterials);
    } catch (err) {
      if (err.response?.status === 404 && /no materials/i.test(err.response.data?.msg)) {
        setMaterials([]);
        setTotalPages(1);
        setTotalMaterials(0);
      } else {
        setError(getErrorMsg(err, "Failed to load materials"));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [projectId, debouncedSearch, page]);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await API.delete(`/materials/delete/${toDelete._id}`);
      toast.success(res.data.msg);
      setToDelete(null);
      if (materials.length === 1 && page > 1) setPage(page - 1);
      else fetchMaterials();
    } catch (err) {
      toast.error(getErrorMsg(err, "Failed to delete material"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Materials</h2>
          <p className="text-sm text-slate-500">{totalMaterials} total</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-amber-400"
        >
          <FiPlus /> Add Material
        </button>
      </div>

      <div className="relative">
        <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search materials..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
        />
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <Loader text="Loading materials..." />
      ) : materials.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <FiBox size={22} />
          </span>
          <p className="mt-3 font-semibold">
            {debouncedSearch.trim() ? "No materials match your search" : "No materials yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Add the materials you need for this project.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Material</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 font-semibold">Min Level</th>
                  <th className="px-4 py-3 font-semibold">Cost / Unit</th>
                  <th className="px-4 py-3 font-semibold">Stock Value</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {materials.map((m) => {
                  const low = m.quantity <= m.minStockLevel;
                  return (
                    <tr key={m._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-medium">{m.materialName}</td>
                      <td className="px-4 py-3">
                        <span className="mr-2">
                          {m.quantity} {m.unit}
                        </span>
                        {low && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                            <FiAlertTriangle size={11} /> Low
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {m.minStockLevel} {m.unit}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatCurrency(m.costPerUnit)}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {formatCurrency(m.quantity * m.costPerUnit)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setStockTarget(m)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                          >
                            <FiRepeat size={13} /> Stock
                          </button>
                          <button
                            onClick={() => {
                              setEditing(m);
                              setFormOpen(true);
                            }}
                            className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100"
                          >
                            <FiEdit2 size={14} />
                          </button>
                          <button
                            onClick={() => setToDelete(m)}
                            className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <MaterialFormModal
        open={formOpen}
        material={editing}
        projectId={projectId}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          fetchMaterials();
        }}
      />

      <StockModal
        open={!!stockTarget}
        material={stockTarget}
        onClose={() => setStockTarget(null)}
        onSaved={() => {
          setStockTarget(null);
          fetchMaterials();
        }}
      />

      <ConfirmDialog
        open={!!toDelete}
        title="Delete material?"
        message={`"${toDelete?.materialName}" will be permanently deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
};

export default MaterialsTab;
