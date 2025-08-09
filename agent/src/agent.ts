import * as schedule from 'node-schedule';
import * as os from 'os';
import { ConfigManager } from './config';
import { Logger } from './logger';
import { NetworkDiscovery } from './discovery/network-discovery';
import { USBDiscovery } from './discovery/usb-discovery';
import { PrintCollector } from './collector/print-collector';
import { APIClient } from './api/client';
import { 
  PrinterInfo, 
  CollectionResult, 
  HeartbeatData, 
  AgentStatus,
  AgentRegistrationData 
} from './types';

export class SCIAgent {
  private configManager: ConfigManager;
  private logger: Logger;
  private networkDiscovery: NetworkDiscovery;
  private usbDiscovery: USBDiscovery;
  private printCollector: PrintCollector;
  private apiClient: APIClient;
  
  private agentId?: string;
  private discoveredPrinters: PrinterInfo[] = [];
  private lastCollectionResults: CollectionResult[] = [];
  private isRunning: boolean = false;
  private discoveryJob?: schedule.Job;
  private collectionJob?: schedule.Job;
  private heartbeatJob?: schedule.Job;

  constructor(configDir?: string) {
    this.configManager = new ConfigManager(configDir);
    const config = this.configManager.getConfig();
    
    this.logger = new Logger(config.logLevel);
    this.networkDiscovery = new NetworkDiscovery(this.logger);
    this.usbDiscovery = new USBDiscovery(this.logger);
    this.printCollector = new PrintCollector(this.logger);
    this.apiClient = new APIClient(config, this.logger);
  }

  async start(): Promise<void> {
    this.logger.info('Starting SCI Agent', { version: '2.1.0' });

    try {
      // Validate configuration
      const validation = this.configManager.validateConfig();
      if (!validation.valid) {
        throw new Error(`Configuration invalid: ${validation.errors.join(', ')}`);
      }

      // Test connectivity
      await this.testConnectivity();

      // Register agent if not already registered
      await this.ensureRegistration();

      // Start discovery and collection cycles
      await this.startScheduledTasks();

      this.isRunning = true;
      this.logger.info('SCI Agent started successfully', { agentId: this.agentId });

    } catch (error) {
      this.logger.error('Failed to start SCI Agent', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    this.logger.info('Stopping SCI Agent');

    this.isRunning = false;

    // Cancel scheduled jobs
    if (this.discoveryJob) {
      this.discoveryJob.cancel();
    }
    if (this.collectionJob) {
      this.collectionJob.cancel();
    }
    if (this.heartbeatJob) {
      this.heartbeatJob.cancel();
    }

    // Send final status update
    if (this.agentId) {
      try {
        await this.sendHeartbeat('offline');
      } catch (error) {
        this.logger.warn('Failed to send final status update', { error });
      }
    }

    this.logger.info('SCI Agent stopped');
  }

  private async testConnectivity(): Promise<void> {
    this.logger.info('Testing connectivity to SCI server');

    const healthCheck = await this.apiClient.performHealthCheck();
    
    if (!healthCheck.server.connected) {
      throw new Error(`Cannot connect to SCI server: ${healthCheck.server.error}`);
    }

    if (!healthCheck.dns.resolved) {
      this.logger.warn('DNS resolution issue detected', { error: healthCheck.dns.error });
    }

    if (healthCheck.proxy.configured && !healthCheck.proxy.working) {
      this.logger.warn('Proxy configuration issue detected', { error: healthCheck.proxy.error });
    }

    this.logger.info('Connectivity test passed', { 
      latency: healthCheck.server.latency,
      proxyConfigured: healthCheck.proxy.configured 
    });
  }

  private async ensureRegistration(): Promise<void> {
    const config = this.configManager.getConfig();
    
    if (config.agentId) {
      this.agentId = config.agentId;
      this.logger.info('Using existing agent ID', { agentId: this.agentId });
      return;
    }

    // Register new agent
    this.logger.info('Registering new agent with SCI server');

    const registrationData: AgentRegistrationData = {
      companyId: config.companyId,
      name: config.agentName,
      ipAddress: this.getLocalIPAddress(),
      version: '2.1.0',
      connectionMode: this.determineConnectionMode()
    };

    try {
      const response = await this.apiClient.registerAgent(registrationData);
      
      if (response.success && response.data?.agentId) {
        this.agentId = response.data.agentId;
        
        // Save agent ID to configuration
        this.configManager.updateConfig({ agentId: this.agentId });
        
        this.logger.info('Agent registered successfully', { 
          agentId: this.agentId,
          companyId: config.companyId 
        });
      } else {
        throw new Error('Registration failed: Invalid response from server');
      }
    } catch (error) {
      this.logger.error('Agent registration failed', error);
      throw error;
    }
  }

  private async startScheduledTasks(): Promise<void> {
    const config = this.configManager.getConfig();

    // Initial discovery
    await this.performDiscovery();

    // Schedule periodic discovery (every hour)
    this.discoveryJob = schedule.scheduleJob('0 * * * *', async () => {
      if (this.isRunning) {
        await this.performDiscovery();
      }
    });

    // Schedule periodic data collection
    const collectionInterval = Math.max(config.collectionInterval, 60); // Minimum 1 minute
    this.collectionJob = schedule.scheduleJob(`*/${Math.floor(collectionInterval / 60)} * * * *`, async () => {
      if (this.isRunning) {
        await this.performCollection();
      }
    });

    // Schedule heartbeat (every 5 minutes)
    this.heartbeatJob = schedule.scheduleJob('*/5 * * * *', async () => {
      if (this.isRunning) {
        await this.sendHeartbeat('online');
      }
    });

    this.logger.info('Scheduled tasks started', { 
      discoverySchedule: 'Hourly',
      collectionInterval: `${collectionInterval} seconds`,
      heartbeatInterval: '5 minutes'
    });
  }

  private async performDiscovery(): Promise<void> {
    this.logger.info('Starting printer discovery cycle');
    const config = this.configManager.getConfig();

    try {
      const discoveredPrinters: PrinterInfo[] = [];
      const errors: string[] = [];

      // Network discovery
      if (config.enableNetworkDiscovery) {
        this.logger.debug('Starting network discovery');
        const networkResult = await this.networkDiscovery.discoverPrinters(config.networkRanges);
        discoveredPrinters.push(...networkResult.printers);
        errors.push(...networkResult.errors);
      }

      // USB discovery
      if (config.enableUsbDiscovery) {
        this.logger.debug('Starting USB discovery');
        const usbResult = await this.usbDiscovery.discoverPrinters();
        discoveredPrinters.push(...usbResult.printers);
        errors.push(...usbResult.errors);
      }

      // Update discovered printers
      this.discoveredPrinters = discoveredPrinters;

      this.logger.info('Discovery cycle completed', { 
        printersFound: discoveredPrinters.length,
        networkPrinters: discoveredPrinters.filter(p => p.connectionType === 'network').length,
        usbPrinters: discoveredPrinters.filter(p => p.connectionType === 'usb').length,
        errors: errors.length
      });

      // Report discovered printers to server
      if (this.agentId) {
        await this.apiClient.reportPrinterData(this.agentId, { 
          printers: discoveredPrinters,
          errors 
        });
      }

    } catch (error) {
      this.logger.error('Discovery cycle failed', error);
    }
  }

  private async performCollection(): Promise<void> {
    if (this.discoveredPrinters.length === 0) {
      this.logger.debug('No printers to collect from, skipping collection cycle');
      return;
    }

    this.logger.info('Starting data collection cycle', { 
      printerCount: this.discoveredPrinters.length 
    });

    const collectionResults: CollectionResult[] = [];

    try {
      // Collect from all discovered printers
      for (const printer of this.discoveredPrinters) {
        try {
          const result = await this.printCollector.collectPrinterCounters(printer);
          collectionResults.push(result);

          if (result.success) {
            this.logger.debug('Collection successful', { 
              printer: printer.name,
              totalPages: result.counters?.totalPages 
            });
          } else {
            this.logger.warn('Collection failed', { 
              printer: printer.name,
              error: result.error 
            });
          }
        } catch (error) {
          this.logger.error('Collection error', { 
            printer: printer.name,
            error 
          });
        }
      }

      this.lastCollectionResults = collectionResults;

      this.logger.info('Collection cycle completed', { 
        totalPrinters: this.discoveredPrinters.length,
        successfulCollections: collectionResults.filter(r => r.success).length,
        failedCollections: collectionResults.filter(r => !r.success).length
      });

      // Report collection results to server
      if (this.agentId) {
        await this.apiClient.reportCounters(this.agentId, { 
          results: collectionResults,
          timestamp: new Date().toISOString()
        });
      }

    } catch (error) {
      this.logger.error('Collection cycle failed', error);
    }
  }

  private async sendHeartbeat(status: 'online' | 'offline' | 'collecting' = 'online'): Promise<void> {
    if (!this.agentId) {
      return;
    }

    try {
      const agentStatus: AgentStatus = {
        status,
        lastSeen: new Date(),
        version: '2.1.0',
        ipAddress: this.getLocalIPAddress(),
        connectionMode: this.determineConnectionMode()
      };

      const heartbeatData: HeartbeatData = {
        agentId: this.agentId,
        status: agentStatus,
        discoveredPrinters: this.discoveredPrinters,
        collectionResults: this.lastCollectionResults,
        systemInfo: this.getSystemInfo()
      };

      await this.apiClient.sendHeartbeat(heartbeatData);
      
      this.logger.debug('Heartbeat sent successfully', { 
        status,
        printerCount: this.discoveredPrinters.length 
      });

    } catch (error) {
      this.logger.error('Failed to send heartbeat', error);
    }
  }

  private getLocalIPAddress(): string {
    const interfaces = os.networkInterfaces();
    
    for (const name of Object.keys(interfaces)) {
      const nets = interfaces[name];
      if (!nets) continue;
      
      for (const net of nets) {
        // Skip over non-IPv4 and internal addresses
        if (net.family === 'IPv4' && !net.internal) {
          return net.address;
        }
      }
    }
    
    return '127.0.0.1';
  }

  private determineConnectionMode(): 'direct' | 'proxy' | 'polling' {
    const config = this.configManager.getConfig();
    
    if (config.httpProxy || config.httpsProxy) {
      return 'proxy';
    }
    
    // Could add logic to detect if polling mode is needed
    // based on network restrictions
    return 'direct';
  }

  private getSystemInfo() {
    const usage = process.cpuUsage();
    const totalCPU = usage.user + usage.system;
    const cpuUsage = totalCPU / 1000000; // Convert to seconds

    return {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      cpuUsage: Math.round(cpuUsage * 100) / 100,
      memoryUsage: Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100, // MB
      uptime: Math.round(process.uptime())
    };
  }

  // Public methods for external control
  async forceDiscovery(): Promise<void> {
    await this.performDiscovery();
  }

  async forceCollection(): Promise<void> {
    await this.performCollection();
  }

  getStatus(): {
    running: boolean;
    agentId?: string;
    printerCount: number;
    lastCollection?: Date;
  } {
    return {
      running: this.isRunning,
      agentId: this.agentId,
      printerCount: this.discoveredPrinters.length,
      lastCollection: this.lastCollectionResults.length > 0 
        ? new Date(Math.max(...this.lastCollectionResults.map(r => r.collectionTime)))
        : undefined
    };
  }

  updateConfiguration(newConfig: any): void {
    this.configManager.updateConfig(newConfig);
    const config = this.configManager.getConfig();
    
    // Update logger level
    this.logger.setLevel(config.logLevel);
    
    // Update API client
    this.apiClient.updateConfig(config);
    
    this.logger.info('Configuration updated', { 
      collectionInterval: config.collectionInterval,
      logLevel: config.logLevel 
    });
  }
}