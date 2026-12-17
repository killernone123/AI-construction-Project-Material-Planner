export const getErrorMsg = (error, fallback = "Something went wrong") =>
  error?.response?.data?.msg || fallback;

export const todayInput = () => new Date().toISOString().slice(0, 10);
