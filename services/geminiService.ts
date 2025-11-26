import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || ''; // Ensure this is available in your build environment
const ai = new GoogleGenAI({ apiKey });

export async function generateEndGameMessage(score: number): Promise<string> {
  if (!apiKey) {
    return score > 20 ? "Wow! Amazing Punching Skills!" : "Good try! Give it another go!";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `The user just finished a game of "Punch Pals" (an AR Whack-A-Mole game with cute animals). 
      They scored ${score} points. 
      Generate a short, cute, one-sentence congratulatory or encouraging message. 
      If score is high (>30), be amazed. If low (<10), be supportive. 
      Use emojis.`,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Great Game! 🌟";
  }
}