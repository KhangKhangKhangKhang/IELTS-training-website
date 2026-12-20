export const formatVnd = (amount) =>
  `${Math.round(Number(amount) || 0).toLocaleString("vi-VN")} ₫`;

export const formatMonthLabel = (monthKey) => {
  if (!monthKey || !monthKey.includes("-")) return monthKey || "";
  const [y, m] = monthKey.split("-");
  return `Tháng ${Number(m)}/${y}`;
};
