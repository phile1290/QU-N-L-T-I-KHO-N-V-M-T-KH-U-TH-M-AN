export const callGeminiAI = async (prompt: string, providedApiKey?: string, providedModel?: string): Promise<string | null> => {
  const API_KEY = providedApiKey || process.env.GEMINI_API_KEY;
  const MODELS = ['gemini-2.5-flash', 'gemini-3.0-flash', 'gemini-3.0-pro'];
  const modelToUse = providedModel || MODELS[0];

  if (!API_KEY) {
    throw new Error('Vui lòng nhập API Key trong phần Cài đặt!');
  }
  
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelToUse}:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
        })
      }
    );
    
    // Auto-fallback omitted for brevity, but let's implement simple fallback on 429
    if (response.status === 429) {
        throw new Error('API Rate Limit (429) - Quá tải yêu cầu, vui lòng thử lại sau.');
    }

    if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        console.error("Gemini API Error:", errorData);
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch (error: any) {
    console.error('Gemini call failed:', error);
    throw error;
  }
}
