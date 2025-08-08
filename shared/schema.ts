import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Companies (Multi-tenant)
export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  status: text("status").notNull().default("active"), // active, inactive
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Agents
export const agents = pgTable("agents", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: uuid("company_id").references(() => companies.id).notNull(),
  name: text("name").notNull(),
  ipAddress: text("ip_address").notNull(),
  status: text("status").notNull().default("offline"), // online, offline, collecting
  version: text("version").notNull(),
  lastSeen: timestamp("last_seen"),
  connectionMode: text("connection_mode").notNull().default("direct"), // direct, proxy, polling
  proxyConfig: jsonb("proxy_config"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Printers
export const printers = pgTable("printers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: uuid("company_id").references(() => companies.id).notNull(),
  agentId: uuid("agent_id").references(() => agents.id).notNull(),
  name: text("name").notNull(),
  model: text("model"),
  ipAddress: text("ip_address"),
  connectionType: text("connection_type").notNull(), // network, usb
  status: text("status").notNull().default("unknown"), // online, offline, error, unknown
  location: text("location"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Print counters
export const printCounters = pgTable("print_counters", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  printerId: uuid("printer_id").references(() => printers.id).notNull(),
  totalPages: integer("total_pages").notNull().default(0),
  colorPages: integer("color_pages").notNull().default(0),
  blackPages: integer("black_pages").notNull().default(0),
  tonerLevel: integer("toner_level"), // percentage
  collectedAt: timestamp("collected_at").defaultNow().notNull(),
});

// Activity logs
export const activityLogs = pgTable("activity_logs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: uuid("company_id").references(() => companies.id),
  agentId: uuid("agent_id").references(() => agents.id),
  printerId: uuid("printer_id").references(() => printers.id),
  type: text("type").notNull(), // agent_connect, agent_disconnect, printer_discovered, printer_offline, etc.
  message: text("message").notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Users table for authentication
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("admin"), // admin, user
  companyId: uuid("company_id").references(() => companies.id), // null for super admin
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const companiesRelations = relations(companies, ({ many }) => ({
  agents: many(agents),
  printers: many(printers),
  activityLogs: many(activityLogs),
  users: many(users),
}));

export const agentsRelations = relations(agents, ({ one, many }) => ({
  company: one(companies, {
    fields: [agents.companyId],
    references: [companies.id],
  }),
  printers: many(printers),
  activityLogs: many(activityLogs),
}));

export const printersRelations = relations(printers, ({ one, many }) => ({
  company: one(companies, {
    fields: [printers.companyId],
    references: [companies.id],
  }),
  agent: one(agents, {
    fields: [printers.agentId],
    references: [agents.id],
  }),
  counters: many(printCounters),
  activityLogs: many(activityLogs),
}));

export const printCountersRelations = relations(printCounters, ({ one }) => ({
  printer: one(printers, {
    fields: [printCounters.printerId],
    references: [printers.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  company: one(companies, {
    fields: [activityLogs.companyId],
    references: [companies.id],
  }),
  agent: one(agents, {
    fields: [activityLogs.agentId],
    references: [agents.id],
  }),
  printer: one(printers, {
    fields: [activityLogs.printerId],
    references: [printers.id],
  }),
}));

export const usersRelations = relations(users, ({ one }) => ({
  company: one(companies, {
    fields: [users.companyId],
    references: [companies.id],
  }),
}));

// Insert schemas
export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAgentSchema = createInsertSchema(agents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPrinterSchema = createInsertSchema(printers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPrintCounterSchema = createInsertSchema(printCounters).omit({
  id: true,
  collectedAt: true,
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  createdAt: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

// Types
export type Company = typeof companies.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;

export type Agent = typeof agents.$inferSelect;
export type InsertAgent = z.infer<typeof insertAgentSchema>;

export type Printer = typeof printers.$inferSelect;
export type InsertPrinter = z.infer<typeof insertPrinterSchema>;

export type PrintCounter = typeof printCounters.$inferSelect;
export type InsertPrintCounter = z.infer<typeof insertPrintCounterSchema>;

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
