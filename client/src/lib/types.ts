import { 
  Company, Agent, Printer, PrintCounter, ActivityLog 
} from "@shared/schema";

export interface DashboardStats {
  totalCompanies: number;
  activeAgents: number;
  totalPrinters: number;
  offlineAlerts: number;
}

export interface AgentWithCompany extends Agent {
  company: Company;
  printerCount: number;
}

export interface PrinterWithDetails extends Printer {
  company: Company;
  agent: Agent;
}

export interface ActivityLogWithDetails extends ActivityLog {
  company?: Company;
  agent?: Agent;
  printer?: Printer;
}

export type AgentStatus = "online" | "offline" | "collecting";
export type PrinterStatus = "online" | "offline" | "error" | "unknown";
export type CompanyStatus = "active" | "inactive";
