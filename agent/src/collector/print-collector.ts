import * as snmp from 'node-snmp';
import { PrinterInfo, PrintCounter, CollectionResult } from '../types';
import { Logger } from '../logger';

export class PrintCollector {
  private logger: Logger;

  // SNMP OIDs for printer counters
  private readonly COUNTER_OIDS = {
    // Page counters
    totalPages: '1.3.6.1.2.1.43.10.2.1.4.1.1',           // prtMarkerLifeCount
    totalPagesAlt: '1.3.6.1.4.1.11.2.3.9.4.2.1.1.12.1.1', // HP specific
    
    // Color counters
    colorPages: '1.3.6.1.2.1.43.10.2.1.4.1.2',
    blackPages: '1.3.6.1.2.1.43.10.2.1.4.1.1',
    
    // Supply levels (toner/ink)
    tonerLevel: '1.3.6.1.2.1.43.11.1.1.9.1.1',            // prtMarkerSuppliesLevel
    tonerMaxCapacity: '1.3.6.1.2.1.43.11.1.1.8.1.1',      // prtMarkerSuppliesMaxCapacity
    
    // Device status
    deviceStatus: '1.3.6.1.2.1.25.3.2.1.5.1',            // hrDeviceStatus
    printerStatus: '1.3.6.1.2.1.43.18.1.1.8.1',          // prtAlertSeverityLevel
    
    // Alternative OIDs for different manufacturers
    hp: {
      totalPages: '1.3.6.1.4.1.11.2.3.9.4.2.1.1.12.1.1',
      colorPages: '1.3.6.1.4.1.11.2.3.9.4.2.1.1.12.1.2',
      blackPages: '1.3.6.1.4.1.11.2.3.9.4.2.1.1.12.1.3'
    },
    canon: {
      totalPages: '1.3.6.1.4.1.1602.1.11.1.3.1.4.1.1.6.1',
      colorPages: '1.3.6.1.4.1.1602.1.11.1.3.1.4.1.1.6.2',
      blackPages: '1.3.6.1.4.1.1602.1.11.1.3.1.4.1.1.6.3'
    }
  };

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async collectPrinterCounters(printer: PrinterInfo): Promise<CollectionResult> {
    const startTime = Date.now();
    const printerId = this.generatePrinterId(printer);

    this.logger.debug('Starting counter collection', { 
      printer: printer.name, 
      ipAddress: printer.ipAddress,
      connectionType: printer.connectionType 
    });

    try {
      let counters: PrintCounter | undefined;

      if (printer.connectionType === 'network' && printer.ipAddress) {
        counters = await this.collectNetworkCounters(printer);
      } else if (printer.connectionType === 'usb') {
        counters = await this.collectUSBCounters(printer);
      }

      const collectionTime = Date.now() - startTime;

      if (counters) {
        this.logger.info('Successfully collected counters', {
          printer: printer.name,
          totalPages: counters.totalPages,
          collectionTime
        });

        return {
          printerId,
          success: true,
          counters,
          collectionTime
        };
      } else {
        return {
          printerId,
          success: false,
          error: 'No counters could be collected',
          collectionTime
        };
      }
    } catch (error) {
      const collectionTime = Date.now() - startTime;
      this.logger.error('Counter collection failed', { 
        printer: printer.name, 
        error 
      });

      return {
        printerId,
        success: false,
        error: `Collection failed: ${error}`,
        collectionTime
      };
    }
  }

  private async collectNetworkCounters(printer: PrinterInfo): Promise<PrintCounter | undefined> {
    if (!printer.ipAddress) {
      throw new Error('IP address required for network printer');
    }

    // Try different SNMP community strings
    const communities = ['public', 'private', ''];
    
    for (const community of communities) {
      try {
        const counters = await this.snmpCollectCounters(printer.ipAddress, community);
        if (counters) {
          return counters;
        }
      } catch (error) {
        this.logger.debug('SNMP collection failed with community', { 
          community, 
          error 
        });
      }
    }

    // Try manufacturer-specific OIDs
    if (printer.manufacturer) {
      return await this.tryManufacturerSpecificOIDs(printer);
    }

    return undefined;
  }

  private async snmpCollectCounters(ipAddress: string, community: string): Promise<PrintCounter | undefined> {
    return new Promise((resolve, reject) => {
      const session = snmp.createSession(ipAddress, community, {
        port: 161,
        retries: 2,
        timeout: 5000,
        version: snmp.Version2c
      });

      const oids = [
        this.COUNTER_OIDS.totalPages,
        this.COUNTER_OIDS.totalPagesAlt,
        this.COUNTER_OIDS.colorPages,
        this.COUNTER_OIDS.blackPages,
        this.COUNTER_OIDS.tonerLevel,
        this.COUNTER_OIDS.tonerMaxCapacity
      ];

      session.get(oids, (error, varbinds) => {
        session.close();

        if (error) {
          reject(error);
          return;
        }

        try {
          const totalPages = this.extractNumericValue(varbinds[0]) || this.extractNumericValue(varbinds[1]) || 0;
          const colorPages = this.extractNumericValue(varbinds[2]) || 0;
          const blackPages = this.extractNumericValue(varbinds[3]) || 0;
          const tonerLevel = this.extractNumericValue(varbinds[4]);
          const tonerMaxCapacity = this.extractNumericValue(varbinds[5]);

          // Calculate toner percentage if both values available
          let tonerPercentage: number | undefined;
          if (tonerLevel !== undefined && tonerMaxCapacity !== undefined && tonerMaxCapacity > 0) {
            tonerPercentage = Math.round((tonerLevel / tonerMaxCapacity) * 100);
          }

          const counters: PrintCounter = {
            totalPages,
            colorPages,
            blackPages,
            tonerLevel: tonerPercentage,
            collectedAt: new Date()
          };

          resolve(counters);
        } catch (parseError) {
          reject(parseError);
        }
      });
    });
  }

  private async tryManufacturerSpecificOIDs(printer: PrinterInfo): Promise<PrintCounter | undefined> {
    if (!printer.ipAddress || !printer.manufacturer) {
      return undefined;
    }

    const manufacturer = printer.manufacturer.toLowerCase();
    let manufacturerOIDs: any;

    switch (manufacturer) {
      case 'hp':
        manufacturerOIDs = this.COUNTER_OIDS.hp;
        break;
      case 'canon':
        manufacturerOIDs = this.COUNTER_OIDS.canon;
        break;
      default:
        return undefined;
    }

    return new Promise((resolve, reject) => {
      const session = snmp.createSession(printer.ipAddress!, 'public', {
        port: 161,
        retries: 2,
        timeout: 5000,
        version: snmp.Version2c
      });

      const oids = [
        manufacturerOIDs.totalPages,
        manufacturerOIDs.colorPages,
        manufacturerOIDs.blackPages
      ];

      session.get(oids, (error, varbinds) => {
        session.close();

        if (error) {
          reject(error);
          return;
        }

        try {
          const totalPages = this.extractNumericValue(varbinds[0]) || 0;
          const colorPages = this.extractNumericValue(varbinds[1]) || 0;
          const blackPages = this.extractNumericValue(varbinds[2]) || 0;

          const counters: PrintCounter = {
            totalPages,
            colorPages,
            blackPages,
            collectedAt: new Date()
          };

          resolve(counters);
        } catch (parseError) {
          reject(parseError);
        }
      });
    });
  }

  private async collectUSBCounters(printer: PrinterInfo): Promise<PrintCounter | undefined> {
    // USB counter collection is more complex and requires printer-specific drivers
    // For now, we'll implement a basic placeholder that could be extended
    
    this.logger.debug('USB counter collection not fully implemented', { 
      printer: printer.name 
    });

    // This would require:
    // 1. Printer-specific USB communication protocols
    // 2. Manufacturer-specific command sets
    // 3. Proper USB device handling
    
    // For demonstration, return basic counters (in real implementation, 
    // this would query the USB printer directly)
    return {
      totalPages: 0,
      colorPages: 0,
      blackPages: 0,
      collectedAt: new Date()
    };
  }

  private extractNumericValue(varbind: any): number | undefined {
    if (!varbind || varbind.type === snmp.ObjectType.NoSuchObject || varbind.type === snmp.ObjectType.NoSuchInstance) {
      return undefined;
    }

    try {
      const value = varbind.value;
      
      if (typeof value === 'number') {
        return value;
      }
      
      if (typeof value === 'string') {
        const parsed = parseInt(value, 10);
        return isNaN(parsed) ? undefined : parsed;
      }
      
      if (Buffer.isBuffer(value)) {
        // Try to parse as integer from buffer
        if (value.length === 4) {
          return value.readUInt32BE(0);
        } else if (value.length === 2) {
          return value.readUInt16BE(0);
        } else if (value.length === 1) {
          return value.readUInt8(0);
        }
      }
      
      return undefined;
    } catch (error) {
      this.logger.debug('Error extracting numeric value', { error, varbind });
      return undefined;
    }
  }

  private generatePrinterId(printer: PrinterInfo): string {
    // Generate a consistent ID for the printer
    if (printer.ipAddress) {
      return `network-${printer.ipAddress}`;
    } else if (printer.serialNumber) {
      return `usb-${printer.serialNumber}`;
    } else {
      return `${printer.connectionType}-${printer.name.replace(/\s+/g, '-').toLowerCase()}`;
    }
  }

  // Method to test connectivity to a printer
  async testPrinterConnectivity(printer: PrinterInfo): Promise<{ connected: boolean; error?: string }> {
    try {
      if (printer.connectionType === 'network' && printer.ipAddress) {
        return await this.testSNMPConnectivity(printer.ipAddress);
      } else if (printer.connectionType === 'usb') {
        return await this.testUSBConnectivity(printer);
      }
      
      return { connected: false, error: 'Unknown connection type' };
    } catch (error) {
      return { connected: false, error: `Connectivity test failed: ${error}` };
    }
  }

  private testSNMPConnectivity(ipAddress: string): Promise<{ connected: boolean; error?: string }> {
    return new Promise((resolve) => {
      const session = snmp.createSession(ipAddress, 'public', {
        port: 161,
        retries: 1,
        timeout: 3000,
        version: snmp.Version1
      });

      session.get(['1.3.6.1.2.1.1.1.0'], (error, varbinds) => {
        session.close();
        
        if (error) {
          resolve({ connected: false, error: `SNMP error: ${error}` });
        } else {
          resolve({ connected: true });
        }
      });
    });
  }

  private async testUSBConnectivity(printer: PrinterInfo): Promise<{ connected: boolean; error?: string }> {
    // For USB printers, we assume they're connected if discovered
    // Real implementation would verify USB communication
    return { connected: true };
  }
}