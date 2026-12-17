import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FiUser, FiMail, FiPhone, FiLock, FiSave } from "react-icons/fi";
import API from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/format";
import {
  isValidFullName,
  isValidEmail,
  isValidPhone,
  isValidPassword,
} from "../../utils/validators";
import FormInput from "../../components/FormInput";
import Loader from "../../components/Loader";
import Alert from "../../components/Alert";

const Profile = () => {
  const { updateUser } = useAuth();

  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [profile, setProfile] = useState(null);

  const [details, setDetails] = useState({ fullName: "", email: "", phone: "" });
  const [detailsErrors, setDetailsErrors] = useState({});
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [passwords, setPasswords] = useState({
    password: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await API.get("/users/profile");
        const u = res.data.user;
        setProfile(u);
        setDetails({ fullName: u.fullName, email: u.email, phone: u.phone });
      } catch (err) {
        setPageError(err.response?.data?.msg || "Failed to load profile");
      } finally {
        setPageLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleDetailsChange = (e) => {
    setDetails({ ...details, [e.target.name]: e.target.value });
    setDetailsErrors({ ...detailsErrors, [e.target.name]: "" });
  };

  const validateDetails = () => {
    const newErrors = {};

    if (!details.fullName.trim()) newErrors.fullName = "Full name is required";
    else if (
      details.fullName.trim().length < 2 ||
      !isValidFullName(details.fullName)
    )
      newErrors.fullName = "Only alphabets allowed, minimum 2 characters";

    if (!details.email.trim()) newErrors.email = "Email is required";
    else if (!isValidEmail(details.email))
      newErrors.email = "Enter a valid email";

    if (!details.phone.trim()) newErrors.phone = "Phone number is required";
    else if (!isValidPhone(details.phone))
      newErrors.phone = "Enter a valid Indian phone number";

    return newErrors;
  };

  const handleDetailsSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateDetails();
    if (Object.keys(validationErrors).length > 0) {
      setDetailsErrors(validationErrors);
      return;
    }

    try {
      setDetailsLoading(true);
      const res = await API.put("/users/update-profile", details);
      updateUser(res.data.user);
      setProfile(res.data.user);
      toast.success(res.data.msg);
    } catch (err) {
      toast.error(err.response?.data?.msg || "Something went wrong");
    } finally {
      setDetailsLoading(false);
    }
  };

  const handlePasswordChange = (e) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
    setPasswordErrors({ ...passwordErrors, [e.target.name]: "" });
  };

  const validatePasswords = () => {
    const newErrors = {};

    if (!passwords.password) newErrors.password = "New password is required";
    else if (!isValidPassword(passwords.password))
      newErrors.password =
        "8-20 chars with uppercase, lowercase, number & special (@.#$!%*?&)";

    if (!passwords.confirmPassword)
      newErrors.confirmPassword = "Please confirm your password";
    else if (passwords.password !== passwords.confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";

    return newErrors;
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validatePasswords();
    if (Object.keys(validationErrors).length > 0) {
      setPasswordErrors(validationErrors);
      return;
    }

    try {
      setPasswordLoading(true);
      const res = await API.put("/users/update-profile", {
        password: passwords.password,
      });
      setPasswords({ password: "", confirmPassword: "" });
      toast.success(res.data.msg);
    } catch (err) {
      toast.error(err.response?.data?.msg || "Something went wrong");
    } finally {
      setPasswordLoading(false);
    }
  };

  if (pageLoading) return <Loader text="Loading profile..." />;
  if (pageError) return <Alert>{pageError}</Alert>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update your personal details and password.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-fit rounded-xl border border-slate-200 bg-white p-6 text-center">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-900 text-3xl font-bold text-white">
            {profile.fullName.charAt(0).toUpperCase()}
          </span>
          <h2 className="mt-4 text-lg font-semibold">{profile.fullName}</h2>
          <p className="text-sm text-slate-500">{profile.email}</p>
          <span className="mt-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold capitalize text-amber-800">
            {profile.role}
          </span>
          <p className="mt-4 text-xs text-slate-500">
            Member since {formatDate(profile.createdAt)}
          </p>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <form
            onSubmit={handleDetailsSubmit}
            noValidate
            className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-semibold">Personal Details</h2>

            <FormInput
              label="Full Name"
              icon={FiUser}
              name="fullName"
              placeholder="Rahul Sharma"
              value={details.fullName}
              onChange={handleDetailsChange}
              error={detailsErrors.fullName}
            />
            <FormInput
              label="Email"
              icon={FiMail}
              type="email"
              name="email"
              placeholder="you@example.com"
              value={details.email}
              onChange={handleDetailsChange}
              error={detailsErrors.email}
            />
            <FormInput
              label="Phone Number"
              icon={FiPhone}
              type="tel"
              name="phone"
              placeholder="9876543210"
              value={details.phone}
              onChange={handleDetailsChange}
              error={detailsErrors.phone}
            />

            <button
              type="submit"
              disabled={detailsLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiSave /> {detailsLoading ? "Saving..." : "Save Changes"}
            </button>
          </form>

          <form
            onSubmit={handlePasswordSubmit}
            noValidate
            className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-semibold">Change Password</h2>

            <FormInput
              label="New Password"
              icon={FiLock}
              type="password"
              name="password"
              placeholder="Min 8 chars, Aa, 1, @"
              value={passwords.password}
              onChange={handlePasswordChange}
              error={passwordErrors.password}
            />
            <FormInput
              label="Confirm New Password"
              icon={FiLock}
              type="password"
              name="confirmPassword"
              placeholder="Re-enter new password"
              value={passwords.confirmPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.confirmPassword}
            />

            <button
              type="submit"
              disabled={passwordLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiLock /> {passwordLoading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
