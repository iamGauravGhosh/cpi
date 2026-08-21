"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const areas = [
  { name: "Area A", issues: 120, resolved: 95, pending: 25 },
  { name: "Area B", issues: 87, resolved: 54, pending: 33 },
  { name: "Area C", issues: 64, resolved: 58, pending: 6 },
];

const issues = [
  { name: "Garbage", reports: 240, avg: "5 days" },
  { name: "Potholes", reports: 180, avg: "12 days" },
  { name: "Streetlights", reports: 95, avg: "7 days" },
  { name: "Drainage", reports: 110, avg: "9 days" },
];

export function AccountabilityTables() {
  return (
    <Tabs defaultValue="area" className="w-full">
      <TabsList>
        <TabsTrigger value="area">Area-wise</TabsTrigger>
        <TabsTrigger value="issue">Issue-wise</TabsTrigger>
      </TabsList>
      <TabsContent value="area" className="rounded-xl ring-1 ring-foreground/10">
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
            {areas.map((row) => (
              <TableRow key={row.name}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell>{row.issues}</TableCell>
                <TableCell>{row.resolved}</TableCell>
                <TableCell>{row.pending}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>
      <TabsContent value="issue" className="rounded-xl ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Issue</TableHead>
              <TableHead>Reports</TableHead>
              <TableHead>Avg. resolution</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {issues.map((row) => (
              <TableRow key={row.name}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell>{row.reports}</TableCell>
                <TableCell>{row.avg}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>
    </Tabs>
  );
}
