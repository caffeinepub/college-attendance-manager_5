import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { Download, Filter } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";
import { useAttendanceHistory, useStudents } from "../hooks/useQueries";

const TODAY = new Date().toISOString().split("T")[0];
const THIRTY_DAYS_AGO = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  .toISOString()
  .split("T")[0];

function getDayName(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en", {
    weekday: "short",
  });
}

function getAttendanceColor(pct: number) {
  if (pct >= 75) return "text-emerald-600";
  if (pct >= 60) return "text-amber-500";
  return "text-red-500";
}

function getProgressColor(pct: number) {
  if (pct >= 75) return "bg-emerald-500";
  if (pct >= 60) return "bg-amber-400";
  return "bg-red-500";
}

export default function ReportsPage() {
  const { data: students } = useStudents();
  const [startDate, setStartDate] = useState(THIRTY_DAYS_AGO);
  const [endDate, setEndDate] = useState(TODAY);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("all");

  const { data: history, isLoading: historyLoading } = useAttendanceHistory(
    startDate,
    endDate,
  );

  const { actor, isFetching } = useActor();
  const { data: studentStats, isLoading: statsLoading } = useQuery({
    queryKey: ["allStudentStats", students?.map((s) => s.studentId)],
    queryFn: async () => {
      if (!actor || !students) return [];
      return Promise.all(
        students.map((s) => actor.getStudentAttendanceStats(s.studentId)),
      );
    },
    enabled: !!actor && !isFetching && !!students && students.length > 0,
  });

  const filteredHistory = (history ?? []).filter(
    (r) => selectedStudentId === "all" || r.studentId === selectedStudentId,
  );

  const getStudentName = (id: string) =>
    students?.find((s) => s.studentId === id)?.name ?? id;

  const downloadCSV = () => {
    if (!filteredHistory.length) {
      toast.error("No data to export");
      return;
    }
    const headers = ["Student ID", "Name", "Date", "Day", "Time", "Status"];
    const rows = filteredHistory.map((r) => [
      r.studentId,
      getStudentName(r.studentId),
      r.date,
      getDayName(r.date),
      r.time,
      r.present ? "Present" : "Absent",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((c) => `"${c}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-report-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded!");
  };

  return (
    <div className="space-y-6" data-ocid="reports.page">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">
            Reports
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            View and export attendance records
          </p>
        </div>
        <Button
          data-ocid="reports.download.button"
          onClick={downloadCSV}
          variant="outline"
        >
          <Download className="w-4 h-4 mr-2" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-sm flex items-center gap-2">
            <Filter className="w-4 h-4" /> Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Start Date</Label>
              <Input
                type="date"
                data-ocid="reports.startdate.input"
                value={startDate}
                max={endDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">End Date</Label>
              <Input
                type="date"
                data-ocid="reports.enddate.input"
                value={endDate}
                min={startDate}
                max={TODAY}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Student</Label>
              <Select
                value={selectedStudentId}
                onValueChange={setSelectedStudentId}
              >
                <SelectTrigger data-ocid="reports.student.select">
                  <SelectValue placeholder="All students" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Students</SelectItem>
                  {(students ?? []).map((s) => (
                    <SelectItem key={s.studentId} value={s.studentId}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Table */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base">
            Attendance History ({filteredHistory.length} records)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {historyLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="font-semibold">Student</TableHead>
                  <TableHead className="font-semibold">Date</TableHead>
                  <TableHead className="font-semibold">Day</TableHead>
                  <TableHead className="font-semibold">Time</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHistory.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center py-12 text-muted-foreground"
                      data-ocid="reports.empty_state"
                    >
                      No attendance records found for the selected filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredHistory.slice(0, 100).map((r, i) => (
                    <TableRow
                      key={`${r.studentId}-${r.date}-${r.time}`}
                      className="hover:bg-muted/30"
                      data-ocid={`reports.item.${i + 1}`}
                    >
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">
                            {getStudentName(r.studentId)}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {r.studentId}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{r.date}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {getDayName(r.date)}
                      </TableCell>
                      <TableCell className="text-sm font-mono">
                        {r.time}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={r.present ? "default" : "destructive"}
                          className={
                            r.present
                              ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                              : ""
                          }
                        >
                          {r.present ? "Present" : "Absent"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Per-Student Stats */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base">
            Student Attendance Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          {statsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (studentStats ?? []).length === 0 ? (
            <p
              className="text-sm text-muted-foreground py-4 text-center"
              data-ocid="reports.stats.empty_state"
            >
              No student data available.
            </p>
          ) : (
            <div className="space-y-4">
              {(studentStats ?? []).map((stat, i) => {
                const student = students?.find(
                  (s) => s.studentId === stat.studentId,
                );
                const pct = stat.attendancePercentage;
                return (
                  <div
                    key={stat.studentId}
                    className="space-y-1"
                    data-ocid={`reports.stats.item.${i + 1}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-medium">
                          {student?.name ?? stat.studentId}
                        </span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {Number(stat.daysPresent)}/{Number(stat.totalDays)}{" "}
                          days
                        </span>
                      </div>
                      <span
                        className={`text-sm font-bold ${getAttendanceColor(pct)}`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`absolute left-0 top-0 h-full rounded-full transition-all ${getProgressColor(pct)}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
