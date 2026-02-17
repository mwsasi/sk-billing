
import { GoogleGenAI } from "@google/genai";
import { Product, Invoice } from "../types";

export class GeminiService {
  async getInventoryInsights(products: Product[], invoices: Invoice[]) {
    // Initialize with named apiKey parameter from process.env.API_KEY
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const context = `
      Product List: ${JSON.stringify(products.map(p => ({ name: p.name, sku: p.sku, stock: p.stockLevels })))}
      Recent Sales: ${JSON.stringify(invoices.map(i => ({ customer: i.customerName, amount: i.totalAmount, date: i.date })))}
    `;

    try {
      // Switched to 'gemini-3-flash-preview' as it has significantly higher rate limits 
      // and a more generous free tier, helping resolve the 429 Resource Exhausted error.
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this inventory and sales data. Suggest 3 priority restocking actions and one sales trend insight. Keep it brief and professional. ${context}`,
        config: {
          systemInstruction: "You are a world-class inventory analyst. Provide concise, high-impact business insights.",
          // Flash models handle thinking efficiently. We keep a balanced budget.
          thinkingConfig: { thinkingBudget: 12288 } 
        }
      });
      
      return response.text || "No insights available.";
    } catch (error: any) {
      console.error("Gemini Error:", error);
      
      // Improved error detection for quota limits
      const errorString = typeof error === 'string' ? error : JSON.stringify(error);
      const errorMsg = (error.message || errorString || "").toLowerCase();
      
      if (
        errorMsg.includes('429') || 
        errorMsg.includes('quota') || 
        errorMsg.includes('rate limit') || 
        errorMsg.includes('resource_exhausted')
      ) {
        return "AI_ERROR_QUOTA";
      }
      
      return "Unable to generate insights at this moment.";
    }
  }
}

export const geminiService = new GeminiService();
