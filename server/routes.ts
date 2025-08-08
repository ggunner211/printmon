import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCompanySchema, insertAgentSchema, insertPrinterSchema, insertPrintCounterSchema, insertActivityLogSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Stats endpoint
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Companies endpoints
  app.get("/api/companies", async (req, res) => {
    try {
      const companies = await storage.getAllCompanies();
      res.json(companies);
    } catch (error) {
      console.error("Error fetching companies:", error);
      res.status(500).json({ error: "Failed to fetch companies" });
    }
  });

  app.post("/api/companies", async (req, res) => {
    try {
      const validatedData = insertCompanySchema.parse(req.body);
      const company = await storage.createCompany(validatedData);
      
      // Log the activity
      await storage.createActivityLog({
        companyId: company.id,
        type: "company_created",
        message: `Nova empresa criada: ${company.name}`,
      });
      
      res.status(201).json(company);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid data", details: error.errors });
      } else {
        console.error("Error creating company:", error);
        res.status(500).json({ error: "Failed to create company" });
      }
    }
  });

  app.put("/api/companies/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertCompanySchema.partial().parse(req.body);
      const company = await storage.updateCompany(id, validatedData);
      res.json(company);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid data", details: error.errors });
      } else {
        console.error("Error updating company:", error);
        res.status(500).json({ error: "Failed to update company" });
      }
    }
  });

  app.delete("/api/companies/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCompany(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting company:", error);
      res.status(500).json({ error: "Failed to delete company" });
    }
  });

  // Agents endpoints
  app.get("/api/agents", async (req, res) => {
    try {
      const agents = await storage.getAllAgents();
      res.json(agents);
    } catch (error) {
      console.error("Error fetching agents:", error);
      res.status(500).json({ error: "Failed to fetch agents" });
    }
  });

  app.post("/api/agents", async (req, res) => {
    try {
      const validatedData = insertAgentSchema.parse(req.body);
      const agent = await storage.createAgent(validatedData);
      
      // Log the activity
      await storage.createActivityLog({
        companyId: agent.companyId,
        agentId: agent.id,
        type: "agent_created",
        message: `Novo agente registrado: ${agent.name}`,
      });
      
      res.status(201).json(agent);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid data", details: error.errors });
      } else {
        console.error("Error creating agent:", error);
        res.status(500).json({ error: "Failed to create agent" });
      }
    }
  });

  app.put("/api/agents/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertAgentSchema.partial().parse(req.body);
      const agent = await storage.updateAgent(id, validatedData);
      
      // Log status changes
      if (validatedData.status) {
        await storage.createActivityLog({
          companyId: agent.companyId,
          agentId: agent.id,
          type: validatedData.status === 'online' ? 'agent_online' : 'agent_offline',
          message: `Agente ${agent.name} está ${validatedData.status}`,
        });
      }
      
      res.json(agent);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid data", details: error.errors });
      } else {
        console.error("Error updating agent:", error);
        res.status(500).json({ error: "Failed to update agent" });
      }
    }
  });

  // Agent heartbeat endpoint
  app.post("/api/agents/:id/heartbeat", async (req, res) => {
    try {
      const { id } = req.params;
      const agent = await storage.updateAgent(id, {
        status: "online",
        lastSeen: new Date(),
      });
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating agent heartbeat:", error);
      res.status(500).json({ error: "Failed to update heartbeat" });
    }
  });

  // Printers endpoints
  app.get("/api/printers", async (req, res) => {
    try {
      const printers = await storage.getAllPrinters();
      res.json(printers);
    } catch (error) {
      console.error("Error fetching printers:", error);
      res.status(500).json({ error: "Failed to fetch printers" });
    }
  });

  app.post("/api/printers", async (req, res) => {
    try {
      const validatedData = insertPrinterSchema.parse(req.body);
      const printer = await storage.createPrinter(validatedData);
      
      // Log the activity
      await storage.createActivityLog({
        companyId: printer.companyId,
        agentId: printer.agentId,
        printerId: printer.id,
        type: "printer_discovered",
        message: `Nova impressora detectada: ${printer.name}`,
      });
      
      res.status(201).json(printer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid data", details: error.errors });
      } else {
        console.error("Error creating printer:", error);
        res.status(500).json({ error: "Failed to create printer" });
      }
    }
  });

  app.put("/api/printers/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertPrinterSchema.partial().parse(req.body);
      const printer = await storage.updatePrinter(id, validatedData);
      res.json(printer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid data", details: error.errors });
      } else {
        console.error("Error updating printer:", error);
        res.status(500).json({ error: "Failed to update printer" });
      }
    }
  });

  // Print counters endpoints
  app.post("/api/print-counters", async (req, res) => {
    try {
      const validatedData = insertPrintCounterSchema.parse(req.body);
      const counter = await storage.createPrintCounter(validatedData);
      res.status(201).json(counter);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid data", details: error.errors });
      } else {
        console.error("Error creating print counter:", error);
        res.status(500).json({ error: "Failed to create print counter" });
      }
    }
  });

  app.get("/api/printers/:id/counters", async (req, res) => {
    try {
      const { id } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const counters = await storage.getPrintCountersHistory(id, limit);
      res.json(counters);
    } catch (error) {
      console.error("Error fetching print counters:", error);
      res.status(500).json({ error: "Failed to fetch print counters" });
    }
  });

  // Activity logs endpoint
  app.get("/api/activity", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const activities = await storage.getRecentActivity(limit);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activity logs:", error);
      res.status(500).json({ error: "Failed to fetch activity logs" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
