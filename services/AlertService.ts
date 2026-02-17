
import { Branch, Product, Invoice } from '../types';

export type AlertCategory = 'Low Stock' | 'Large Order' | 'Overdue Payment' | 'System';

export interface AppAlert {
  id: string;
  category: AlertCategory;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  priority: 'low' | 'medium' | 'high';
}

// 1 Hour in milliseconds - Maximum frequency for the same alert type/item
const RATE_LIMIT_INTERVAL = 1000 * 60 * 60; 

class AlertService {
  private readonly STORAGE_KEY = 'sk_erp_alerts';
  private readonly LIMITER_KEY = 'sk_erp_alert_limits';

  getAlerts(): AppAlert[] {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  }

  private getRateLimits(): Record<string, number> {
    const saved = localStorage.getItem(this.LIMITER_KEY);
    return saved ? JSON.parse(saved) : {};
  }

  private saveAlert(alert: AppAlert) {
    const alerts = this.getAlerts();
    const updated = [alert, ...alerts].slice(0, 50); // Keep last 50
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updated));
    
    // Dispatch custom event for UI updates
    window.dispatchEvent(new CustomEvent('sk-alert-triggered', { detail: alert }));
  }

  /**
   * Checks if an email for this specific key has been sent recently.
   */
  private shouldThrottle(key: string): boolean {
    const limits = this.getRateLimits();
    const lastSent = limits[key] || 0;
    const now = Date.now();
    
    if (now - lastSent < RATE_LIMIT_INTERVAL) {
      return true;
    }

    // Update the limit timestamp
    limits[key] = now;
    localStorage.setItem(this.LIMITER_KEY, JSON.stringify(limits));
    return false;
  }

  /**
   * Simulates sending an email via a service like SendGrid or Nodemailer.
   */
  private async triggerEmailRelay(subject: string, body: string, throttleKey: string, recipient: string = 'admin@sk-erp.com') {
    if (this.shouldThrottle(throttleKey)) {
      console.log(`🔕 [Email Suppressed] Rate limit active for: ${throttleKey}`);
      return false;
    }

    console.group(`📧 [Email Alert Dispatched] to ${recipient}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${body}`);
    console.groupEnd();

    // Placeholder for actual API call (SendGrid/Nodemailer)
    return true;
  }

  async notifyLowStock(product: Product, branch: Branch, currentStock: number) {
    const title = `⚠️ Low Stock Alert: ${product.name}`;
    const message = `${product.name} (SKU: ${product.sku}) has reached ${currentStock} units at ${branch}. Threshold is ${product.lowStockThreshold}.`;
    
    // Key unique to the product SKU and Branch to avoid spamming for the same item/location
    const throttleKey = `low-stock-${product.sku}-${branch}`;

    const alert: AppAlert = {
      id: `alert-${Date.now()}`,
      category: 'Low Stock',
      title,
      message,
      timestamp: new Date().toISOString(),
      isRead: false,
      priority: 'high'
    };

    this.saveAlert(alert);
    await this.triggerEmailRelay(title, message, throttleKey);
  }

  async notifyLargeOrder(orderId: string, supplier: string, amount: number) {
    const title = `💰 Large Purchase Order Generated: ${orderId}`;
    const message = `A large order for $${amount.toLocaleString()} has been generated for ${supplier}. Executive review may be required.`;
    
    const throttleKey = `large-order-${orderId}`;

    const alert: AppAlert = {
      id: `alert-${Date.now()}`,
      category: 'Large Order',
      title,
      message,
      timestamp: new Date().toISOString(),
      isRead: false,
      priority: 'medium'
    };

    this.saveAlert(alert);
    await this.triggerEmailRelay(title, message, throttleKey);
  }

  async notifyOverduePayment(invoice: Invoice) {
    const title = `🚨 Overdue Payment: ${invoice.id}`;
    const message = `Invoice ${invoice.id} for ${invoice.customerName} (Total: $${invoice.totalAmount.toLocaleString()}) was due on ${invoice.dueDate} and remains unpaid.`;
    
    // Ensure we don't send an email every time the dashboard loads
    const throttleKey = `overdue-${invoice.id}`;

    const alert: AppAlert = {
      id: `alert-${Date.now()}`,
      category: 'Overdue Payment',
      title,
      message,
      timestamp: new Date().toISOString(),
      isRead: false,
      priority: 'high'
    };

    this.saveAlert(alert);
    await this.triggerEmailRelay(title, message, throttleKey);
  }

  markAsRead(id: string) {
    const alerts = this.getAlerts().map(a => a.id === id ? { ...a, isRead: true } : a);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(alerts));
    window.dispatchEvent(new CustomEvent('sk-alerts-updated'));
  }

  clearAll() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify([]));
    localStorage.removeItem(this.LIMITER_KEY); // Clear rate limits too
    window.dispatchEvent(new CustomEvent('sk-alerts-updated'));
  }
}

export const alertService = new AlertService();
