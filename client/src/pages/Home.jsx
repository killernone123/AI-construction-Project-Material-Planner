import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiClipboard,
  FiBox,
  FiDollarSign,
  FiCpu,
  FiBarChart2,
  FiShield,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const features = [
  {
    icon: FiClipboard,
    title: "Projects & Tasks",
    text: "Create projects, break them into tasks and filter by status or priority.",
  },
  {
    icon: FiBox,
    title: "Material Stock",
    text: "Track inventory, update stock and get low stock alerts instantly.",
  },
  {
    icon: FiDollarSign,
    title: "Expense Tracking",
    text: "Record expenses and watch budget utilization and remaining budget.",
  },
  {
    icon: FiCpu,
    title: "AI Assistant",
    text: "Generate task checklists, project summaries and budget insights with AI.",
  },
  {
    icon: FiBarChart2,
    title: "Smart Dashboard",
    text: "One overview of every project, stat and alert that needs attention.",
  },
  {
    icon: FiShield,
    title: "Secure Access",
    text: "JWT login with role based access and ownership based data protection.",
  },
];

const steps = [
  {
    no: "01",
    title: "Create a project",
    text: "Add your site, budget and timeline.",
  },
  {
    no: "02",
    title: "Plan tasks & materials",
    text: "Let AI draft the checklist, then edit it.",
  },
  {
    no: "03",
    title: "Track & control cost",
    text: "Log expenses and stay under budget.",
  },
];

const Home = () => {
  const { user } = useAuth();
  const dashboardPath =
    user?.role === "admin" ? "/admin/dashboard" : "/manager/dashboard";

  return (
    <div>
      <section className="relative overflow-hidden bg-slate-900">
        <div className="absolute inset-0 opacity-10 [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:40px_40px]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <FiCpu /> AI powered construction planning
          </span>
          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Plan projects. Manage materials.{" "}
            <span className="text-amber-400">Control every rupee.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-slate-300">
            One place for project managers and contractors to run tasks, stock,
            expenses and budgets, with AI doing the repetitive planning work.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-slate-900 transition hover:bg-amber-400"
              >
                Go to Dashboard <FiArrowRight />
              </Link>
            ) : (
              <>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-slate-900 transition hover:bg-amber-400"
                >
                  Get Started Free <FiArrowRight />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-lg border border-slate-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Login
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight">
            Everything a site manager needs
          </h2>
          <p className="mt-3 text-slate-600">
            Built around how construction projects actually run day to day.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-slate-200 bg-white p-6 transition hover:border-amber-300 hover:shadow-md"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <f.icon size={20} />
              </span>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {f.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight">How it works</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.no} className="flex gap-4">
                <span className="text-3xl font-extrabold text-amber-500">
                  {s.no}
                </span>
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-amber-500 p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Ready to run your next project smarter?
            </h2>
            <p className="mt-1 text-slate-800">
              Create your manager account in under a minute.
            </p>
          </div>
          <Link
            to="/signup"
            className="rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Create Account
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
