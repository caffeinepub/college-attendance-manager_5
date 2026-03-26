import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  Brain,
  Lightbulb,
  TrendingDown,
  Users,
} from "lucide-react";
import { useMemo } from "react";
import {
  useAttendanceHistory,
  useStudents,
  useTopAbsentees,
} from "../hooks/useQueries";

const THIRTY_DAYS_AGO = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  .toISOString()
  .split("T")[0];
const TODAY = new Date().toISOString().split("T")[0];

function getDayName(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en", {
    weekday: "long",
  });
}

export default function AIInsightsPage() {
  const { data: students, isLoading: studentsLoading } = useStudents();
  const { data: topAbsentees, isLoading: absenteesLoading } = useTopAbsentees();
  const { data: history, isLoading: historyLoading } = useAttendanceHistory(
    THIRTY_DAYS_AGO,
    TODAY,
  );

  const atRisk = (topAbsentees ?? []).filter(
    (s) => s.attendancePercentage < 75,
  );
  const critical = atRisk.filter((s) => s.attendancePercentage < 60);

  // Class-wise summary
  const classStats = useMemo(() => {
    if (!students || !history) return [];
    const classMap: Record<
      string,
      { total: number; present: number; students: Set<string> }
    > = {};
    for (const s of students) {
      if (!classMap[s.class]) {
        classMap[s.class] = { total: 0, present: 0, students: new Set() };
      }
      classMap[s.class].students.add(s.studentId);
    }
    for (const r of history) {
      const student = students.find((s) => s.studentId === r.studentId);
      if (!student) continue;
      const cls = student.class;
      if (!classMap[cls]) continue;
      classMap[cls].total++;
      if (r.present) classMap[cls].present++;
    }
    return Object.entries(classMap).map(([cls, data]) => ({
      class: cls,
      studentCount: data.students.size,
      totalRecords: data.total,
      presentRecords: data.present,
      pct: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
    }));
  }, [students, history]);

  // Day-of-week analysis
  const dayStats = useMemo(() => {
    if (!history) return [];
    const map: Record<string, { total: number; present: number }> = {};
    for (const r of history) {
      const day = getDayName(r.date);
      if (!map[day]) map[day] = { total: 0, present: 0 };
      map[day].total++;
      if (r.present) map[day].present++;
    }
    return Object.entries(map)
      .map(([day, data]) => ({
        day,
        pct: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
        total: data.total,
      }))
      .sort((a, b) => a.pct - b.pct);
  }, [history]);

  // AI-generated insights
  const insights = useMemo(() => {
    const tips: string[] = [];
    if (critical.length > 0) {
      tips.push(
        `🚨 ${critical.length} student(s) have attendance below 60% — immediate intervention required.`,
      );
    }
    if (atRisk.length > 0) {
      tips.push(
        `⚠️ ${atRisk.length} student(s) are below the 75% attendance threshold. Send reminders to their guardians.`,
      );
    }
    if (dayStats.length > 0) {
      const lowest = dayStats[0];
      tips.push(
        `📅 ${lowest.day} has the lowest attendance rate (${lowest.pct}%). Consider scheduling important sessions on other days.`,
      );
    }
    const problemClass = classStats.find((c) => c.pct < 70);
    if (problemClass) {
      tips.push(
        `📚 Class ${problemClass.class} has only ${problemClass.pct}% average attendance — review class scheduling or faculty engagement.`,
      );
    }
    const sortedClasses = [...classStats].sort((a, b) => b.pct - a.pct);
    const topClass = sortedClasses[0];
    if (topClass && topClass.pct > 85) {
      tips.push(
        `🌟 Class ${topClass.class} leads with ${topClass.pct}% attendance. Share their success strategies with other classes.`,
      );
    }
    if (tips.length === 0) {
      tips.push(
        "✅ Overall attendance looks healthy! Keep monitoring weekly trends to maintain this performance.",
      );
    }
    return tips;
  }, [atRisk, critical, dayStats, classStats]);

  const isLoading = absenteesLoading || historyLoading || studentsLoading;

  return (
    <div className="space-y-6" data-ocid="ai-insights.page">
      <div>
        <h2 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
          <Brain className="w-6 h-6 text-primary" /> AI Insights
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Smart analysis of attendance patterns and recommendations
        </p>
      </div>

      {/* AI Suggestions */}
      <Card className="shadow-card border-0 overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-primary via-violet-500 to-primary" />
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" /> AI Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {insights.map((tip, i) => (
                <div
                  key={tip}
                  className="p-3 rounded-lg bg-accent/40 border border-border text-sm text-foreground/80"
                  data-ocid={`ai-insights.suggestion.item.${i + 1}`}
                >
                  {tip}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* At-Risk Students */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-destructive" /> At-Risk
            Students
          </CardTitle>
        </CardHeader>
        <CardContent>
          {absenteesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : atRisk.length === 0 ? (
            <div
              className="py-6 text-center text-muted-foreground"
              data-ocid="ai-insights.at-risk.empty_state"
            >
              <p className="text-sm">
                🎉 No students are currently at risk. Great work!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {atRisk.map((s, i) => {
                const student = students?.find(
                  (st) => st.studentId === s.studentId,
                );
                const pct = s.attendancePercentage;
                const isCritical = pct < 60;
                return (
                  <div
                    key={s.studentId}
                    className={`p-4 rounded-lg border ${isCritical ? "bg-destructive/5 border-destructive/20" : "bg-amber-50/50 border-amber-200/50"}`}
                    data-ocid={`ai-insights.at-risk.item.${i + 1}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm">
                          {student?.name ?? s.studentId}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {student?.class} · {Number(s.daysPresent)}/
                          {Number(s.totalDays)} days present
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={isCritical ? "destructive" : "secondary"}
                          className={
                            !isCritical
                              ? "bg-amber-100 text-amber-700 border-amber-200"
                              : ""
                          }
                        >
                          {pct.toFixed(1)}%
                        </Badge>
                        {isCritical && (
                          <p className="text-xs text-destructive mt-1 font-medium">
                            Critical
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isCritical ? "bg-destructive" : "bg-amber-400"}`}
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

      {/* Class-wise Summary */}
      <Card className="shadow-card border-0">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" /> Class-wise Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : classStats.length === 0 ? (
            <p
              className="text-sm text-muted-foreground py-4 text-center"
              data-ocid="ai-insights.class.empty_state"
            >
              No class data available yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {classStats.map((c, i) => (
                <div
                  key={c.class}
                  className="p-4 rounded-lg bg-muted/40 border border-border"
                  data-ocid={`ai-insights.class.item.${i + 1}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-display font-bold text-base">
                      {c.class}
                    </span>
                    <span
                      className={`text-sm font-bold ${
                        c.pct >= 75
                          ? "text-emerald-600"
                          : c.pct >= 60
                            ? "text-amber-500"
                            : "text-red-500"
                      }`}
                    >
                      {c.pct}%
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">
                    {c.studentCount} students
                  </p>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        c.pct >= 75
                          ? "bg-emerald-500"
                          : c.pct >= 60
                            ? "bg-amber-400"
                            : "bg-red-500"
                      }`}
                      style={{ width: `${c.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Day of Week Analysis */}
      {dayStats.length > 0 && (
        <Card className="shadow-card border-0">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-amber-500" /> Attendance by
              Day of Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dayStats.map((d, i) => (
                <div
                  key={d.day}
                  className="flex items-center gap-3"
                  data-ocid={`ai-insights.daystat.item.${i + 1}`}
                >
                  <span className="text-sm w-24 shrink-0 font-medium">
                    {d.day}
                  </span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        d.pct >= 75
                          ? "bg-emerald-500"
                          : d.pct >= 60
                            ? "bg-amber-400"
                            : "bg-red-500"
                      }`}
                      style={{ width: `${d.pct}%` }}
                    />
                  </div>
                  <span
                    className={`text-sm font-bold w-12 text-right ${
                      d.pct >= 75
                        ? "text-emerald-600"
                        : d.pct >= 60
                          ? "text-amber-500"
                          : "text-red-500"
                    }`}
                  >
                    {d.pct}%
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
