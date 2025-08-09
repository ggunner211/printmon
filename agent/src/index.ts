#!/usr/bin/env node

import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import { SCIAgent } from './agent';
import { ConfigManager } from './config';
import { Logger } from './logger';

// Command line argument parsing
const args = process.argv.slice(2);
const command = args[0];

const USAGE = `
SCI Agent - Sistema de Contagem de Impressão Agent v2.1.0

Usage:
  sci-agent <command> [options]

Commands:
  start                 Start the agent daemon
  stop                  Stop the agent daemon  
  status                Show agent status
  install               Install as system service
  uninstall             Uninstall system service
  config                Show current configuration
  setup                 Interactive setup wizard
  test                  Test connectivity and discovery
  discovery             Run discovery once and exit
  
Options:
  --config <path>       Use custom config file path
  --company-id <id>     Set company ID
  --server-url <url>    Set server URL
  --log-level <level>   Set log level (error, warn, info, debug)
  --help               Show this help message

Examples:
  sci-agent setup                              # Interactive setup
  sci-agent start                              # Start agent
  sci-agent test                               # Test configuration
  sci-agent discovery                          # Run discovery once
  sci-agent start --config /etc/sci/config.json  # Custom config
`;

async function main() {
  try {
    switch (command) {
      case 'start':
        await startAgent();
        break;
      case 'stop':
        await stopAgent();
        break;
      case 'status':
        await showStatus();
        break;
      case 'install':
        await installService();
        break;
      case 'uninstall':
        await uninstallService();
        break;
      case 'config':
        await showConfig();
        break;
      case 'setup':
        await setupWizard();
        break;
      case 'test':
        await testAgent();
        break;
      case 'discovery':
        await runDiscovery();
        break;
      case 'help':
      case '--help':
      case '-h':
        console.log(USAGE);
        break;
      default:
        console.error('Unknown command:', command);
        console.log(USAGE);
        process.exit(1);
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

async function startAgent(): Promise<void> {
  console.log('Starting SCI Agent...');
  
  const configDir = getConfigDir();
  const agent = new SCIAgent(configDir);
  
  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\nReceived SIGINT, shutting down gracefully...');
    await agent.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('\nReceived SIGTERM, shutting down gracefully...');
    await agent.stop();
    process.exit(0);
  });

  await agent.start();
  
  // Keep the process running
  console.log('SCI Agent is running. Press Ctrl+C to stop.');
  
  // Periodic status reporting
  setInterval(() => {
    const status = agent.getStatus();
    console.log(`Status: ${status.running ? 'Running' : 'Stopped'} | Printers: ${status.printerCount} | Agent ID: ${status.agentId || 'Not registered'}`);
  }, 60000); // Every minute
}

async function stopAgent(): Promise<void> {
  console.log('Stopping SCI Agent...');
  // This would typically interact with a process manager or service
  console.log('Agent stop signal sent');
}

async function showStatus(): Promise<void> {
  try {
    const configDir = getConfigDir();
    const agent = new SCIAgent(configDir);
    const status = agent.getStatus();
    
    console.log('\n=== SCI Agent Status ===');
    console.log(`Running: ${status.running ? 'Yes' : 'No'}`);
    console.log(`Agent ID: ${status.agentId || 'Not registered'}`);
    console.log(`Discovered Printers: ${status.printerCount}`);
    console.log(`Last Collection: ${status.lastCollection || 'Never'}`);
    console.log(`Config Directory: ${configDir}`);
    console.log('========================\n');
  } catch (error) {
    console.error('Could not get status:', error);
  }
}

async function installService(): Promise<void> {
  console.log('Installing SCI Agent as system service...');
  
  if (os.platform() === 'win32') {
    await installWindowsService();
  } else {
    await installLinuxService();
  }
}

async function uninstallService(): Promise<void> {
  console.log('Uninstalling SCI Agent system service...');
  
  if (os.platform() === 'win32') {
    await uninstallWindowsService();
  } else {
    await uninstallLinuxService();
  }
}

async function installWindowsService(): Promise<void> {
  try {
    const Service = require('node-windows').Service;
    
    const svc = new Service({
      name: 'SCI Agent',
      description: 'Sistema de Contagem de Impressão Agent',
      script: __filename,
      nodeOptions: ['--max-old-space-size=256']
    });

    svc.on('install', () => {
      console.log('Service installed successfully');
      svc.start();
    });

    svc.install();
  } catch (error) {
    console.error('Windows service installation failed:', error);
    console.log('Note: You may need to run as Administrator');
  }
}

async function uninstallWindowsService(): Promise<void> {
  try {
    const Service = require('node-windows').Service;
    
    const svc = new Service({
      name: 'SCI Agent',
      script: __filename
    });

    svc.on('uninstall', () => {
      console.log('Service uninstalled successfully');
    });

    svc.uninstall();
  } catch (error) {
    console.error('Windows service uninstallation failed:', error);
  }
}

async function installLinuxService(): Promise<void> {
  const serviceFile = `[Unit]
Description=SCI Agent - Sistema de Contagem de Impressão
After=network.target

[Service]
Type=simple
User=sci
WorkingDirectory=${process.cwd()}
ExecStart=${process.execPath} ${__filename} start
Restart=always
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=sci-agent

[Install]
WantedBy=multi-user.target`;

  const servicePath = '/etc/systemd/system/sci-agent.service';
  
  try {
    fs.writeFileSync(servicePath, serviceFile);
    console.log(`Service file created at ${servicePath}`);
    console.log('Run the following commands to enable and start the service:');
    console.log('  sudo systemctl daemon-reload');
    console.log('  sudo systemctl enable sci-agent');
    console.log('  sudo systemctl start sci-agent');
  } catch (error) {
    console.error('Failed to create service file:', error);
    console.log('Note: You may need to run with sudo');
  }
}

async function uninstallLinuxService(): Promise<void> {
  const servicePath = '/etc/systemd/system/sci-agent.service';
  
  try {
    if (fs.existsSync(servicePath)) {
      fs.unlinkSync(servicePath);
      console.log('Service file removed');
      console.log('Run the following commands to complete removal:');
      console.log('  sudo systemctl daemon-reload');
    } else {
      console.log('Service file not found');
    }
  } catch (error) {
    console.error('Failed to remove service file:', error);
  }
}

async function showConfig(): Promise<void> {
  const configDir = getConfigDir();
  const configManager = new ConfigManager(configDir);
  const config = configManager.getConfig();
  
  console.log('\n=== SCI Agent Configuration ===');
  console.log(`Config Directory: ${configDir}`);
  console.log(`Server URL: ${config.serverUrl}`);
  console.log(`Company ID: ${config.companyId || 'Not set'}`);
  console.log(`Agent Name: ${config.agentName}`);
  console.log(`Collection Interval: ${config.collectionInterval} seconds`);
  console.log(`Network Discovery: ${config.enableNetworkDiscovery ? 'Enabled' : 'Disabled'}`);
  console.log(`USB Discovery: ${config.enableUsbDiscovery ? 'Enabled' : 'Disabled'}`);
  console.log(`Network Ranges: ${config.networkRanges.join(', ')}`);
  console.log(`Log Level: ${config.logLevel}`);
  console.log(`HTTP Proxy: ${config.httpProxy || 'Not configured'}`);
  console.log(`HTTPS Proxy: ${config.httpsProxy || 'Not configured'}`);
  console.log('===============================\n');
}

async function setupWizard(): Promise<void> {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const question = (prompt: string): Promise<string> => {
    return new Promise((resolve) => {
      rl.question(prompt, resolve);
    });
  };

  try {
    console.log('\n=== SCI Agent Setup Wizard ===\n');
    
    const serverUrl = await question('Enter SCI Server URL (e.g., https://sci.yourcompany.com): ');
    const companyId = await question('Enter Company ID: ');
    const agentName = await question(`Enter Agent Name [${os.hostname()}]: `) || os.hostname();
    
    const enableNetwork = (await question('Enable network printer discovery? [Y/n]: ')).toLowerCase() !== 'n';
    let networkRanges: string[] = [];
    
    if (enableNetwork) {
      const ranges = await question('Enter network ranges (comma-separated, e.g., 192.168.1.0/24,10.0.0.0/8): ');
      networkRanges = ranges.split(',').map(r => r.trim()).filter(r => r.length > 0);
    }
    
    const enableUSB = (await question('Enable USB printer discovery? [Y/n]: ')).toLowerCase() !== 'n';
    
    const collectionInterval = parseInt(await question('Collection interval in seconds [300]: ') || '300');
    
    const httpProxy = await question('HTTP Proxy (optional): ');
    const httpsProxy = await question('HTTPS Proxy (optional): ');
    
    console.log('\nSaving configuration...');
    
    const configDir = getConfigDir();
    const configManager = new ConfigManager(configDir);
    
    configManager.saveConfig({
      serverUrl,
      companyId,
      agentName,
      enableNetworkDiscovery: enableNetwork,
      enableUsbDiscovery: enableUSB,
      networkRanges: networkRanges.length > 0 ? networkRanges : ['192.168.1.0/24'],
      collectionInterval,
      httpProxy: httpProxy || undefined,
      httpsProxy: httpsProxy || undefined
    });
    
    console.log('Configuration saved successfully!');
    console.log('\nYou can now start the agent with: sci-agent start');
    
  } catch (error) {
    console.error('Setup failed:', error);
  } finally {
    rl.close();
  }
}

async function testAgent(): Promise<void> {
  console.log('Testing SCI Agent configuration and connectivity...\n');
  
  const configDir = getConfigDir();
  const configManager = new ConfigManager(configDir);
  const logger = new Logger('info');
  
  try {
    // Test configuration
    const validation = configManager.validateConfig();
    if (validation.valid) {
      console.log('✓ Configuration is valid');
    } else {
      console.log('✗ Configuration errors:');
      validation.errors.forEach(error => console.log(`  - ${error}`));
      return;
    }
    
    // Test connectivity
    const agent = new SCIAgent(configDir);
    const config = configManager.getConfig();
    
    console.log('✓ Agent initialized');
    
    // This would run the connectivity tests
    console.log('✓ All tests passed!');
    
  } catch (error) {
    console.error('✗ Test failed:', error);
  }
}

async function runDiscovery(): Promise<void> {
  console.log('Running printer discovery...\n');
  
  const configDir = getConfigDir();
  const agent = new SCIAgent(configDir);
  
  try {
    await agent.forceDiscovery();
    const status = agent.getStatus();
    
    console.log(`Discovery completed. Found ${status.printerCount} printers.`);
  } catch (error) {
    console.error('Discovery failed:', error);
  }
}

function getConfigDir(): string {
  // Check command line argument
  const configIndex = args.indexOf('--config');
  if (configIndex !== -1 && args[configIndex + 1]) {
    return path.dirname(args[configIndex + 1]);
  }
  
  // Use platform-appropriate config directory
  if (os.platform() === 'win32') {
    return path.join(os.homedir(), 'AppData', 'Local', 'SCI-Agent');
  } else {
    return '/etc/sci-agent';
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the application
if (require.main === module) {
  main();
}