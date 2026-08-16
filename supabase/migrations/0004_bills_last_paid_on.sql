-- Bills phase (spec.md §7.4): "mark-as-paid toggle (resets next month for
-- recurring bills)" needs an automatic reset with no scheduled job. A plain
-- is_paid boolean can't do that on its own, so last_paid_on replaces it —
-- paid status is derived from whether last_paid_on falls in the bill's
-- current period (this calendar month for monthly, this calendar year for
-- yearly, ever for one_off), computed in the app rather than reset by cron.
alter table bills
  add column last_paid_on date;

alter table bills
  drop column is_paid;
