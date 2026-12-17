import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiArrowLeft,
  FiFolder,
  FiMapPin,
  FiCalendar,
  FiSave,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import API from "../../api/axios";
import { toInputDate } from "../../utils/format";
import { getErrorMsg } from "../../utils/helpers";
import { projectStatusOptions } from "../../utils/constants";
import FormInput from "../../components/FormInput";
import FormSelect from "../../components/FormSelect";
import FormTextarea from "../../components/FormTextarea";
import Loader from "../../components/Loader";
import Alert from "../../components/Alert";

const emptyForm = {
  projectName: "",
  description: "",
  location: "",
  budget: "",
  startDate: "",
  endDate: "",
  status: "planning",
};

const ProjectForm = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [pageLoading, setPageLoading] = useState(isEdit);
  const [pageError, setPageError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;

    const fetchProject = async () => {
      try {
        const res = await API.get(`/projects/get-project/${id}`);
        const p = res.data.project;
        setForm({
          projectName: p.projectName,
          description: p.description,
          location: p.location,
          budget: String(p.budget),
          startDate: toInputDate(p.startDate),
          endDate: toInputDate(p.endDate),
          status: p.status,
        });
      } catch (err) {
        setPageError(getErrorMsg(err, "Failed to load project"));
      } finally {
        setPageLoading(false);
      }
    };
    fetchProject();
  }, [id, isEdit]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const validate = () => {
    const newErrors = {};
    const name = form.projectName.trim();
    const desc = form.description.trim();

    if (!name) newErrors.projectName = "Project name is required";
    else if (name.length < 3 || name.length > 100)
      newErrors.projectName = "Project name must be 3 to 100 characters";

    if (!desc) newErrors.description = "Description is required";
    else if (desc.length < 25 || desc.length > 500)
      newErrors.description = "Description must be 25 to 500 characters";

    if (!form.location.trim()) newErrors.location = "Location is required";

    if (form.budget === "") newErrors.budget = "Budget is required";
    else if (isNaN(Number(form.budget)) || Number(form.budget) <= 0)
      newErrors.budget = "Budget must be greater than 0";

    if (!form.startDate) newErrors.startDate = "Start date is required";
    if (!form.endDate) newErrors.endDate = "End date is required";
    else if (form.startDate && form.endDate < form.startDate)
      newErrors.endDate = "End date cannot be before start date";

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
      projectName: form.projectName.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      budget: Number(form.budget),
      startDate: form.startDate,
      endDate: form.endDate,
      status: form.status,
    };

    try {
      setSaving(true);

      if (isEdit) {
        const res = await API.put(`/projects/update/${id}`, payload);
        toast.success(res.data.msg);
        navigate(`/manager/projects/${id}`);
      } else {
        const res = await API.post("/projects/add-project", payload);
        toast.success(res.data.msg);
        navigate(`/manager/projects/${res.data.project._id}`);
      }
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  if (pageLoading) return <Loader text="Loading project..." />;
  if (pageError) return <Alert>{pageError}</Alert>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to={isEdit ? `/manager/projects/${id}` : "/manager/projects"}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <FiArrowLeft /> Back
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">
          {isEdit ? "Edit Project" : "Create New Project"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEdit
            ? "Update the project details and status."
            : "Add the basic details of your construction project."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"
      >
        <FormInput
          label="Project Name"
          icon={FiFolder}
          name="projectName"
          placeholder="Sunrise Apartments - Tower A"
          value={form.projectName}
          onChange={handleChange}
          error={errors.projectName}
        />

        <FormTextarea
          label="Description"
          name="description"
          placeholder="Describe the scope of work, building type and key requirements..."
          value={form.description}
          onChange={handleChange}
          error={errors.description}
          hint={`${form.description.trim().length}/500 (min 25)`}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput
            label="Location"
            icon={FiMapPin}
            name="location"
            placeholder="Pune, Maharashtra"
            value={form.location}
            onChange={handleChange}
            error={errors.location}
          />
          <FormInput
            label="Budget"
            icon={FaRupeeSign}
            type="number"
            name="budget"
            min="1"
            placeholder="2500000"
            value={form.budget}
            onChange={handleChange}
            error={errors.budget}
          />
          <FormInput
            label="Start Date"
            icon={FiCalendar}
            type="date"
            name="startDate"
            value={form.startDate}
            onChange={handleChange}
            error={errors.startDate}
          />
          <FormInput
            label="End Date"
            icon={FiCalendar}
            type="date"
            name="endDate"
            value={form.endDate}
            onChange={handleChange}
            error={errors.endDate}
          />
        </div>

        <FormSelect
          label="Status"
          name="status"
          value={form.status}
          onChange={handleChange}
          options={projectStatusOptions}
        />

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
          <Link
            to={isEdit ? `/manager/projects/${id}` : "/manager/projects"}
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FiSave />
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Project"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProjectForm;
