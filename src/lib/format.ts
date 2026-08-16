const currencyFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

export const formatCurrency = (amount: number | string) => {
  const value = typeof amount === "string" ? Number(amount) : amount;
  return currencyFormatter.format(value);
};

export const monthName = (month: number) =>
  new Date(2000, month - 1, 1).toLocaleString("en-GB", { month: "long" });
