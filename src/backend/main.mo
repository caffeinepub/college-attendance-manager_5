import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public type UserProfile = {
    name : Text;
    role : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  func ensureRegistered(caller : Principal) {
    if (caller.isAnonymous()) { Runtime.trap("Anonymous callers not allowed") };
    switch (accessControlState.userRoles.get(caller)) {
      case (?_) {};
      case (null) {
        if (not accessControlState.adminAssigned) {
          accessControlState.userRoles.add(caller, #admin);
          accessControlState.adminAssigned := true;
        } else {
          accessControlState.userRoles.add(caller, #user);
        };
      };
    };
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (caller.isAnonymous()) { return null };
    userProfiles.get(caller);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (caller.isAnonymous()) { Runtime.trap("Anonymous callers not allowed") };
    ensureRegistered(caller);
    userProfiles.add(caller, profile);
  };

  type StudentId = Text;
  type DateString = Text;

  public type Student = {
    studentId : StudentId;
    name : Text;
    class_ : Text;
    section : Text;
  };

  public type AttendanceRecord = {
    studentId : StudentId;
    date : DateString;
    time : Text;
    present : Bool;
  };

  type StudentAttendanceStats = {
    studentId : Text;
    totalDays : Nat;
    daysPresent : Nat;
    daysAbsent : Nat;
    attendancePercentage : Float;
  };

  // Implicit compare for (Text, Text) tuple keys used by attendanceRecords Map
  func compare(a : (Text, Text), b : (Text, Text)) : Order.Order {
    switch (Text.compare(a.0, b.0)) {
      case (#equal) { Text.compare(a.1, b.1) };
      case (order) { order };
    };
  };

  module StudentStats {
    public func compareByAttendance(a : StudentAttendanceStats, b : StudentAttendanceStats) : Order.Order {
      if (a.attendancePercentage < b.attendancePercentage) #less
      else if (a.attendancePercentage > b.attendancePercentage) #greater
      else Text.compare(a.studentId, b.studentId);
    };
  };

  let students = Map.empty<StudentId, Student>();
  let attendanceRecords = Map.empty<(StudentId, DateString), AttendanceRecord>();

  func requireAuth(caller : Principal) {
    if (caller.isAnonymous()) { Runtime.trap("Authentication required") };
    ensureRegistered(caller);
  };

  public shared ({ caller }) func addStudent(student : Student) : async () {
    requireAuth(caller);
    students.add(student.studentId, student);
  };

  public shared ({ caller }) func updateStudent(student : Student) : async () {
    requireAuth(caller);
    students.add(student.studentId, student);
  };

  public shared ({ caller }) func deleteStudent(studentId : StudentId) : async () {
    requireAuth(caller);
    students.remove(studentId);
  };

  public query ({ caller }) func getStudent(studentId : StudentId) : async Student {
    if (caller.isAnonymous()) { Runtime.trap("Authentication required") };
    switch (students.get(studentId)) {
      case (null) { Runtime.trap("Student not found") };
      case (?student) { student };
    };
  };

  public query ({ caller }) func getAllStudents() : async [Student] {
    if (caller.isAnonymous()) { return [] };
    students.values().toArray();
  };

  public shared ({ caller }) func markAttendance(record : AttendanceRecord) : async () {
    requireAuth(caller);
    if (not students.containsKey(record.studentId)) {
      Runtime.trap("Student not found");
    };
    attendanceRecords.add((record.studentId, record.date), record);
  };

  func sortRecords(records : [AttendanceRecord]) : [AttendanceRecord] {
    records.sort(func(a, b) {
      switch (Text.compare(a.date, b.date)) {
        case (#equal) { Text.compare(a.studentId, b.studentId) };
        case (order) { order };
      };
    });
  };

  public query ({ caller }) func getAttendanceByStudent(studentId : StudentId) : async [AttendanceRecord] {
    if (caller.isAnonymous()) { return [] };
    let records = List.empty<AttendanceRecord>();
    for (record in attendanceRecords.values()) {
      if (record.studentId == studentId) { records.add(record) };
    };
    sortRecords(records.toArray());
  };

  public query ({ caller }) func getAttendanceByDate(date : DateString) : async [AttendanceRecord] {
    if (caller.isAnonymous()) { return [] };
    let records = List.empty<AttendanceRecord>();
    for (record in attendanceRecords.values()) {
      if (record.date == date) { records.add(record) };
    };
    sortRecords(records.toArray());
  };

  public query ({ caller }) func getAttendanceRecord(studentId : StudentId, date : DateString) : async ?AttendanceRecord {
    if (caller.isAnonymous()) { return null };
    attendanceRecords.get((studentId, date));
  };

  func getStudentRecords(studentId : StudentId) : List.List<AttendanceRecord> {
    let records = List.empty<AttendanceRecord>();
    for (record in attendanceRecords.values()) {
      if (record.studentId == studentId) { records.add(record) };
    };
    records;
  };

  func calcStats(studentId : StudentId, records : List.List<AttendanceRecord>) : StudentAttendanceStats {
    let totalDays = records.size();
    let daysPresent = records.filter(func(r) { r.present }).size();
    let daysAbsent = records.filter(func(r) { not r.present }).size();
    let attendancePercentage = if (totalDays == 0) 0.0
      else daysPresent.toFloat() / totalDays.toFloat() * 100.0;
    { studentId; totalDays; daysPresent; daysAbsent; attendancePercentage };
  };

  public query ({ caller }) func getStudentAttendanceStats(studentId : StudentId) : async StudentAttendanceStats {
    if (caller.isAnonymous()) { Runtime.trap("Authentication required") };
    calcStats(studentId, getStudentRecords(studentId));
  };

  public query ({ caller }) func getTopAbsentees() : async [StudentAttendanceStats] {
    if (caller.isAnonymous()) { return [] };
    let stats = List.empty<StudentAttendanceStats>();
    for (studentId in students.keys()) {
      stats.add(calcStats(studentId, getStudentRecords(studentId)));
    };
    stats.toArray().sort(StudentStats.compareByAttendance);
  };

  public type AttendanceStats = {
    totalRecords : Nat;
    presentCount : Nat;
    absentCount : Nat;
  };

  public query ({ caller }) func getAttendanceStats(date : DateString) : async AttendanceStats {
    if (caller.isAnonymous()) { return { totalRecords = 0; presentCount = 0; absentCount = 0 } };
    var present = 0;
    var absent = 0;
    var total = 0;
    for (record in attendanceRecords.values()) {
      if (record.date == date) {
        total += 1;
        if (record.present) { present += 1 } else { absent += 1 };
      };
    };
    { totalRecords = total; presentCount = present; absentCount = absent };
  };

  public query ({ caller }) func getAttendanceHistory(startDate : ?DateString, endDate : ?DateString) : async [AttendanceRecord] {
    if (caller.isAnonymous()) { return [] };
    let records = List.empty<AttendanceRecord>();
    for (record in attendanceRecords.values()) {
      let inRange = switch (startDate, endDate) {
        case (null, null) { true };
        case (?start, null) { record.date >= start };
        case (null, ?end) { record.date <= end };
        case (?start, ?end) { record.date >= start and record.date <= end };
      };
      if (inRange) { records.add(record) };
    };
    sortRecords(records.toArray());
  };
};
