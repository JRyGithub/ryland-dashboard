import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function IncomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Income</h1>
        <p className="text-sm text-muted-foreground">
          Log monthly wages and one-off income per person (spec.md §7.2).
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Coming in phase 2</CardTitle>
          <CardDescription>
            Wage entries per person/month, ad-hoc other income, and a joint
            vs. per-person view toggle.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
