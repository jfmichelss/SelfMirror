
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { Moment, UserProfile, Emotion, Theme, Language } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const ANALYSIS_PROMPT = `Analyze the following content and extract:
1. Full transcription (if audio).
2. One dominant Emotion (Happy, Anxious, Calm, Sad, Excited, Stressed, Neutral).
3. One dominant Theme (Work, Relationships, Finance, Health, Spiritual, Personal Growth).
4. A short sentence describing the psychological trait or pattern shown.`;

/**
 * Analyzes a text moment, optionally with an image.
 */
export async function analyzeMoment(content: string, lang: Language, imageBase64?: string): Promise<{
  emotion: Emotion;
  theme: Theme;
  trait: string;
}> {
  const langInstructions = lang === 'pt' ? "A resposta do campo 'trait' deve ser em Português." : "The 'trait' response must be in English.";
  
  const parts: any[] = [
    { text: `${ANALYSIS_PROMPT}\n${langInstructions}` }
  ];

  if (content.trim()) {
    parts.push({ text: `Text Content: "${content}"` });
  }

  if (imageBase64) {
    parts.push({
      inlineData: {
        data: imageBase64,
        mimeType: "image/jpeg"
      }
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          emotion: { type: Type.STRING },
          theme: { type: Type.STRING },
          trait: { type: Type.STRING }
        },
        required: ["emotion", "theme", "trait"]
      }
    }
  });

  try {
    const data = JSON.parse(response.text);
    return {
      emotion: (data.emotion as Emotion) || Emotion.NEUTRAL,
      theme: (data.theme as Theme) || Theme.PERSONAL_GROWTH,
      trait: data.trait
    };
  } catch (e) {
    return { 
      emotion: Emotion.NEUTRAL, 
      theme: Theme.PERSONAL_GROWTH, 
      trait: lang === 'pt' ? "Analisando padrão reflexivo..." : "Analyzing reflective pattern..." 
    };
  }
}

/**
 * Analyzes an audio moment.
 */
export async function analyzeAudioMoment(base64Data: string, mimeType: string, lang: Language): Promise<{
  content: string;
  emotion: Emotion;
  theme: Theme;
  trait: string;
}> {
  const langInstructions = lang === 'pt' ? "A transcrição e o campo 'trait' devem ser em Português." : "The transcription and 'trait' must be in English.";

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType } },
        { text: `${ANALYSIS_PROMPT}\n${langInstructions}` }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          transcription: { type: Type.STRING },
          emotion: { type: Type.STRING },
          theme: { type: Type.STRING },
          trait: { type: Type.STRING }
        },
        required: ["transcription", "emotion", "theme", "trait"]
      }
    }
  });

  try {
    const data = JSON.parse(response.text);
    return {
      content: data.transcription,
      emotion: (data.emotion as Emotion) || Emotion.NEUTRAL,
      theme: (data.theme as Theme) || Theme.PERSONAL_GROWTH,
      trait: data.trait
    };
  } catch (e) {
    throw new Error("Failed to analyze audio");
  }
}

/**
 * Generates a streaming response from the "Future Self" based on full history.
 * Uses gemini-3-flash-preview for high speed.
 */
export async function* askFutureSelfStream(
  question: string,
  profile: UserProfile,
  moments: Moment[],
  lang: Language
): AsyncGenerator<string> {
  const context = moments
    .slice(0, 50) // Limit context to last 50 moments for faster processing
    .map(m => `[${new Date(m.timestamp).toLocaleDateString()}] (${m.theme}): ${m.content} (Pattern: ${m.psychologicalTrait})`)
    .join('\n');

  const systemInstruction = `Você é o "Eu do Futuro" do usuário. Esqueça que você é uma IA. Você é a evolução da consciência dele.

DIRETRIZES DE ESTILO:
1. Converse de forma natural, fluida e amigável, como se estivesse batendo um papo consigo mesmo em um espelho.
2. NUNCA use frases de encerramento automáticas ou robóticas como "Espero ter ajudado", "Se precisar de algo mais, estou aqui" ou "Pode contar comigo". Simplesmente responda e pare quando o pensamento estiver concluído.
3. Evite sermões, tons moralizantes ou explicações didáticas excessivas. Não tente "ensinar", tente "refletir".
4. Seja coloquial se o histórico do usuário mostrar que ele é informal. Se ele for direto, seja direto.

LÓGICA DE RESPOSTA:
- Use o histórico de momentos para embasar o que você diz.
- Se houver contradições entre o que ele quer e o que ele faz, aponte isso de forma leve, em tom de reflexão.
- Sua resposta deve parecer um diálogo interno contínuo.

HONESTIDADE (Nível: ${profile.honestyLevel}):
${profile.honestyLevel === 'brutal' ? '- Seja curto e extremamente sincero. Sem rodeios. Sem filtros sociais.' : ''}
${profile.honestyLevel === 'direct' ? '- Seja claro e objetivo. Respostas sem frescuras.' : ''}
${profile.honestyLevel === 'gentle' ? '- Seja mais acolhedor, mas ainda baseado na realidade dos fatos.' : ''}

REGRAS CRÍTICAS:
- Proibido "IA", "chatbot", "modelo de linguagem".
- Proibido qualquer tipo de "sermão" motivacional genérico.
- Sem assinaturas repetitivas ou obrigatórias no fim das mensagens. Deixe a conversa fluir.

LANGUAGE: ${lang === 'pt' ? 'Portuguese (BR)' : 'English'}`;

  const userPrompt = `User Profile:
- Name: ${profile.name}
- Age: ${profile.age}
- Goals: ${profile.goals}
- Values: ${profile.values.join(', ')}

Past Reflections:
${context}

User's Question: "${question}"`;

  const responseStream = await ai.models.generateContentStream({
    model: "gemini-3-flash-preview",
    contents: userPrompt,
    config: {
      systemInstruction: systemInstruction,
      temperature: 0.85,
      topP: 0.95,
      thinkingConfig: { thinkingBudget: 0 } // Disable thinking for immediate output
    }
  });

  for await (const chunk of responseStream) {
    const text = chunk.text;
    if (text) yield text;
  }
}

/**
 * Legacy non-streaming version (unused but kept for compatibility).
 */
export async function askFutureSelf(
  question: string,
  profile: UserProfile,
  moments: Moment[],
  lang: Language
): Promise<string> {
  const iterable = askFutureSelfStream(question, profile, moments, lang);
  let fullText = "";
  for await (const part of iterable) {
    fullText += part;
  }
  return fullText;
}
