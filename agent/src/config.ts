import * as fs from 'fs';
import * as path from 'path';
import { AgentConfig } from './types';

const CONFIG_FILE = 'sci-agent.json';

export const DEFAULT_CONFIG: AgentConfig = {
  serverUrl: 'https://sci.example.com',
  companyId: '',
  agentName: 'SCI Agent',
  collectionInterval: 300, // 5 minutes
  maxRetries: 3,
  timeout: 30000, // 30 seconds
  enableNetworkDiscovery: true,
  enableUsbDiscovery: true,
  networkRanges: ['192.168.1.0/24', '10.0.0.0/8', '172.16.0.0/12'],
  logLevel: 'info'
};

export class ConfigManager {
  private configPath: string;
  private config: AgentConfig;

  constructor(configDir?: string) {
    this.configPath = path.join(configDir || process.cwd(), CONFIG_FILE);
    this.config = this.loadConfig();
  }

  private loadConfig(): AgentConfig {
    try {
      if (fs.existsSync(this.configPath)) {
        const configData = fs.readFileSync(this.configPath, 'utf8');
        const userConfig = JSON.parse(configData);
        return { ...DEFAULT_CONFIG, ...userConfig };
      }
    } catch (error) {
      console.warn('Error loading config file, using defaults:', error);
    }
    return { ...DEFAULT_CONFIG };
  }

  saveConfig(newConfig: Partial<AgentConfig>): void {
    this.config = { ...this.config, ...newConfig };
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
    } catch (error) {
      throw new Error(`Failed to save config: ${error}`);
    }
  }

  getConfig(): AgentConfig {
    return { ...this.config };
  }

  updateConfig(updates: Partial<AgentConfig>): void {
    this.saveConfig(updates);
  }

  validateConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!this.config.serverUrl) {
      errors.push('Server URL is required');
    }

    if (!this.config.companyId) {
      errors.push('Company ID is required');
    }

    if (this.config.collectionInterval < 60) {
      errors.push('Collection interval must be at least 60 seconds');
    }

    if (this.config.timeout < 5000) {
      errors.push('Timeout must be at least 5000ms');
    }

    if (!this.config.networkRanges || this.config.networkRanges.length === 0) {
      errors.push('At least one network range is required for network discovery');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  static createDefaultConfig(serverUrl: string, companyId: string, agentName?: string): AgentConfig {
    return {
      ...DEFAULT_CONFIG,
      serverUrl,
      companyId,
      agentName: agentName || `Agent-${Date.now()}`
    };
  }
}