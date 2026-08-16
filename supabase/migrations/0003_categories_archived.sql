-- Expenditures phase (spec.md §7.3): category management supports
-- add/edit/archive rather than hard delete, so past transactions keep a
-- valid category_id after a category falls out of use.
alter table categories
  add column is_archived boolean not null default false;
