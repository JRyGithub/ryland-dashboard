import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Category management and profile (spec.md §7.6).
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Coming later</CardTitle>
          <CardDescription>
            Manage categories, update display name.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
