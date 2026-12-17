const Loader = ({ text = "Loading..." }) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-amber-500" />
      <p className="text-sm">{text}</p>
    </div>
  );
};

export default Loader;
