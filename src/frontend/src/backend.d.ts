import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface UserProfile {
    name: string;
    role: string;
}
export interface StudentAttendanceStats {
    studentId: string;
    totalDays: bigint;
    daysAbsent: bigint;
    daysPresent: bigint;
    attendancePercentage: number;
}
export type DateString = string;
export interface AttendanceRecord {
    studentId: StudentId;
    present: boolean;
    date: DateString;
    time: string;
}
export type StudentId = string;
export interface AttendanceStats {
    presentCount: bigint;
    totalRecords: bigint;
    absentCount: bigint;
}
export interface Student {
    studentId: StudentId;
    class: string;
    name: string;
    section: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addStudent(student: Student): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    deleteStudent(studentId: StudentId): Promise<void>;
    getAllStudents(): Promise<Array<Student>>;
    getAttendanceByDate(date: DateString): Promise<Array<AttendanceRecord>>;
    getAttendanceByStudent(studentId: StudentId): Promise<Array<AttendanceRecord>>;
    getAttendanceHistory(startDate: DateString | null, endDate: DateString | null): Promise<Array<AttendanceRecord>>;
    getAttendanceRecord(studentId: StudentId, date: DateString): Promise<AttendanceRecord | null>;
    getAttendanceStats(date: DateString): Promise<AttendanceStats>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getStudent(studentId: StudentId): Promise<Student>;
    getStudentAttendanceStats(studentId: StudentId): Promise<StudentAttendanceStats>;
    getTopAbsentees(): Promise<Array<StudentAttendanceStats>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    markAttendance(record: AttendanceRecord): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateStudent(student: Student): Promise<void>;
}
