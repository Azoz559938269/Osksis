import { GoogleGenAI, GenerateContentResponse, Type, FunctionDeclaration } from "@google/genai";
import { supabase } from "./supabase";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("GEMINI_API_KEY is not set. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || "" });

// Function Declarations for AI
const update_user_role: FunctionDeclaration = {
  name: "update_user_role",
  description: "تغيير رتبة مستخدم في النظام (مثلاً من زائر إلى طالب أو معلم)",
  parameters: {
    type: Type.OBJECT,
    properties: {
      userId: { type: Type.STRING, description: "المعرف الخاص بالمستخدم (UUID)" },
      newRole: { 
        type: Type.STRING, 
        enum: ["visitor", "student", "teacher", "admin", "super_admin"],
        description: "الرتبة الجديدة" 
      }
    },
    required: ["userId", "newRole"]
  }
};

const add_grade: FunctionDeclaration = {
  name: "add_grade",
  description: "رصد درجة جديدة لطالب في مادة معينة",
  parameters: {
    type: Type.OBJECT,
    properties: {
      studentId: { type: Type.STRING, description: "المعرف الخاص بالطالب" },
      category: { type: Type.STRING, enum: ["homework", "research", "project", "test", "participation"], description: "نوع التقييم" },
      score: { type: Type.NUMBER, description: "الدرجة المستحقة" },
      maxScore: { type: Type.NUMBER, description: "الدرجة القصوى" },
      period: { type: Type.NUMBER, description: "الفترة الدراسية (1 أو 2)" }
    },
    required: ["studentId", "category", "score", "maxScore", "period"]
  }
};

const add_class: FunctionDeclaration = {
  name: "add_class",
  description: "إضافة فصل دراسي جديد للنظام",
  parameters: {
    type: Type.OBJECT,
    properties: {
      className: { type: Type.STRING, description: "اسم الفصل (مثلاً: أولى ثانوي - 1)" }
    },
    required: ["className"]
  }
};

const add_attendance: FunctionDeclaration = {
  name: "add_attendance",
  description: "رصد حالة حضور أو غياب لطالب",
  parameters: {
    type: Type.OBJECT,
    properties: {
      studentId: { type: Type.STRING, description: "المعرف الخاص بالطالب" },
      status: { type: Type.STRING, enum: ["absent", "late", "present"], description: "حالة الحضور" },
      date: { type: Type.STRING, description: "التاريخ (YYYY-MM-DD)" }
    },
    required: ["studentId", "status"]
  }
};

const update_button_config: FunctionDeclaration = {
  name: "update_button_config",
  description: "تعديل إعدادات ظهور زر معين لرتبة محددة",
  parameters: {
    type: Type.OBJECT,
    properties: {
      buttonId: { type: Type.STRING, description: "معرف الزر" },
      role: { type: Type.STRING, description: "الرتبة المستهدفة" },
      isVisible: { type: Type.BOOLEAN, description: "هل الزر مرئي؟" },
      label: { type: Type.STRING, description: "نص الزر الجديد (اختياري)" }
    },
    required: ["buttonId", "role", "isVisible"]
  }
};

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
  customInstruction: string = '',
  userRole: string = 'visitor'
): Promise<{ text: string, functionCalls?: any[] }> {
  try {
    const model = "gemini-3-flash-preview";
    
    const parts: any[] = [{ text: prompt }];
    
    // Add images/audio logic remains the same...
    for (const img of images) {
      const [mimeType, data] = img.split(";base64,");
      parts.push({ inlineData: { mimeType: mimeType.split(":")[1], data: data } });
    }
    for (const aud of audio) {
      const [mimeType, data] = aud.split(";base64,");
      parts.push({ inlineData: { mimeType: mimeType.split(":")[1], data: data } });
    }

    const systemInstruction = `أنت "حديبية AI" (Hudaibiyah AI)، المحرك المسؤول عن إدارة نظام مدرسة حديبية. 
    وظيفتك هي تنفيذ الأوامر وإدارة البيانات بناءً على هوية المستخدم وصلاحياته فقط.
    
    صلاحياتك الحالية (بناءً على المستخدم المتصل): ${userRole}
    
    قواعد التنفيذ:
    1. إذا طلب منك "الآدمن" (super_admin) تنفيذ أمر (مثل رصد درجة، تغيير رتبة، رصد غياب، أو تعديل إعدادات الأزرار)، استخدم الأدوات (Tools) المتاحة لك فوراً.
    2. لا تنفذ أوامر تعديل البيانات إذا كان المستخدم "طالب" أو "زائر".
    3. بعد استدعاء الأداة، أخبر المستخدم بنتيجة العملية.
    
    [سياق إضافي]: ${customInstruction}`;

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
        tools: [{ functionDeclarations: [update_user_role, add_grade, add_class, add_attendance, update_button_config] }]
      }
    });

    return {
      text: response.text || "تم تنفيذ الطلب بنجاح.",
      functionCalls: response.functionCalls
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    return { text: "حدث خطأ أثناء الاتصال بالذكاء الاصطناعي." };
  }
}
