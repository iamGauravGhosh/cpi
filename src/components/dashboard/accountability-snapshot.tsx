import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CATEGORY_LABELS, type IssueCategory } from "@/lib/civic/constants";

export function AccountabilitySnapshot({
  title = "Accountability snapshot",
  description = "Community totals from reports on CivicResolve.",
  areas,
  categories,
}: {
  title?: string;
  description?: string;
  areas: { area: string; issues: number; resolved: number; pending: number }[];
  categories: {
    category: IssueCategory;
    reports: number;
    avgDays: number | null;
  }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div>
          <p className="mb-2 text-sm font-medium">Area-wise</p>
          <div className="rounded-xl ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Area</TableHead>
                  <TableHead>Issues</TableHead>
                  <TableHead>Resolved</TableHead>
                  <TableHead>Pending</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {areas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-muted-foreground">
                      No community data yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  areas.map((row) => (
                    <TableRow key={row.area}>
                      <TableCell className="font-medium">{row.area}</TableCell>
                      <TableCell>{row.issues}</TableCell>
                      <TableCell>{row.resolved}</TableCell>
                      <TableCell>{row.pending}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Issue-wise</p>
          <div className="rounded-xl ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Issue</TableHead>
                  <TableHead>Reports</TableHead>
                  <TableHead>Avg. days open</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-muted-foreground">
                      No community data yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  categories.map((row) => (
                    <TableRow key={row.category}>
                      <TableCell className="font-medium">
                        {CATEGORY_LABELS[row.category]}
                      </TableCell>
                      <TableCell>{row.reports}</TableCell>
                      <TableCell>
                        {row.avgDays == null ? "—" : `${row.avgDays} days`}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
