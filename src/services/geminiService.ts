import { GoogleGenAI, Type } from "@google/genai";
import { AssetType, NewsEvent, Language } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateNewsEvent(day: number, language: Language = 'EN'): Promise<NewsEvent> {
  try {
    const languageNames: Record<Language, string> = {
      EN: "English",
      TH: "Thai",
      JP: "Japanese"
    };

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a market news event for a high-stakes investment simulator where 1 turn = 1 YEAR.
      The current year count is ${day}. The output must be in ${languageNames[language]}.
      
      THEMES: Ground the news in reality. Use:
      - Global Geopolitics (Election results, trade wars, sanctions, diplomatic breakthroughs)
      - Monetary Policy (Interest rate decisions, central bank maneuvers)
      - Technological Shifts (AI singularity, fusion energy, deep-sea mining)
      - Social Trends (Aging population impacts on healthcare, retail shifts to VR)
      
      The event should affect one or more of these assets: TECH, FINANCE, HEALTH, ENERGY, RETAIL, UTILITIES, INDUSTRIALS, CRYPTO, GOLD, OIL, REAL_ESTATE.
      
      Nuance:
      - impactMagnitude: a multiplier (e.g. 1.2 for +20%, 0.8 for -20%)
      - volatilityImpact: float (e.g. +0.02)
      - trendImpact: float (e.g. +0.005)
      
      LIFE EVENTS (20% chance): Occasionally generate a personal life event.
      - "Inheritance from distant relative", "Tax audit penalty", "Investment in a friend's startup failed", "Home renovation cost overrun".
      - For life events: affectedAssets: [], isLifeEvent: true, cashImpact: positive or negative number.
      
      UNEXPECTED FUN EVENTS (10% chance):
      - "Found a rare vintage comic in the attic", "Identity theft scare (recoverable)", "Won a small local business award".`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            impactType: { 
              type: Type.STRING, 
              enum: ["POSITIVE", "NEGATIVE", "NEUTRAL"] 
            },
            affectedAssets: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            impactMagnitude: { 
              type: Type.NUMBER,
              description: "A multiplier between 0.8 and 1.2. 1.1 is 10% increase."
            },
            volatilityImpact: {
              type: Type.NUMBER,
              description: "Float to add to current volatility. Example: 0.01"
            },
            trendImpact: {
              type: Type.NUMBER,
              description: "Float to add to base trend. Example: 0.005"
            },
            cashImpact: {
              type: Type.NUMBER,
              description: "Immediate cash change if life event. Positive for gains, negative for losses."
            },
            isLifeEvent: {
              type: Type.BOOLEAN,
              description: "True if this is a personal life event instead of market news."
            },
            educationalInsight: { type: Type.STRING }
          },
          required: ["title", "content", "impactType", "affectedAssets", "impactMagnitude", "educationalInsight"]
        },
      },
    });

    const newsData = JSON.parse(response.text || "{}");
    
    // Validate affected assets
    const affectedAssets = (newsData.affectedAssets || []).filter((a: string) => 
      Object.keys(AssetType).includes(a)
    ) as AssetType[];

    return {
      id: Math.random().toString(36).substr(2, 9),
      day,
      title: newsData.title || "Market Stability Continues",
      content: newsData.content || "The market remains steady today with no major movements.",
      impactType: newsData.impactType || "NEUTRAL",
      affectedAssets: affectedAssets.length > 0 ? affectedAssets : [AssetType.TECH],
      impactMagnitude: newsData.impactMagnitude || 1.0,
      volatilityImpact: newsData.volatilityImpact || 0,
      trendImpact: newsData.trendImpact || 0,
      cashImpact: newsData.cashImpact || 0,
      isLifeEvent: !!newsData.isLifeEvent,
      educationalInsight: newsData.educationalInsight || "Consistent markets are often a sign of economic equilibrium."
    };
  } catch (error) {
    console.error("Failed to generate AI news:", error);
    // Fallback news
    return {
      id: "fallback",
      day,
      title: "Market Report",
      content: "Trading volumes are normal today.",
      impactType: "NEUTRAL",
      affectedAssets: [AssetType.TECH],
      impactMagnitude: 1.002,
      volatilityImpact: 0,
      trendImpact: 0,
      educationalInsight: "Normal trading days are common."
    };
  }
}
