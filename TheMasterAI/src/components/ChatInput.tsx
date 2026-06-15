import React, { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Send,
  Trash2,
  Paperclip,
  Mic,
  ChevronUp,
  Zap,
  Terminal,
  Eraser,
} from "lucide-react";
import { Theme, AIMode, Language, Attachment } from "../types";
import InputPreview from "./InputPreview";
import AudioVisualizer from "./AudioVisualizer";

interface ChatInputProps {
  input: string;
  suggestion: string;
  isThinking: boolean;
  isRecording: boolean;
  isFocused: boolean;
  theme: Theme;
  mode: AIMode;
  language: Language;
  attachments: Attachment[];
  modeStyles: any;
  mentionMenu: any;
  mentionIndex: number;
  magicChips: any[];
  typingParticles: any[];
  tiltStyle: any;
  chatMousePos: { x: number; y: number };
  wpm: number;
  isCyberpunkDeleting: boolean;
  isMatrixFading: boolean;
  isBlackHoleActive: boolean;
  isSucking: boolean;
  isExploding: boolean;
  onInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onInputKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onSend: (textOverride?: string) => void;
  onClear: () => void;
  onAttachClick: () => void;
  onToggleRecording: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onRemoveAttachment: (id: string) => void;
  onSuggestionClick: () => void;
  onMentionSelect: (username: string) => void;
  nukeConversation: () => void;
  chatBarRef: React.RefObject<HTMLDivElement>;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  replyTo: any;
  onCancelReply: () => void;
  onShowTools: () => void;
  isToolsMenuOpen: boolean;
  isEcoMode: boolean;
  onToggleEco: () => void;
  chargeProgress: number;
  startCharge: () => void;
  endCharge: () => void;
  onOpenPromptBuilder: () => void;
}

const ChatInput: React.FC<ChatInputProps> = ({
  input,
  suggestion,
  isThinking,
  isRecording,
  isFocused,
  theme,
  mode,
  attachments,
  modeStyles,
  mentionMenu,
  mentionIndex,
  magicChips,
  typingParticles,
  tiltStyle,
  chatMousePos,
  wpm,
  isCyberpunkDeleting,
  isMatrixFading,
  isBlackHoleActive,
  isSucking,
  isExploding,
  onInputChange,
  onInputKeyDown,
  onSend,
  onClear,
  onAttachClick,
  onToggleRecording,
  onFocus,
  onBlur,
  onRemoveAttachment,
  onSuggestionClick,
  onMentionSelect,
  nukeConversation,
  chatBarRef,
  textareaRef,
  replyTo,
  onCancelReply,
  onShowTools,
  isToolsMenuOpen,
  isEcoMode,
  onToggleEco,
  chargeProgress,
  startCharge,
  endCharge,
  onOpenPromptBuilder,
}) => {
  return (
    <div className="shrink-0 p-6 lg:p-10 relative z-20">
      <div className="max-w-4xl mx-auto">

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <AnimatePresence>
            {magicChips.map((chip, idx) => (
              <motion.button
                key={idx}
                initial={{ opacity: 0, scale: 0.8, x: -20 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.8, x: -20 }}
                onClick={chip.action}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all hover:border-white/20 whitespace-nowrap ${chip.color}`}
              >
                <Zap size={10} />
                {chip.label}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        <motion.div
          ref={chatBarRef}
          style={tiltStyle}
          animate={{
            scale: isFocused ? 1.015 : 1,
            boxShadow: isFocused
              ? theme === Theme.MATRIX
                ? "0 0 40px rgba(16, 185, 129, 0.35), inset 0 0 12px rgba(16, 185, 129, 0.15)"
                : theme === Theme.CYBERPUNK
                ? "0 0 40px rgba(240, 70, 250, 0.35), inset 0 0 12px rgba(240, 70, 250, 0.15)"
                : "0 0 40px rgba(59, 130, 246, 0.35), inset 0 0 12px rgba(59, 130, 246, 0.15)"
              : "0 10px 40px rgba(0,0,0,0.3)",
          }}
          transition={{ type: "spring", stiffness: 350, damping: 22 }}
          className={`relative bg-secondary/85 backdrop-blur-3xl border transition-all duration-500 overflow-hidden rounded-[2.2rem] ${
            isFocused
              ? theme === Theme.MATRIX
                ? "border-emerald-500/60 ring-4 ring-emerald-500/5"
                : theme === Theme.CYBERPUNK
                ? "border-fuchsia-500/60 ring-4 ring-fuchsia-500/5"
                : "border-blue-500/60 ring-4 ring-blue-500/5"
              : "border-white/5"
          } ${isRecording ? "ring-8 ring-red-500/20 border-red-500/60 animate-pulse" : ""} ${
            isBlackHoleActive ? "black-hole-pull" : ""
          } ${isSucking ? "black-hole-suck" : ""} ${isExploding ? "supernova-flash" : ""}`}
        >
          {/* Traveling glow laser framing when focused */}
          <AnimatePresence>
            {isFocused && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-x-0 bottom-0 h-[2.5px] pointer-events-none z-10 overflow-hidden"
              >
                <div className={`w-full h-full bg-gradient-to-r ${
                  theme === Theme.MATRIX 
                    ? 'from-transparent via-emerald-400 to-transparent' 
                    : theme === Theme.CYBERPUNK 
                    ? 'from-transparent via-fuchsia-400 to-transparent' 
                    : 'from-transparent via-sky-400 to-transparent'
                } animate-pulse`} />
              </motion.div>
            )}
          </AnimatePresence>

          {typingParticles.map((p) => (
            <motion.div
              key={p.id}
              initial={{ x: p.x, y: p.y, opacity: 1, scale: 2 }}
              animate={{
                y: p.y - 120 - Math.random() * 60,
                x: p.x + (Math.random() - 0.5) * 200,
                opacity: 0,
                rotate: Math.random() * 720 - 360,
                scale: 0.1,
              }}
              transition={{ type: "spring", stiffness: 80, damping: 12 }}
              className="fixed pointer-events-none select-none font-bold z-[100] flex items-center gap-1 drop-shadow-[0_0_10px_currentColor]"
              style={{ 
                color: p.color,
                textShadow: "0 0 15px currentColor"
              }}
            >
              <span className="text-sm font-black tracking-widest">{p.char}</span>
              <span className="text-[10px] opacity-75">✦</span>
            </motion.div>
          ))}

          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              opacity: isFocused ? 0.35 : 0.15,
              background: `radial-gradient(420px circle at ${chatMousePos.x}px ${chatMousePos.y}px, ${
                theme === Theme.MATRIX 
                  ? 'rgba(16, 185, 129, 0.22)' 
                  : theme === Theme.CYBERPUNK 
                  ? 'rgba(240, 70, 250, 0.22)' 
                  : 'rgba(59, 130, 246, 0.22)'
              }, transparent 60%)`,
            }}
          />

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-3 p-6 border-b border-white/5 bg-white/5">
              {attachments.map((file) => (
                <motion.div
                  layout
                  key={file.id}
                  className="flex items-center gap-3 p-3 bg-tertiary/50 border border-white/10 rounded-2xl group/file relative pr-10"
                >
                  <div className="w-8 h-8 rounded-xl bg-blue-600/20 flex items-center justify-center text-blue-400">
                    {file.mimeType.startsWith("image/") ? "🖼️" : "📄"}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-text-primary truncate max-w-[120px]">
                      {file.name}
                    </span>
                    <span className="text-[8px] font-black uppercase text-text-secondary/50 tracking-tighter">
                      {(file.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <button
                    onClick={() => onRemoveAttachment(file.id)}
                    className="absolute right-2 p-1.5 hover:bg-red-500/10 text-text-secondary hover:text-red-500 rounded-lg transition-all"
                  >
                    <Trash2 size={12} />
                  </button>
                </motion.div>
              ))}
            </div>
          )}

          <div className="relative p-2">
            <div className="flex items-center gap-1">
              <button
                onClick={onAttachClick}
                className="p-4 text-text-secondary hover:text-text-primary hover:bg-white/5 rounded-[2rem] transition-all group relative"
              >
                <Paperclip
                  size={20}
                  className="group-hover:rotate-12 transition-transform"
                />
                <div className="absolute top-0 right-0 w-2 h-2 rounded-full bg-blue-500 scale-0 group-hover:scale-100 transition-transform" />
              </button>

              <div className="flex-1 relative flex items-center min-h-[60px]">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={onInputChange}
                  onKeyDown={onInputKeyDown}
                  onFocus={onFocus}
                  onBlur={onBlur}
                  placeholder="Mã hóa ý tưởng của Bạn tại đây..."
                  rows={1}
                  className="w-full bg-transparent border-none focus:ring-0 text-base font-medium p-4 resize-none no-scrollbar placeholder:text-text-secondary/20 h-auto self-center"
                />

                <div className="absolute right-4 flex items-center gap-3">
                  <AnimatePresence>
                    {input.length > 0 && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        onClick={onClear}
                        className="p-3 text-text-secondary hover:text-red-500 hover:bg-red-500/5 rounded-2xl transition-all"
                        title="Purge Input"
                      >
                        <Eraser size={18} />
                      </motion.button>
                    )}
                  </AnimatePresence>
                  <button
                    onClick={onToggleRecording}
                    className={`p-3 rounded-2xl transition-all relative group ${isRecording ? "bg-red-500 text-white animate-pulse" : "text-text-secondary hover:bg-white/5 hover:text-text-primary"}`}
                  >
                    <Mic size={20} />
                    {!isRecording && (
                      <div className="absolute inset-0 rounded-2xl border-2 border-red-500/20 scale-0 group-hover:scale-110 opacity-0 group-hover:opacity-100 transition-all" />
                    )}
                  </button>
                </div>
              </div>

              <button
                onClick={() => onSend()}
                disabled={!input.trim() || isThinking}
                className={`p-4 mx-1 rounded-[2rem] transition-all ${
                  !input.trim() || isThinking
                    ? "bg-white/5 text-text-secondary cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-500/30 active:scale-95"
                }`}
              >
                <Send
                  size={20}
                  className={isThinking ? "animate-bounce" : ""}
                />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ChatInput;
