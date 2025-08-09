import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { AgentConfig } from '../config';
import { HeartbeatData, ApiResponse, AgentRegistrationData } from '../types';
import { Logger } from '../logger';

export class APIClient {
  private client: AxiosInstance;
  private config: AgentConfig;
  private logger: Logger;

  constructor(config: AgentConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;

    // Create axios instance with base configuration
    this.client = axios.create({
      baseURL: config.serverUrl,
      timeout: config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `SCI-Agent/2.1.0`
      }
    });

    // Add API key if provided
    if (config.apiKey) {
      this.client.defaults.headers.common['Authorization'] = `Bearer ${config.apiKey}`;
    }

    // Setup proxy if configured
    this.setupProxy();

    // Add request/response interceptors
    this.setupInterceptors();
  }

  private setupProxy(): void {
    const proxyConfig: any = {};

    if (this.config.httpProxy) {
      const proxyUrl = new URL(this.config.httpProxy);
      proxyConfig.http = {
        host: proxyUrl.hostname,
        port: parseInt(proxyUrl.port) || 80,
        protocol: proxyUrl.protocol
      };
    }

    if (this.config.httpsProxy) {
      const proxyUrl = new URL(this.config.httpsProxy);
      proxyConfig.https = {
        host: proxyUrl.hostname,
        port: parseInt(proxyUrl.port) || 443,
        protocol: proxyUrl.protocol
      };
    }

    if (Object.keys(proxyConfig).length > 0) {
      this.client.defaults.proxy = proxyConfig;
      this.logger.info('Proxy configuration applied', { proxyConfig });
    }
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        this.logger.debug('API request', { 
          method: config.method?.toUpperCase(),
          url: config.url,
          data: config.data ? 'Present' : 'None'
        });
        return config;
      },
      (error) => {
        this.logger.error('API request error', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        this.logger.debug('API response', { 
          status: response.status,
          url: response.config.url,
          dataSize: response.data ? JSON.stringify(response.data).length : 0
        });
        return response;
      },
      (error) => {
        this.logger.error('API response error', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          url: error.config?.url,
          message: error.message
        });
        return Promise.reject(error);
      }
    );
  }

  async registerAgent(registrationData: AgentRegistrationData): Promise<ApiResponse<{ agentId: string }>> {
    try {
      const response = await this.client.post('/api/agents', registrationData);
      return response.data;
    } catch (error) {
      throw this.handleError('Agent registration failed', error);
    }
  }

  async sendHeartbeat(heartbeatData: HeartbeatData): Promise<ApiResponse> {
    try {
      const response = await this.client.post(`/api/agents/${heartbeatData.agentId}/heartbeat`, heartbeatData);
      return response.data;
    } catch (error) {
      throw this.handleError('Heartbeat failed', error);
    }
  }

  async updateAgentStatus(agentId: string, status: any): Promise<ApiResponse> {
    try {
      const response = await this.client.patch(`/api/agents/${agentId}`, { status });
      return response.data;
    } catch (error) {
      throw this.handleError('Status update failed', error);
    }
  }

  async reportPrinterData(agentId: string, printerData: any): Promise<ApiResponse> {
    try {
      const response = await this.client.post(`/api/agents/${agentId}/printers`, printerData);
      return response.data;
    } catch (error) {
      throw this.handleError('Printer data report failed', error);
    }
  }

  async reportCounters(agentId: string, counterData: any): Promise<ApiResponse> {
    try {
      const response = await this.client.post(`/api/agents/${agentId}/counters`, counterData);
      return response.data;
    } catch (error) {
      throw this.handleError('Counter report failed', error);
    }
  }

  async getAgentConfig(agentId: string): Promise<ApiResponse<AgentConfig>> {
    try {
      const response = await this.client.get(`/api/agents/${agentId}/config`);
      return response.data;
    } catch (error) {
      throw this.handleError('Config retrieval failed', error);
    }
  }

  async testConnection(): Promise<{ connected: boolean; latency?: number; error?: string }> {
    const startTime = Date.now();
    
    try {
      const response = await this.client.get('/api/health');
      const latency = Date.now() - startTime;
      
      if (response.status === 200) {
        return { connected: true, latency };
      } else {
        return { connected: false, error: `Unexpected status: ${response.status}` };
      }
    } catch (error) {
      const latency = Date.now() - startTime;
      return { 
        connected: false, 
        latency,
        error: `Connection failed: ${error}` 
      };
    }
  }

  // Polling mode for restrictive networks
  async pollForCommands(agentId: string): Promise<ApiResponse<any[]>> {
    try {
      const response = await this.client.get(`/api/agents/${agentId}/commands`);
      return response.data;
    } catch (error) {
      throw this.handleError('Command polling failed', error);
    }
  }

  async acknowledgeCommand(agentId: string, commandId: string, result: any): Promise<ApiResponse> {
    try {
      const response = await this.client.post(`/api/agents/${agentId}/commands/${commandId}/ack`, result);
      return response.data;
    } catch (error) {
      throw this.handleError('Command acknowledgment failed', error);
    }
  }

  // Batch operations for efficiency
  async sendBatchData(agentId: string, batchData: {
    printers?: any[];
    counters?: any[];
    logs?: any[];
  }): Promise<ApiResponse> {
    try {
      const response = await this.client.post(`/api/agents/${agentId}/batch`, batchData);
      return response.data;
    } catch (error) {
      throw this.handleError('Batch data send failed', error);
    }
  }

  private handleError(message: string, error: any): Error {
    let errorMessage = message;
    
    if (error.response) {
      // Server responded with error status
      errorMessage += `: ${error.response.status} ${error.response.statusText}`;
      if (error.response.data?.error) {
        errorMessage += ` - ${error.response.data.error}`;
      }
    } else if (error.request) {
      // Request was made but no response received
      errorMessage += ': No response from server';
    } else {
      // Something else happened
      errorMessage += `: ${error.message}`;
    }

    return new Error(errorMessage);
  }

  // Method to update configuration
  updateConfig(newConfig: AgentConfig): void {
    this.config = newConfig;
    
    // Update base URL
    this.client.defaults.baseURL = newConfig.serverUrl;
    this.client.defaults.timeout = newConfig.timeout;
    
    // Update API key
    if (newConfig.apiKey) {
      this.client.defaults.headers.common['Authorization'] = `Bearer ${newConfig.apiKey}`;
    } else {
      delete this.client.defaults.headers.common['Authorization'];
    }
    
    // Re-setup proxy
    this.setupProxy();
    
    this.logger.info('API client configuration updated');
  }

  // Health check with detailed diagnostics
  async performHealthCheck(): Promise<{
    server: { connected: boolean; latency?: number; error?: string };
    dns: { resolved: boolean; error?: string };
    proxy: { configured: boolean; working?: boolean; error?: string };
  }> {
    const results = {
      server: await this.testConnection(),
      dns: await this.testDNSResolution(),
      proxy: await this.testProxyConnection()
    };

    this.logger.info('Health check completed', results);
    return results;
  }

  private async testDNSResolution(): Promise<{ resolved: boolean; error?: string }> {
    try {
      const url = new URL(this.config.serverUrl);
      const dns = require('dns');
      
      return new Promise((resolve) => {
        dns.lookup(url.hostname, (error: any, address: string) => {
          if (error) {
            resolve({ resolved: false, error: `DNS resolution failed: ${error.message}` });
          } else {
            resolve({ resolved: true });
          }
        });
      });
    } catch (error) {
      return { resolved: false, error: `DNS test failed: ${error}` };
    }
  }

  private async testProxyConnection(): Promise<{ configured: boolean; working?: boolean; error?: string }> {
    const hasProxy = !!(this.config.httpProxy || this.config.httpsProxy);
    
    if (!hasProxy) {
      return { configured: false };
    }

    try {
      // Test connection through proxy
      const connectionTest = await this.testConnection();
      return {
        configured: true,
        working: connectionTest.connected,
        error: connectionTest.error
      };
    } catch (error) {
      return {
        configured: true,
        working: false,
        error: `Proxy test failed: ${error}`
      };
    }
  }
}