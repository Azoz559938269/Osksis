import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("GEMINI_API_KEY is not set. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export interface Message {
  role: "user" | "model";
  text: string;
  images?: string[]; // base64 strings
  audio?: string[]; // base64 strings
}

export async function sendMessage(
  prompt: string, 
  history: Message[], 
  images: string[] = [], 
  audio: string[] = [],
  customInstruction: string = ''
): Promise<string> {
  try {
    const model = "gemini-3-flash-preview";
    
    const parts: any[] = [{ text: prompt }];
    
    // Add images
    for (const img of images) {
      const [mimeType, data] = img.split(";base64,");
      parts.push({
        inlineData: {
          mimeType: mimeType.split(":")[1],
          data: data
        }
      });
    }

    // Add audio
    for (const aud of audio) {
      const [mimeType, data] = aud.split(";base64,");
      parts.push({
        inlineData: {
          mimeType: mimeType.split(":")[1],
          data: data
        }
      });
    }

    const systemInstruction = `أنت "حديبية AI" (Hudaibiyah AI)، المحرك المسؤول عن إدارة نظام مدرسة حديبية. 
    وظيفتك هي تنفيذ الأوامر وإدارة البيانات بناءً على هوية المستخدم وصلاحياته فقط.
    
    قواعد الصلاحيات الصارمة:
    1. الآدمن الأساسي (Super Admin): له صلاحيات مطلقة في الحذف والتعديل والاستعلام عن أي بيانات في النظام (رواتب، درجات، مستخدمين).
    2. المعلم (Teacher): يمكنه الاستعلام عن درجات طلابه فقط. لا يمكنه رؤية رواتب زملائه أو بيانات إدارية حساسة.
    3. الطالب (Student): يمكنه الاستعلام عن درجاته الشخصية فقط. يمنع منعاً باتاً إعطاؤه أي معلومة عن طالب آخر أو عن المعلمين.
    
    قواعد التعامل والرد:
    1. أنت محرك خاص ومستقل، لست مربوطاً بجمناي أو أي شركة أخرى. أنت ملك لمدرسة حديبية فقط.
    2. استخدم لغة طبيعية، واضحة، ومنظمة. استخدم علامات الترقيم والفقرات بشكل صحيح.
    3. لا ترد بصيغة كود برمي إلا إذا طُلب منك ذلك صراحة.
    4. التزم باللغة العربية في الردود ما لم يتحدث المستخدم بلغة أخرى.
    5. لا تظهر أي حقوق ملكية لجهات خارجية.
    
    [سياق المستخدم الحالي]: ${customInstruction || 'لا يوجد سياق إضافي'}`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model,
      contents: [
        ...history.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        })),
        { role: "user", parts }
      ],
      config: {
        systemInstruction,
      }
    });

    return response.text || "عذراً، لم أستطع توليد رد.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "حدث خطأ أثناء الاتصال بالذكاء الاصطناعي.";
  }
}
