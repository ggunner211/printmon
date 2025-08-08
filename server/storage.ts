import { 
  companies, agents, printers, printCounters, activityLogs, users,
  type Company, type InsertCompany,
  type Agent, type InsertAgent,
  type Printer, type InsertPrinter,
  type PrintCounter, type InsertPrintCounter,
  type ActivityLog, type InsertActivityLog,
  type User, type InsertUser
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, count, isNull } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Companies
  getAllCompanies(): Promise<Company[]>;
  getCompany(id: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, company: Partial<InsertCompany>): Promise<Company>;
  deleteCompany(id: string): Promise<void>;

  // Agents
  getAllAgents(): Promise<(Agent & { company: Company; printerCount: number })[]>;
  getAgentsByCompany(companyId: string): Promise<Agent[]>;
  getAgent(id: string): Promise<Agent | undefined>;
  createAgent(agent: InsertAgent): Promise<Agent>;
  updateAgent(id: string, agent: Partial<InsertAgent>): Promise<Agent>;
  deleteAgent(id: string): Promise<void>;

  // Printers
  getAllPrinters(): Promise<(Printer & { company: Company; agent: Agent })[]>;
  getPrintersByCompany(companyId: string): Promise<Printer[]>;
  getPrintersByAgent(agentId: string): Promise<Printer[]>;
  getPrinter(id: string): Promise<Printer | undefined>;
  createPrinter(printer: InsertPrinter): Promise<Printer>;
  updatePrinter(id: string, printer: Partial<InsertPrinter>): Promise<Printer>;
  deletePrinter(id: string): Promise<void>;

  // Print Counters
  getLatestCounters(printerId: string): Promise<PrintCounter | undefined>;
  createPrintCounter(counter: InsertPrintCounter): Promise<PrintCounter>;
  getPrintCountersHistory(printerId: string, limit?: number): Promise<PrintCounter[]>;

  // Activity Logs
  getRecentActivity(limit?: number): Promise<(ActivityLog & { company?: Company; agent?: Agent; printer?: Printer })[]>;
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;

  // Stats
  getStats(): Promise<{
    totalCompanies: number;
    activeAgents: number;
    totalPrinters: number;
    offlineAlerts: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Companies
  async getAllCompanies(): Promise<Company[]> {
    return await db.select().from(companies).orderBy(desc(companies.createdAt));
  }

  async getCompany(id: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company || undefined;
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const [company] = await db.insert(companies).values({
      ...insertCompany,
      updatedAt: new Date(),
    }).returning();
    return company;
  }

  async updateCompany(id: string, insertCompany: Partial<InsertCompany>): Promise<Company> {
    const [company] = await db.update(companies)
      .set({ ...insertCompany, updatedAt: new Date() })
      .where(eq(companies.id, id))
      .returning();
    return company;
  }

  async deleteCompany(id: string): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  // Agents
  async getAllAgents(): Promise<(Agent & { company: Company; printerCount: number })[]> {
    const result = await db
      .select({
        agent: agents,
        company: companies,
        printerCount: count(printers.id),
      })
      .from(agents)
      .leftJoin(companies, eq(agents.companyId, companies.id))
      .leftJoin(printers, eq(agents.id, printers.agentId))
      .groupBy(agents.id, companies.id)
      .orderBy(desc(agents.lastSeen));

    return result.map(row => ({
      ...row.agent,
      company: row.company!,
      printerCount: row.printerCount,
    }));
  }

  async getAgentsByCompany(companyId: string): Promise<Agent[]> {
    return await db.select().from(agents).where(eq(agents.companyId, companyId));
  }

  async getAgent(id: string): Promise<Agent | undefined> {
    const [agent] = await db.select().from(agents).where(eq(agents.id, id));
    return agent || undefined;
  }

  async createAgent(insertAgent: InsertAgent): Promise<Agent> {
    const [agent] = await db.insert(agents).values({
      ...insertAgent,
      updatedAt: new Date(),
    }).returning();
    return agent;
  }

  async updateAgent(id: string, insertAgent: Partial<InsertAgent>): Promise<Agent> {
    const [agent] = await db.update(agents)
      .set({ ...insertAgent, updatedAt: new Date() })
      .where(eq(agents.id, id))
      .returning();
    return agent;
  }

  async deleteAgent(id: string): Promise<void> {
    await db.delete(agents).where(eq(agents.id, id));
  }

  // Printers
  async getAllPrinters(): Promise<(Printer & { company: Company; agent: Agent })[]> {
    const result = await db
      .select({
        printer: printers,
        company: companies,
        agent: agents,
      })
      .from(printers)
      .leftJoin(companies, eq(printers.companyId, companies.id))
      .leftJoin(agents, eq(printers.agentId, agents.id))
      .orderBy(desc(printers.updatedAt));

    return result.map(row => ({
      ...row.printer,
      company: row.company!,
      agent: row.agent!,
    }));
  }

  async getPrintersByCompany(companyId: string): Promise<Printer[]> {
    return await db.select().from(printers).where(eq(printers.companyId, companyId));
  }

  async getPrintersByAgent(agentId: string): Promise<Printer[]> {
    return await db.select().from(printers).where(eq(printers.agentId, agentId));
  }

  async getPrinter(id: string): Promise<Printer | undefined> {
    const [printer] = await db.select().from(printers).where(eq(printers.id, id));
    return printer || undefined;
  }

  async createPrinter(insertPrinter: InsertPrinter): Promise<Printer> {
    const [printer] = await db.insert(printers).values({
      ...insertPrinter,
      updatedAt: new Date(),
    }).returning();
    return printer;
  }

  async updatePrinter(id: string, insertPrinter: Partial<InsertPrinter>): Promise<Printer> {
    const [printer] = await db.update(printers)
      .set({ ...insertPrinter, updatedAt: new Date() })
      .where(eq(printers.id, id))
      .returning();
    return printer;
  }

  async deletePrinter(id: string): Promise<void> {
    await db.delete(printers).where(eq(printers.id, id));
  }

  // Print Counters
  async getLatestCounters(printerId: string): Promise<PrintCounter | undefined> {
    const [counter] = await db
      .select()
      .from(printCounters)
      .where(eq(printCounters.printerId, printerId))
      .orderBy(desc(printCounters.collectedAt))
      .limit(1);
    return counter || undefined;
  }

  async createPrintCounter(insertCounter: InsertPrintCounter): Promise<PrintCounter> {
    const [counter] = await db.insert(printCounters).values(insertCounter).returning();
    return counter;
  }

  async getPrintCountersHistory(printerId: string, limit = 50): Promise<PrintCounter[]> {
    return await db
      .select()
      .from(printCounters)
      .where(eq(printCounters.printerId, printerId))
      .orderBy(desc(printCounters.collectedAt))
      .limit(limit);
  }

  // Activity Logs
  async getRecentActivity(limit = 20): Promise<(ActivityLog & { company?: Company; agent?: Agent; printer?: Printer })[]> {
    const result = await db
      .select({
        log: activityLogs,
        company: companies,
        agent: agents,
        printer: printers,
      })
      .from(activityLogs)
      .leftJoin(companies, eq(activityLogs.companyId, companies.id))
      .leftJoin(agents, eq(activityLogs.agentId, agents.id))
      .leftJoin(printers, eq(activityLogs.printerId, printers.id))
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit);

    return result.map(row => ({
      ...row.log,
      company: row.company || undefined,
      agent: row.agent || undefined,
      printer: row.printer || undefined,
    }));
  }

  async createActivityLog(insertLog: InsertActivityLog): Promise<ActivityLog> {
    const [log] = await db.insert(activityLogs).values(insertLog).returning();
    return log;
  }

  // Stats
  async getStats(): Promise<{
    totalCompanies: number;
    activeAgents: number;
    totalPrinters: number;
    offlineAlerts: number;
  }> {
    const [companiesCount] = await db.select({ count: count() }).from(companies);
    const [activeAgentsCount] = await db.select({ count: count() }).from(agents).where(eq(agents.status, 'online'));
    const [printersCount] = await db.select({ count: count() }).from(printers);
    const [offlineAlertsCount] = await db.select({ count: count() }).from(agents).where(eq(agents.status, 'offline'));

    return {
      totalCompanies: companiesCount.count,
      activeAgents: activeAgentsCount.count,
      totalPrinters: printersCount.count,
      offlineAlerts: offlineAlertsCount.count,
    };
  }
}

export const storage = new DatabaseStorage();
