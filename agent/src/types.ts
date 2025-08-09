export interface PrinterInfo {
  name: string;
  model?: string;
  ipAddress?: string;
  connectionType: 'network' | 'usb';
  status: 'online' | 'offline' | 'error' | 'unknown';
  location?: string;
  manufacturer?: string;
  serialNumber?: string;
}

export interface PrintCounter {
  totalPages: number;
  colorPages: number;
  blackPages: number;
  tonerLevel?: number;
  collectedAt: Date;
}

export interface AgentConfig {
  serverUrl: string;
  agentId?: string;
  companyId: string;
  agentName: string;
  collectionInterval: number; // seconds
  maxRetries: number;
  timeout: number; // milliseconds
  enableNetworkDiscovery: boolean;
  enableUsbDiscovery: boolean;
  networkRanges: string[]; // CIDR notation: ['192.168.1.0/24']
  httpProxy?: string;
  httpsProxy?: string;
  apiKey?: string;
  logLevel: 'error' | 'warn' | 'info' | 'debug';
}

export interface AgentStatus {
  status: 'online' | 'offline' | 'collecting';
  lastSeen: Date;
  version: string;
  ipAddress: string;
  connectionMode: 'direct' | 'proxy' | 'polling';
  proxyConfig?: any;
}

export interface DiscoveryResult {
  printers: PrinterInfo[];
  errors: string[];
  discoveryTime: number; // milliseconds
}

export interface CollectionResult {
  printerId: string;
  success: boolean;
  counters?: PrintCounter;
  error?: string;
  collectionTime: number; // milliseconds
}

export interface HeartbeatData {
  agentId: string;
  status: AgentStatus;
  discoveredPrinters: PrinterInfo[];
  collectionResults: CollectionResult[];
  systemInfo: {
    hostname: string;
    platform: string;
    arch: string;
    cpuUsage: number;
    memoryUsage: number;
    uptime: number;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface AgentRegistrationData {
  companyId: string;
  name: string;
  ipAddress: string;
  version: string;
  connectionMode: 'direct' | 'proxy' | 'polling';
  proxyConfig?: any;
}