import * as usb from 'usb';
import { PrinterInfo, DiscoveryResult } from '../types';
import { Logger } from '../logger';

export class USBDiscovery {
  private logger: Logger;

  // USB printer class codes
  private readonly PRINTER_CLASS = 7; // USB Printer Class
  private readonly PRINTER_SUBCLASS = 1; // Printer subclass

  // Known printer vendor IDs
  private readonly VENDOR_IDS: { [key: number]: string } = {
    0x03F0: 'HP',
    0x04A9: 'Canon',
    0x04B8: 'Epson',
    0x04F9: 'Brother',
    0x05CA: 'Ricoh',
    0x043D: 'Lexmark',
    0x0924: 'Xerox',
    0x04E8: 'Samsung',
    0x1504: 'Konica Minolta',
    0x0482: 'Kyocera'
  };

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async discoverPrinters(): Promise<DiscoveryResult> {
    const startTime = Date.now();
    const printers: PrinterInfo[] = [];
    const errors: string[] = [];

    this.logger.info('Starting USB printer discovery');

    try {
      // Get list of USB devices
      const devices = usb.getDeviceList();
      this.logger.debug('Found USB devices', { count: devices.length });

      for (const device of devices) {
        try {
          const printerInfo = await this.checkUSBDevice(device);
          if (printerInfo) {
            printers.push(printerInfo);
            this.logger.info('Found USB printer', { 
              name: printerInfo.name,
              manufacturer: printerInfo.manufacturer 
            });
          }
        } catch (error) {
          errors.push(`Error checking USB device: ${error}`);
          this.logger.debug('Error checking USB device', { error });
        }
      }

      const discoveryTime = Date.now() - startTime;
      this.logger.info('USB discovery completed', { 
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
      this.logger.error('USB discovery failed', error);
      
      return {
        printers,
        errors: [...errors, `USB discovery failed: ${error}`],
        discoveryTime
      };
    }
  }

  private async checkUSBDevice(device: usb.Device): Promise<PrinterInfo | null> {
    const descriptor = device.deviceDescriptor;
    
    // Check if device is a printer by vendor ID
    const manufacturer = this.VENDOR_IDS[descriptor.idVendor];
    if (!manufacturer) {
      // Also check by device class
      if (descriptor.bDeviceClass !== this.PRINTER_CLASS) {
        return null;
      }
    }

    try {
      // Try to open device to get more information
      device.open();
      
      const productName = await this.getStringDescriptor(device, descriptor.iProduct);
      const manufacturerName = await this.getStringDescriptor(device, descriptor.iManufacturer);
      const serialNumber = await this.getStringDescriptor(device, descriptor.iSerialNumber);

      device.close();

      // Create printer info
      const printerInfo: PrinterInfo = {
        name: productName || `USB Printer (${manufacturer || 'Unknown'})`,
        model: productName || undefined,
        connectionType: 'usb',
        status: 'online',
        manufacturer: manufacturerName || manufacturer || 'Unknown',
        serialNumber: serialNumber || undefined
      };

      return printerInfo;
    } catch (error) {
      this.logger.debug('Could not read USB device details', { 
        vendorId: descriptor.idVendor,
        productId: descriptor.idProduct,
        error 
      });

      // Even if we can't read details, if we know it's a printer by vendor, include it
      if (manufacturer) {
        return {
          name: `USB Printer (${manufacturer})`,
          connectionType: 'usb',
          status: 'online',
          manufacturer
        };
      }

      return null;
    }
  }

  private getStringDescriptor(device: usb.Device, index: number): Promise<string | undefined> {
    return new Promise((resolve) => {
      if (!index) {
        resolve(undefined);
        return;
      }

      try {
        device.getStringDescriptor(index, (error, data) => {
          if (error || !data) {
            resolve(undefined);
          } else {
            resolve(data.toString());
          }
        });
      } catch (error) {
        resolve(undefined);
      }
    });
  }

  // Additional method to check if USB access is available
  checkUSBAccess(): { available: boolean; error?: string } {
    try {
      // Try to get device list to check if USB access works
      usb.getDeviceList();
      return { available: true };
    } catch (error) {
      return { 
        available: false, 
        error: `USB access not available: ${error}` 
      };
    }
  }

  // Method to monitor USB device changes
  startUSBMonitoring(onDeviceAttached?: (device: usb.Device) => void, onDeviceDetached?: (device: usb.Device) => void): void {
    if (onDeviceAttached) {
      usb.on('attach', (device) => {
        this.logger.debug('USB device attached', { 
          vendorId: device.deviceDescriptor.idVendor,
          productId: device.deviceDescriptor.idProduct 
        });
        onDeviceAttached(device);
      });
    }

    if (onDeviceDetached) {
      usb.on('detach', (device) => {
        this.logger.debug('USB device detached', { 
          vendorId: device.deviceDescriptor.idVendor,
          productId: device.deviceDescriptor.idProduct 
        });
        onDeviceDetached(device);
      });
    }
  }

  stopUSBMonitoring(): void {
    usb.removeAllListeners('attach');
    usb.removeAllListeners('detach');
  }
}