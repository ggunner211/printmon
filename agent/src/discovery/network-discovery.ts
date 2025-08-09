import * as snmp from 'node-snmp';
import * as ping from 'ping';
import { PrinterInfo, DiscoveryResult } from '../types';
import { Logger } from '../logger';

export class NetworkDiscovery {
  private logger: Logger;

  // Standard SNMP OIDs for printer information
  private readonly PRINTER_OIDS = {
    sysDescr: '1.3.6.1.2.1.1.1.0',
    sysName: '1.3.6.1.2.1.1.5.0',
    hrDeviceDescr: '1.3.6.1.2.1.25.3.2.1.3.1',
    prtGeneralPrinterName: '1.3.6.1.2.1.43.5.1.1.16.1',
    prtGeneralSerialNumber: '1.3.6.1.2.1.43.5.1.1.17.1',
    prtMarkerSuppliesDescription: '1.3.6.1.2.1.43.11.1.1.6.1',
    prtMarkerSuppliesLevel: '1.3.6.1.2.1.43.11.1.1.9.1',
    prtMarkerSuppliesMaxCapacity: '1.3.6.1.2.1.43.11.1.1.8.1'
  };

  // Common printer manufacturers SNMP enterprise OIDs
  private readonly VENDOR_OIDS = {
    'hp': '1.3.6.1.4.1.11',
    'canon': '1.3.6.1.4.1.1602',
    'epson': '1.3.6.1.4.1.1248',
    'brother': '1.3.6.1.4.1.2435',
    'ricoh': '1.3.6.1.4.1.367',
    'xerox': '1.3.6.1.4.1.253',
    'lexmark': '1.3.6.1.4.1.641'
  };

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async discoverPrinters(networkRanges: string[]): Promise<DiscoveryResult> {
    const startTime = Date.now();
    const printers: PrinterInfo[] = [];
    const errors: string[] = [];

    this.logger.info('Starting network printer discovery', { networkRanges });

    try {
      for (const range of networkRanges) {
        this.logger.debug('Scanning network range', { range });
        
        const rangeResults = await this.scanNetworkRange(range);
        printers.push(...rangeResults.printers);
        errors.push(...rangeResults.errors);
      }

      const discoveryTime = Date.now() - startTime;
      this.logger.info('Network discovery completed', { 
        printersFound: printers.length, 
        errors: errors.length,
        discoveryTime 
      });

      return {
        printers,
        errors,
        discoveryTime
      };
    } catch (error) {
      const discoveryTime = Date.now() - startTime;
      this.logger.error('Network discovery failed', error);
      
      return {
        printers,
        errors: [...errors, `Discovery failed: ${error}`],
        discoveryTime
      };
    }
  }

  private async scanNetworkRange(cidr: string): Promise<DiscoveryResult> {
    const printers: PrinterInfo[] = [];
    const errors: string[] = [];
    const ips = this.generateIPsFromCIDR(cidr);

    this.logger.debug('Generated IPs for scanning', { cidr, count: ips.length });

    // Limit concurrent scans to avoid network flooding
    const batchSize = 20;
    for (let i = 0; i < ips.length; i += batchSize) {
      const batch = ips.slice(i, i + batchSize);
      const batchPromises = batch.map(ip => this.scanSingleIP(ip));
      
      const results = await Promise.allSettled(batchPromises);
      
      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          printers.push(result.value);
        } else if (result.status === 'rejected') {
          errors.push(`Failed to scan ${batch[index]}: ${result.reason}`);
        }
      });
    }

    return { printers, errors, discoveryTime: 0 };
  }

  private async scanSingleIP(ipAddress: string): Promise<PrinterInfo | null> {
    try {
      // First, check if host is reachable
      const pingResult = await ping.promise.probe(ipAddress, { timeout: 2 });
      if (!pingResult.alive) {
        return null;
      }

      // Try SNMP discovery
      const snmpResult = await this.snmpDiscovery(ipAddress);
      if (snmpResult) {
        return snmpResult;
      }

      // If SNMP fails, try other discovery methods
      return await this.alternativeDiscovery(ipAddress);
    } catch (error) {
      this.logger.debug('Error scanning IP', { ipAddress, error });
      return null;
    }
  }

  private async snmpDiscovery(ipAddress: string): Promise<PrinterInfo | null> {
    return new Promise((resolve) => {
      const session = snmp.createSession(ipAddress, 'public', {
        port: 161,
        retries: 1,
        timeout: 3000,
        version: snmp.Version1
      });

      const oids = [
        this.PRINTER_OIDS.sysDescr,
        this.PRINTER_OIDS.sysName,
        this.PRINTER_OIDS.prtGeneralPrinterName,
        this.PRINTER_OIDS.prtGeneralSerialNumber
      ];

      session.get(oids, (error, varbinds) => {
        session.close();

        if (error) {
          this.logger.debug('SNMP error', { ipAddress, error });
          resolve(null);
          return;
        }

        // Check if any response indicates this is a printer
        const sysDescr = varbinds[0]?.value?.toString() || '';
        const sysName = varbinds[1]?.value?.toString() || '';
        const printerName = varbinds[2]?.value?.toString() || '';
        const serialNumber = varbinds[3]?.value?.toString() || '';

        // Look for printer keywords in system description
        const printerKeywords = ['printer', 'print', 'hp', 'canon', 'epson', 'brother', 'ricoh', 'xerox', 'lexmark'];
        const isPrinter = printerKeywords.some(keyword => 
          sysDescr.toLowerCase().includes(keyword) || 
          sysName.toLowerCase().includes(keyword)
        );

        if (isPrinter || printerName) {
          const manufacturer = this.extractManufacturer(sysDescr, sysName);
          
          resolve({
            name: printerName || sysName || `Printer-${ipAddress}`,
            model: this.extractModel(sysDescr, sysName),
            ipAddress,
            connectionType: 'network',
            status: 'online',
            manufacturer,
            serialNumber: serialNumber || undefined
          });
        } else {
          resolve(null);
        }
      });
    });
  }

  private async alternativeDiscovery(ipAddress: string): Promise<PrinterInfo | null> {
    // Try common printer ports (9100 - JetDirect, 631 - IPP, 515 - LPR)
    const printerPorts = [9100, 631, 515];
    
    for (const port of printerPorts) {
      const isOpen = await this.checkPort(ipAddress, port);
      if (isOpen) {
        this.logger.debug('Found printer port open', { ipAddress, port });
        
        return {
          name: `Network Printer ${ipAddress}`,
          ipAddress,
          connectionType: 'network',
          status: 'online',
          model: 'Unknown'
        };
      }
    }

    return null;
  }

  private checkPort(ip: string, port: number): Promise<boolean> {
    return new Promise((resolve) => {
      const net = require('net');
      const socket = new net.Socket();
      
      const timeout = setTimeout(() => {
        socket.destroy();
        resolve(false);
      }, 1000);

      socket.connect(port, ip, () => {
        clearTimeout(timeout);
        socket.destroy();
        resolve(true);
      });

      socket.on('error', () => {
        clearTimeout(timeout);
        resolve(false);
      });
    });
  }

  private generateIPsFromCIDR(cidr: string): string[] {
    const [network, prefixLength] = cidr.split('/');
    const prefix = parseInt(prefixLength, 10);
    
    if (prefix > 30) {
      // For /31 and /32, just return the network address
      return [network];
    }

    const ipParts = network.split('.').map(Number);
    const hostBits = 32 - prefix;
    const maxHosts = Math.pow(2, hostBits) - 2; // Exclude network and broadcast
    
    // Limit scan to reasonable size to avoid flooding
    const scanLimit = Math.min(maxHosts, 254);
    const ips: string[] = [];

    for (let i = 1; i <= scanLimit; i++) {
      const ip = this.calculateIP(ipParts, i, hostBits);
      ips.push(ip);
    }

    return ips;
  }

  private calculateIP(baseIP: number[], hostNumber: number, hostBits: number): string {
    const ip = [...baseIP];
    
    // Apply host number to IP
    let remainder = hostNumber;
    for (let i = 3; i >= 0 && remainder > 0; i--) {
      const bitsInOctet = Math.min(8, hostBits - (3 - i) * 8);
      if (bitsInOctet > 0) {
        const octetMask = (1 << bitsInOctet) - 1;
        ip[i] = (ip[i] & ~octetMask) | (remainder & octetMask);
        remainder = remainder >> bitsInOctet;
      }
    }

    return ip.join('.');
  }

  private extractManufacturer(sysDescr: string, sysName: string): string | undefined {
    const combined = `${sysDescr} ${sysName}`.toLowerCase();
    
    for (const [vendor, oid] of Object.entries(this.VENDOR_OIDS)) {
      if (combined.includes(vendor)) {
        return vendor.charAt(0).toUpperCase() + vendor.slice(1);
      }
    }
    
    return undefined;
  }

  private extractModel(sysDescr: string, sysName: string): string | undefined {
    // Try to extract model information from system description
    const combined = `${sysDescr} ${sysName}`;
    
    // Look for common model patterns
    const modelPatterns = [
      /([A-Z]+\s*\d+[A-Z]*)/i,  // HP LaserJet 4050, Canon iR2520
      /(\w+\s+\w+\s+\d+)/i,     // HP Color LaserJet 5500
    ];

    for (const pattern of modelPatterns) {
      const match = combined.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }

    return undefined;
  }
}