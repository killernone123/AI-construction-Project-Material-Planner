const FormTextarea = ({
  label,
  name,
  value,
  onChange,
  placeholder,
  error,
  rows = 4,
  hint,
}) => {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
            : "border-slate-300 focus:border-amber-500 focus:ring-amber-200"
        }`}
      />
      <div className="mt-1 flex justify-between gap-3">
        {error ? (
          <p className="text-xs text-red-600">{error}</p>
        ) : (
          <span />
        )}
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
};

export default FormTextarea;
