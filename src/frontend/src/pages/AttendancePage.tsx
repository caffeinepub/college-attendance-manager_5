import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CheckCircle2, Loader2, Save, Users, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useAttendanceByDate,
  useMarkAttendance,
  useStudents,
} from "../hooks/useQueries";

const TODAY = new Date().toISOString().split("T")[0];

function getDayName(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en", {
    weekday: "long",
  });
}

function getCurrentTime() {
  return new Date().toLocaleTimeString("en", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function AttendancePage() {
  const { data: students, isLoading: studentsLoading } = useStudents();
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const { data: existingRecords, isLoading: recordsLoading } =
    useAttendanceByDate(selectedDate);
  const markAttendance = useMarkAttendance();

  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  // Initialize attendance from existing records
  useEffect(() => {
    const map: Record<string, boolean> = {};
    if (existingRecords) {
      for (const r of existingRecords) {
        map[r.studentId] = r.present;
      }
    }
    setAttendance(map);
  }, [existingRecords]);

  const toggle = (studentId: string) => {
    setAttendance((prev) => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  const markAllPresent = () => {
    const map: Record<string, boolean> = {};
    for (const s of students ?? []) {
      map[s.studentId] = true;
    }
    setAttendance(map);
  };

  const handleSave = async () => {
    if (!students || students.length === 0) {
      toast.error("No students to save attendance for");
      return;
    }
    setSaving(true);
    const time = getCurrentTime();
    try {
      await Promise.all(
        students.map((s) =>
          markAttendance.mutateAsync({
            studentId: s.studentId,
            present: attendance[s.studentId] ?? false,
            date: selectedDate,
            time,
          }),
        ),
      );
      toast.success("Attendance saved successfully!");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const presentCount = (students ?? []).filter(
    (s) => attendance[s.studentId],
  ).length;
  const absentCount = (students?.length ?? 0) - presentCount;

  const isLoading = studentsLoading || recordsLoading;

  return (
    <div className="space-y-6" data-ocid="attendance.page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">
            Mark Attendance
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {getDayName(selectedDate)}, {selectedDate}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Select Date</Label>
            <Input
              type="date"
              data-ocid="attendance.date.input"
              value={selectedDate}
              max={TODAY}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-44"
            />
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {
            label: "Total",
            value: students?.length ?? 0,
            color: "text-foreground",
          },
          { label: "Present", value: presentCount, color: "text-emerald-600" },
          { label: "Absent", value: absentCount, color: "text-red-500" },
        ].map((stat) => (
          <Card key={stat.label} className="shadow-card border-0">
            <CardContent className="p-4 text-center">
              <p className={`text-2xl font-display font-bold ${stat.color}`}>
                {stat.value}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="shadow-card border-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <Users className="w-4 h-4" /> Student List
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              data-ocid="attendance.mark_all_present.button"
              onClick={markAllPresent}
              disabled={isLoading}
            >
              <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-500" />
              Mark All Present
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="font-semibold">Student ID</TableHead>
                  <TableHead className="font-semibold">Name</TableHead>
                  <TableHead className="font-semibold">Class</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold text-center">
                    Mark
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(students ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center py-12 text-muted-foreground"
                      data-ocid="attendance.empty_state"
                    >
                      No students enrolled. Add students first.
                    </TableCell>
                  </TableRow>
                ) : (
                  (students ?? []).map((s, i) => {
                    const isPresent = attendance[s.studentId] ?? false;
                    return (
                      <TableRow
                        key={s.studentId}
                        className={`hover:bg-muted/30 ${isPresent ? "" : "bg-red-50/30"}`}
                        data-ocid={`attendance.item.${i + 1}`}
                      >
                        <TableCell className="font-mono text-sm font-medium text-primary">
                          {s.studentId}
                        </TableCell>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{s.class}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={isPresent ? "default" : "destructive"}
                            className={
                              isPresent
                                ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                                : ""
                            }
                          >
                            {isPresent ? "Present" : "Absent"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <button
                            type="button"
                            data-ocid={`attendance.toggle.${i + 1}`}
                            onClick={() => toggle(s.studentId)}
                            className="transition-transform hover:scale-110"
                          >
                            {isPresent ? (
                              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                            ) : (
                              <XCircle className="w-6 h-6 text-red-400" />
                            )}
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          data-ocid="attendance.save_button"
          size="lg"
          onClick={handleSave}
          disabled={saving || isLoading || (students?.length ?? 0) === 0}
          className="px-8"
        >
          {saving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {saving ? "Saving..." : "Save Attendance"}
        </Button>
      </div>
    </div>
  );
}
