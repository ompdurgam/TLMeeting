export type Role = "chair" | "section" | "dept" | "admin";

export type ActionStatus =
  | "Not Started"
  | "In Progress"
  | "Completed"
  | "Overdue"
  | "Escalated"
  | "No Further Action Required"
  | "Extension Requested"
  | "Extension Approved";

export type MeetingStatus =
  | "Scheduled"
  | "Agenda Published"
  | "Live"
  | "Processing"
  | "Ready for Review"
  | "Awaiting Chair Approval"
  | "Proceedings Issued"
  | "Cancelled";

/** Where an action point is in its life, separate from its status (Completed is not Closed). */
export type Stage = "Draft" | "Verified" | "Assigned" | "In Progress" | "Completed Pending Verification" | "Closed" | "Reopened";

export type Priority = "Normal" | "High" | "Urgent";
export type Confidence = "High" | "Medium" | "Low";
export type SourceType = "TL meeting" | "Govt letter" | "Petition" | "Court case" | "VIP reference";

export type Department = {
  id: string;
  name: string;
  short: string;
  color: string;
  hod: string;
  nodal: string;
  email?: string;
  mobile?: string;
  index: number; // performance index 0–100
  rank: number;
  trend: number; // rank change vs last meeting (+ is better)
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  avgDays: number;
  ageing: [number, number, number, number]; // 0–15, 16–30, 31–60, 60+
};

export type Officer = { name: string; designation: string; dept: string };

export type ActionPoint = {
  id: string;
  title: string;
  dept: string; // department id
  officer: Officer;
  deadline: string; // DD-MM-YYYY
  daysLeft: number; // negative = overdue
  status: ActionStatus;
  priority: Priority;
  escalation: 0 | 1 | 2 | 3 | 4; // 0 none, 1 Officer … 4 Chair
  meeting: string;
  fileNo: string;
  source: SourceType;
  updated: string;
  lastInstruction: string;
};

export type Meeting = {
  id: string;
  no: number;
  title: string;
  date: string;
  time: string;
  chair: string;
  venue: string;
  vc?: string;
  departments: number;
  status: MeetingStatus;
  actionPoints: number;
};
