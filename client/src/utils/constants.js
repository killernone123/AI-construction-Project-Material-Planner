export const projectStatusOptions = [
  { value: "planning", label: "Planning" },
  { value: "in-progress", label: "In Progress" },
  { value: "on-hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
];

export const taskStatusOptions = [
  { value: "todo", label: "To Do" },
  { value: "in-progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

export const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const unitOptions = [
  { value: "kg", label: "Kilogram (kg)" },
  { value: "ton", label: "Ton" },
  { value: "bag", label: "Bag" },
  { value: "piece", label: "Piece" },
  { value: "litre", label: "Litre" },
  { value: "meter", label: "Meter" },
  { value: "sq-ft", label: "Square Feet (sq-ft)" },
  { value: "cubic-meter", label: "Cubic Meter" },
];

export const expenseCategoryOptions = [
  { value: "material", label: "Material" },
  { value: "labour", label: "Labour" },
  { value: "equipment", label: "Equipment" },
  { value: "transport", label: "Transport" },
  { value: "permit", label: "Permit" },
  { value: "other", label: "Other" },
];

export const withAll = (options, label) => [{ value: "", label }, ...options];
