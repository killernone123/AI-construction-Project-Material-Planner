const styles = {
  planning: "bg-slate-100 text-slate-700",
  "in-progress": "bg-sky-100 text-sky-700",
  "on-hold": "bg-orange-100 text-orange-700",
  completed: "bg-green-100 text-green-700",
  todo: "bg-slate-100 text-slate-700",
  low: "bg-green-100 text-green-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
};

const StatusBadge = ({ value }) => {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[value] || styles.todo
      }`}
    >
      {value?.replace("-", " ")}
    </span>
  );
};

export default StatusBadge;
