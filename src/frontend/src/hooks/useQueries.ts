import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AttendanceRecord, Student, UserProfile } from "../backend";
import { useActor } from "./useActor";

export function useStudents() {
  const { actor, isFetching } = useActor();
  return useQuery<Student[]>({
    queryKey: ["students"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllStudents();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAttendanceByDate(date: string) {
  const { actor, isFetching } = useActor();
  return useQuery<AttendanceRecord[]>({
    queryKey: ["attendance", date],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAttendanceByDate(date);
    },
    enabled: !!actor && !isFetching && !!date,
  });
}

export function useAttendanceStats(date: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["attendanceStats", date],
    queryFn: async () => {
      if (!actor)
        return { presentCount: 0n, totalRecords: 0n, absentCount: 0n };
      return actor.getAttendanceStats(date);
    },
    enabled: !!actor && !isFetching && !!date,
  });
}

export function useTopAbsentees() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["topAbsentees"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTopAbsentees();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAttendanceHistory(
  startDate: string | null,
  endDate: string | null,
) {
  const { actor, isFetching } = useActor();
  return useQuery<AttendanceRecord[]>({
    queryKey: ["attendanceHistory", startDate, endDate],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAttendanceHistory(startDate, endDate);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUserProfile() {
  const { actor, isFetching } = useActor();
  return useQuery<UserProfile | null>({
    queryKey: ["userProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddStudent() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (student: Student) => {
      if (!actor) throw new Error("Not connected");
      return actor.addStudent(student);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });
}

export function useUpdateStudent() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (student: Student) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateStudent(student);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });
}

export function useDeleteStudent() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteStudent(studentId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });
}

export function useMarkAttendance() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (record: AttendanceRecord) => {
      if (!actor) throw new Error("Not connected");
      return actor.markAttendance(record);
    },
    onSuccess: (_data, record) => {
      qc.invalidateQueries({ queryKey: ["attendance", record.date] });
      qc.invalidateQueries({ queryKey: ["attendanceStats"] });
      qc.invalidateQueries({ queryKey: ["attendanceHistory"] });
      qc.invalidateQueries({ queryKey: ["topAbsentees"] });
    },
  });
}

export function useSaveProfile() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (profile: UserProfile) => {
      if (!actor) throw new Error("Not connected");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["userProfile"] }),
  });
}
