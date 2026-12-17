import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";

const styles = {
  success: "bg-green-50 text-green-700",
  error: "bg-red-50 text-red-700",
};

const Alert = ({ type = "error", children }) => {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm ${styles[type]}`}
    >
      {type === "success" ? (
        <FiCheckCircle className="shrink-0" />
      ) : (
        <FiAlertCircle className="shrink-0" />
      )}
      <span>{children}</span>
    </div>
  );
};

export default Alert;
