import { Link, Navigate, useNavigate } from "react-router-dom";
import { FiUser, FiMail, FiPhone, FiLock, FiAlertCircle } from "react-icons/fi";
import { FaHardHat } from "react-icons/fa";
import FormInput from "../components/FormInput";
import { useState } from "react";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";
import {
  isValidFullName,
  isValidEmail,
  isValidPassword,
  isValidPhone,
} from "../utils/validators";
import { toast } from "react-toastify";

const Signup = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin/dashboard" : "/manager/dashboard"}
        replace
      />
    );
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
    setServerError("");
  };

  const validate = () => {
    const newErrors = {};

    if (!form.fullName.trim()) newErrors.fullName = "FullName is Required";
    else if (form.fullName.trim().length < 2 || !isValidFullName(form.fullName))
      newErrors.fullName = "Only Alphabets allowed, minimum 2 Character";

    if (!form.email.trim()) newErrors.email = "Email is Required";
    else if (!isValidEmail(form.email)) newErrors.email = "Enter a Valid Email";

    if (!form.phone.trim()) newErrors.phone = "Phone Number is Required";
    else if (!isValidPhone(form.phone))
      newErrors.phone = "Enter a Valid Indian Phone Number";

    if (!form.password) newErrors.password = "Password is Required";
    else if (!isValidPassword(form.password))
      newErrors.password = "Invalid Password";

    if (!form.confirmPassword)
      newErrors.confirmPassword = "Please Confirm your password";
    else if (form.password !== form.confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      setLoading(true);
      setServerError("");

      const { confirmPassword, ...signupData } = form;

      const res = await API.post("/users/signup", signupData);

      toast.success(res.data.msg);
      navigate("/login", { state: { msg: res.data.msg } });
    } catch (error) {
      setServerError(error.response?.data?.msg || "Something Went Wrong");
      toast.error(error.response?.data?.msg || "Something Went Wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 text-slate-900">
            <FaHardHat size={24} />
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            Create manager account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Start planning your projects today
          </p>
        </div>

        <form
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          onSubmit={handleSubmit}
          noValidate
        >
          {serverError && (
            <div className="flex items-center gap-2 rounded-lg bg-red-100 px-3.5 py-2.5 text-sm text-red-700">
              <FiAlertCircle /> {serverError}
            </div>
          )}

          <FormInput
            label="Full Name"
            icon={FiUser}
            name="fullName"
            placeholder="Rahul Sharma"
            value={form.fullName}
            onChange={handleChange}
            error={errors.fullName}
          />
          <FormInput
            label="Email"
            icon={FiMail}
            type="email"
            name="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
          />
          <FormInput
            label="Phone Number"
            icon={FiPhone}
            type="tel"
            name="phone"
            placeholder="9876543210"
            value={form.phone}
            onChange={handleChange}
            error={errors.phone}
          />
          <FormInput
            label="Password"
            icon={FiLock}
            type="password"
            name="password"
            placeholder="Min 8 chars, Aa, 1, @"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
          />
          <FormInput
            label="Confirm Password"
            icon={FiLock}
            type="password"
            name="confirmPassword"
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-amber-700 hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;
