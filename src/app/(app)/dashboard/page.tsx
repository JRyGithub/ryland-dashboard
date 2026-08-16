import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const widgets = [
  {
    title: "Cashflow summary",
    description: "Income vs. bills vs. expenditure, this month and trend.",
  },
  {
    title: "Income breakdown",
    description: "Joint total, per-person split, wage vs. other.",
  },
  {
    title: "Spend by category",
    description: "Where the money went this month.",
  },
  {
    title: "Upcoming bills",
    description: "Due in the next 7/30 days, unpaid highlighted.",
  },
  {
    title: "Todos",
    description: "Open item count per list.",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview widgets land here once Income, Expenditures, and Bills are
          built out (spec.md §7.1, §10).
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {widgets.map((widget) => (
          <Card key={widget.title}>
            <CardHeader>
              <CardTitle className="text-base">{widget.title}</CardTitle>
              <CardDescription>{widget.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
