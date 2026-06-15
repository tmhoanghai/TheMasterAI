
import { TheMasterCore } from "@/lib/shadowBrain";
import { GeminiClient, getSystemPrompt } from "@/lib/geminiClient";
import { AIMode, Language, Message, Attachment, GroundingSource } from "@/types";
import { GenerateContentResponse } from "@google/genai";

export const brain = new TheMasterCore();
const client = new GeminiClient();

export function clearChatMemory() {
  brain.clear();
}

export function getMemoryData() {
  return {
    nodes: brain.getMemoryNodes(),
    stats: brain.getContext().memoryStats
  };
}

export function deleteMemoryNode(id: string) {
  brain.deleteNode(id);
}

export function tagMemoryNode(id: string, tag: string) {
  brain.tagNode(id, tag);
}

export async function* sendMessageStream(
  message: string,
  history: Message[],
  mode: AIMode,
  language: Language,
  attachments: Attachment[] = [],
  signal?: AbortSignal,
  isEcoMode: boolean = false,
  model: string = 'gemini-3-flash-preview',
  isApiOnline: boolean = true
) {
  brain.addMessage("user", message);
  const context = brain.getContext();

  // --- COGNITIVE GROUNDING (Update 4.5: Context Injection) ---
  const localMatch = brain.findHighlyRelevantMatch(message);
  let enhancedContext = context.summary;
  let isUsingLocal = false;
  let currentIQ = brain.getCognitiveLevel();
  if (localMatch && localMatch.score > 0.6) {
    isUsingLocal = true;
    enhancedContext += `\n[DỮ LIỆU QUAN TRỌNG TỪ BỘ NHỚ CỤC BỘ]: "${localMatch.content}"\n(Hãy ưu tiên sử dụng thông tin này để TRẢ LỜI NGƯỜI DÙNG. Tuyệt đối biến tấu văn phong, không copy nguyên bản).`;
  }

  // --- MASTER OFFLOW: PRIMARY RETRIEVAL (Update 16.5: Hybrid Logic) ---
  const isValidOffline = (!isApiOnline || (localMatch && localMatch.score >= 5000));
  const isCodeMissingBlock = localMatch?.content.includes('code') && !localMatch?.content.includes('```');
  
  if (isValidOffline && localMatch && !isCodeMissingBlock && attachments.length === 0) {
    const logs = [
      { message: !isApiOnline ? `[SYSTEM: OFFLINE_MODE] Gemini API is currently disabled.` : `[MASTER-RETRIEVAL] High confidence exact match found.`, type: 'system' },
      { message: `Nguồn: TheMaster Core | Method: ${localMatch.method?.toUpperCase() || 'CORE'}`, type: 'neural' }
    ];

    if (localMatch.score > 2000) {
      logs.push({ message: `KEYWORD ANCHOR: Detected high-value topic connection.`, type: 'info' } as any);
    }
    
    yield { text: localMatch.content, isUsedLocal: true, terminalLogs: logs as any };
    
    brain.addMessage("assistant", localMatch.content);
    
    yield { 
      text: "", 
      isLearned: false, 
      isUsedLocal: true, 
      terminalLogs: [] 
    };
    return;
  }

  const systemInstruction = getSystemPrompt(mode, language, context.profile, enhancedContext, isEcoMode, currentIQ);

  const userParts: any[] = [{ text: message }];
  attachments.forEach(att => {
    if (att.type === 'image') {
      userParts.push({ inlineData: { mimeType: att.mimeType, data: att.data } });
    } else {
      userParts[0].text += `\n\n[File Attachment: ${att.name}]`;
    }
  });

  // Context Pruning: 
  const historyLimit = isEcoMode ? -4 : -20;
  const prunedRecent = context.recent.slice(historyLimit);

  const contents = prunedRecent.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  contents.push({
    role: 'user',
    parts: userParts
  });

  let fullAssistantResponse = "";
  const logs: any[] = [];
  try {
    const config: any = { 
      systemInstruction,
      tools: mode === AIMode.RESEARCH ? [{ googleSearch: {} }] : []
    };
    
    const stream = client.generateStream(contents, config, mode, signal, model);

    for await (const chunk of stream) {
      if (signal?.aborted) break;
      
      const { text, thought, sources } = chunk;
      fullAssistantResponse += text;

      yield { 
        text, 
        thought, 
        sources,
        terminalLogs: [] 
      };
    }

    logs.length = 0; 
    if (isUsingLocal && localMatch) {
      logs.push({ message: `[TRUY XUẤT THÀNH CÔNG] Dữ liệu từ TheMaster Core (Score: ${Math.round(localMatch.score)})`, type: 'system' });
      if (localMatch.score > 1000) logs.push({ message: `TOPIC DETECTED: Importance Level ${localMatch.isCritical ? 'CRITICAL' : 'HIGH'}`, type: 'neural' });
      logs.push({ message: `Chiến lược Metamorphosis v2.0 hoạt động...`, type: 'logic' });
      logs.push({ message: `Phương pháp: ${localMatch.method?.toUpperCase() || 'VECTOR'}`, type: 'neural' });
    } else {
      logs.push({ message: `[SOURCE: CLOUD_API] Data stream via TheMaster.`, type: 'info' });
    }

    brain.addMessage("assistant", fullAssistantResponse);
    const wasLearned = brain.learnFromAssistant(fullAssistantResponse, message);
    
    if (wasLearned) {
      logs.push({ message: `[ĐÃ HỌC XONG] Tri thức mới đã được bóc tách và nạp vào neuron. Chỉ số IQ đã tăng.`, type: 'logic' });
    }

    yield { 
      text: "", 
      isLearned: wasLearned,
      isUsedLocal: isUsingLocal,
      terminalLogs: logs
    };

  } catch (error: any) {
    if (error.message?.includes('quota') || error.status === 'RESOURCE_EXHAUSTED' || error.code === 429) {
      logs.push({ message: `[QUOTA EXCEEDED] Switching to Neural Fallback...`, type: 'warn' } as any);
      const localMatch = brain.findHighlyRelevantMatch(message);
      const fallbackText = localMatch 
        ? `[THEMASTER LLM v3.0]\n\n${localMatch.content}\n\n*(Thông tin này được truy xuất từ bộ não cục bộ vì API đang quá tải - Quota Exceeded).*`
        : brain.generateLocalFallback(message);
         
      yield { text: fallbackText, terminalLogs: logs as any };
      return;
    }
    
    if (error.message?.includes('fetch') || error.name === 'TypeError') {
      const localMatch = brain.findHighlyRelevantMatch(message);
      const connectivityFallback = localMatch 
        ? `[NETWORK OFFLINE]\n\n${localMatch.content}\n\n*(Mất kết nối API. Đã truy xuất thành công từ bộ nhớ đệm).*`
        : `[THEMASTER CRITICAL] Không thể kết nối tới Cloud API. Vui lòng kiểm tra internet.`;
      yield { text: connectivityFallback, terminalLogs: [{ message: "ERR_CONNECTION_FAILED: API unreachable.", type: 'error' }] as any };
      return;
    }

    console.error("TheMaster Core Fatal Error:", error);
    throw error;
  }
}

/**
 * Sends a message stream to the AI and processes memory updates.
 * 
 * @example
 * // Basic Chat
 * for await (const chunk of sendMessageStream("Hello", [], AIMode.CHAT, Language.VIETNAMESE)) {
 *   console.log(chunk.text);
 * }
 * 
 * @example
 * // Research mode with English output
 * for await (const chunk of sendMessageStream("Analyze this", [], AIMode.RESEARCH, Language.ENGLISH)) {
 *   if (chunk.sources) console.log(chunk.sources);
 * }
 * 
 * @example 
 * // Programming aid
 * for await (const chunk of sendMessageStream("Write a python script", [], AIMode.CODE, Language.ENGLISH)) {
 *   // Response will contain syntax-highlighted code blocks
 * }
 */
export async function translateMessage(content: string, targetLanguage: Language): Promise<string> {
  const systemInstruction = "TheMaster Translation Core. Precise. Professional.";
  const contents = [{
    role: 'user',
    parts: [{ text: `Translate following content to ${targetLanguage}. Maintain technical formatting:\n\n${content}` }]
  }];

  try {
    const response = await client.generateResponse(contents, { systemInstruction }, AIMode.FAST);
    return response.text || content;
  } catch {
    return content;
  }
}
