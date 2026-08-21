export const ISSUE_CATEGORIES = [
  "pothole",
  "garbage",
  "streetlight",
  "drainage",
  "water",
  "government_service",
  "other",
] as const;

export type IssueCategory = (typeof ISSUE_CATEGORIES)[number];

export const ISSUE_STATUSES = [
  "reported",
  "filed",
  "in_progress",
  "escalated",
  "resolved",
] as const;

export type IssueStatus = (typeof ISSUE_STATUSES)[number];

export const CATEGORY_LABELS: Record<IssueCategory, string> = {
  pothole: "Pothole",
  garbage: "Garbage",
  streetlight: "Streetlight",
  drainage: "Drainage",
  water: "Water supply",
  government_service: "Government service",
  other: "Other",
};

export const CATEGORY_COLORS: Record<IssueCategory, string> = {
  pothole: "#ef4444",
  garbage: "#eab308",
  streetlight: "#3b82f6",
  drainage: "#f97316",
  water: "#06b6d4",
  government_service: "#8b5cf6",
  other: "#64748b",
};

export const STATUS_LABELS: Record<IssueStatus, string> = {
  reported: "Pending",
  filed: "Filed",
  in_progress: "In Progress",
  escalated: "Escalated",
  resolved: "Resolved",
};

export const DEFAULT_WAIT_DAYS = 7;

export const DEFAULT_MAP_CENTER = { lat: 28.6139, lng: 77.209 };

export type ChannelGuide = {
  department: string;
  authority: string;
  officialPortal: string;
  officialPortalUrl: string;
  filingInstructions: string;
  requiredInformation: string;
  expectedProcess: string;
  waitDays: number;
};

export const CATEGORY_CHANNELS: Record<IssueCategory, ChannelGuide> = {
  pothole: {
    department: "Roads / Public Works",
    authority: "Municipal Corporation / Public Works Department",
    officialPortal: "CPGRAMS / municipal roads portal",
    officialPortalUrl: "https://pgportal.gov.in",
    filingInstructions:
      "File with the municipal roads or PWD desk for the ward. Attach a photo, pin the exact stretch, and note how long the defect has been there.",
    requiredInformation:
      "Exact location, landmark, photo, approximate size/depth, traffic or safety risk, and how long it has been present.",
    expectedProcess:
      "Acknowledgement, site inspection, and repair scheduling. Follow up if there is no inspection within the waiting period.",
    waitDays: 7,
  },
  garbage: {
    department: "Sanitation",
    authority: "Municipal sanitation / solid waste cell",
    officialPortal: "Municipal sanitation desk / CPGRAMS",
    officialPortalUrl: "https://pgportal.gov.in",
    filingInstructions:
      "Report uncollected waste to the ward sanitation inspector. Include collection-point details and days missed.",
    requiredInformation:
      "Address, collection point or dump location, photo, number of days missed, and whether it is overflowing onto the road.",
    expectedProcess:
      "Route inspection and collection. Escalate to the health inspector if service does not resume.",
    waitDays: 5,
  },
  streetlight: {
    department: "Electrical / Street lighting",
    authority: "Municipal electrical division",
    officialPortal: "Municipal lighting complaint desk / CPGRAMS",
    officialPortalUrl: "https://pgportal.gov.in",
    filingInstructions:
      "Report the pole number if visible, the road name, and whether the outage is one pole or a stretch.",
    requiredInformation:
      "Pole number or nearest landmark, photo of the dark stretch, and how long it has been out.",
    expectedProcess:
      "Electrical crew inspection and bulb/cable repair. Cluster outages may need a feeder check.",
    waitDays: 7,
  },
  drainage: {
    department: "Drainage / Storm water",
    authority: "Municipal drainage division",
    officialPortal: "Municipal drainage desk / CPGRAMS",
    officialPortalUrl: "https://pgportal.gov.in",
    filingInstructions:
      "Describe overflow, blockage, or sewage mixing. Photos of standing water help the inspection team.",
    requiredInformation:
      "Location, photo, whether sewage is mixing, and whether homes or the carriageway are affected.",
    expectedProcess:
      "Desilting or repair after inspection. Recurring flooding should be escalated to the executive engineer.",
    waitDays: 7,
  },
  water: {
    department: "Water supply",
    authority: "Jal Board / municipal water works",
    officialPortal: "Water board grievance desk / CPGRAMS",
    officialPortalUrl: "https://pgportal.gov.in",
    filingInstructions:
      "State whether the issue is no supply, low pressure, contamination, or leakage, and the days affected.",
    requiredInformation:
      "Connection or consumer number if known, address, photo, and duration of disruption.",
    expectedProcess:
      "Line inspection and restoration. Contamination reports should be treated as urgent.",
    waitDays: 5,
  },
  government_service: {
    department: "Concerned service department",
    authority: "Department head / district grievance officer",
    officialPortal: "CPGRAMS",
    officialPortalUrl: "https://pgportal.gov.in",
    filingInstructions:
      "Name the office, the service delayed, and any application or acknowledgement number already issued.",
    requiredInformation:
      "Office name, service requested, dates, prior reference numbers, and copies of receipts or applications.",
    expectedProcess:
      "The public grievance officer forwards the case to the department. Use the prescribed appeal if there is no reply.",
    waitDays: 15,
  },
  other: {
    department: "Municipal administration",
    authority: "Ward office / municipal commissioner",
    officialPortal: "CPGRAMS / ward office",
    officialPortalUrl: "https://pgportal.gov.in",
    filingInstructions:
      "Describe the issue clearly, name the locality, and attach evidence. The AI classification can be corrected before filing.",
    requiredInformation:
      "Location, description, photo or document, and the outcome you are requesting.",
    expectedProcess:
      "The ward office routes the complaint to the responsible cell. Escalate if it stays unassigned.",
    waitDays: 7,
  },
};

export function isIssueCategory(value: string): value is IssueCategory {
  return ISSUE_CATEGORIES.includes(value as IssueCategory);
}

export function isIssueStatus(value: string): value is IssueStatus {
  return ISSUE_STATUSES.includes(value as IssueStatus);
}
