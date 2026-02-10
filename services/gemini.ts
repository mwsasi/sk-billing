
import { GoogleGenAI } from "@google/genai";
import { Product, Invoice } from "../types";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async getInventoryInsights(products: Product[], invoices: Invoice[]) {
    const context = `
      Product List: ${JSON.stringify(products.map(p => ({ name: p.name, sku: p.sku, stock: p.stockLevels })))}
      Recent Sales: ${JSON.stringify(invoices.map(i => ({ customer: i.customerName, amount: i.totalAmount, date: i.date })))}
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this inventory and sales data. Suggest 3 priority restocking actions and one sales trend insight. Keep it brief and professional. ${context}`,
      });
      return response.text;
    } catch (error) {
      console.error("Gemini Error:", error);
      return "Unable to generate insights at this moment.";
    }
  }
}

export const geminiService = new GeminiService();
