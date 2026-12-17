import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiAlertTriangle, FiCheckCircle, FiArrowRight } from "react-icons/fi";
import API from "../../api/axios";
import { getErrorMsg } from "../../utils/helpers";
import Loader from "../../components/Loader";
import Alert from "../../components/Alert";

const LowStock = () => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchLowStock = async () => {
      try {
        const res = await API.get("/materials/low-stock");
        setMaterials(res.data.materials);
      } catch (err) {
        if (err.response?.status === 404) setMaterials([]);
        else setError(getErrorMsg(err, "Failed to load low stock materials"));
      } finally {
        setLoading(false);
      }
    };
    fetchLowStock();
  }, []);

  if (loading) return <Loader text="Checking stock levels..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Low Stock Alerts</h1>
        <p className="mt-1 text-sm text-slate-600">
          Materials across all your projects that are at or below their minimum level.
        </p>
      </div>

      {error && <Alert>{error}</Alert>}

      {!error && materials.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600">
            <FiCheckCircle size={26} />
          </span>
          <p className="mt-4 font-semibold">All stock levels are healthy</p>
          <p className="mt-1 text-sm text-slate-500">
            No material is below its minimum stock level.
          </p>
        </div>
      ) : (
        <>
          {materials.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              <FiAlertTriangle />
              {materials.length} material{materials.length === 1 ? "" : "s"} need
              restocking
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Material</th>
                  <th className="px-4 py-3 font-semibold">Project</th>
                  <th className="px-4 py-3 font-semibold">In Stock</th>
                  <th className="px-4 py-3 font-semibold">Min Level</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {materials.map((m) => (
                  <tr key={m._id}>
                    <td className="px-4 py-3 font-medium">{m.materialName}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {m.projectId?.projectName || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-semibold ${
                          m.quantity === 0 ? "text-red-600" : "text-amber-600"
                        }`}
                      >
                        {m.quantity} {m.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {m.minStockLevel} {m.unit}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {m.projectId?._id && (
                        <Link
                          to={`/manager/projects/${m.projectId._id}?tab=materials`}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 hover:underline"
                        >
                          Restock <FiArrowRight />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default LowStock;
