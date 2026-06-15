
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MessageSquare, FileText, X } from 'lucide-react';
import { Message, Theme, GroundingSource } from '../types';
import MarkdownRenderer from './MarkdownRenderer';
import TypingIndicator from './TypingIndicator';

interface MessageListProps {
  messages: Message[];
  isThinking: boolean;
  theme: Theme;
  selection: { text: string, x: number, y: number } | null;
  onVote: (id: string) => void;
  onCopy: (text: string) => void;
  onQuote: (text: string) => void;
  onCloseSelection: () => void;
  scrollRef: React.RefObject<HTMLDivElement>;
  onScroll: (e: React.UIEvent<HTMLDivElement>) => void;
}

const MessageList: React.FC<MessageListProps> = ({ 
  messages, 
  isThinking, 
  theme, 
  selection, 
  onVote, 
  onCopy, 
  onQuote,
  onCloseSelection,
  scrollRef,
  onScroll
}) => {
  return (
    <div 
      ref={scrollRef}
      onScroll={onScroll}
      className="flex-1 overflow-y-auto pt-24 pb-32 px-4 lg:px-0 no-scrollbar relative z-10"
    >
      <div className="max-w-4xl mx-auto space-y-12">
        {messages.length === 0 && !isThinking && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="flex flex-col items-center justify-center text-center select-none relative z-10"
            >
              {/* Floating Motion Wrapper */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="relative flex items-center justify-center"
              >
                {/* Master Ambient Pulsing Back-glow */}
                <div className={`absolute w-36 h-36 rounded-full blur-3xl animate-pulse mix-blend-screen opacity-65 ${
                  theme === Theme.MATRIX 
                    ? 'bg-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.3)]' 
                    : theme === Theme.CYBERPUNK 
                    ? 'bg-fuchsia-500/30 shadow-[0_0_50px_rgba(240,70,250,0.3)]' 
                    : 'bg-blue-500/30 shadow-[0_0_50px_rgba(59,130,246,0.3)]'
                }`} />
                
                {/* Secondary Orb for volumetric lighting */}
                <div className={`absolute w-24 h-24 rounded-full blur-2xl opacity-40 animate-ping [animation-duration:3s] ${
                  theme === Theme.MATRIX 
                    ? 'bg-emerald-400/20' 
                    : theme === Theme.CYBERPUNK 
                    ? 'bg-cyan-400/20' 
                    : 'bg-indigo-400/20'
                }`} />

                {/* Compact Tech Card with dual-tint borders */}
                <div className={`w-24 h-24 rounded-[2rem] flex flex-col items-center justify-center border-t border-l shadow-2xl relative overflow-hidden group backdrop-blur-2xl transition-all duration-500 ${
                  theme === Theme.MATRIX 
                    ? 'bg-black/60 border-emerald-500/30 shadow-emerald-950/40' 
                    : theme === Theme.CYBERPUNK 
                    ? 'bg-slate-950/60 border-fuchsia-500/30' 
                    : 'bg-white/[0.03] border-white/10 shadow-black/60'
                }`}>
                  {/* Glass highlight glare */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent pointer-events-none" />
                  
                  {/* Continuous Shimmer glow */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                  
                  {/* TM Display with clean tracking */}
                  <span className={`text-3xl font-black tracking-widest font-sans select-none ${
                    theme === Theme.MATRIX 
                      ? 'text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,0.6)] font-mono' 
                      : theme === Theme.CYBERPUNK 
                      ? 'text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 via-pink-400 to-cyan-400 drop-shadow-[0_2px_10px_rgba(240,70,250,0.3)]' 
                      : 'text-white drop-shadow-[0_2px_15px_rgba(255,255,255,0.25)]'
                  }`}>
                    TM
                  </span>
                </div>
              </motion.div>

              {/* Elegant Text Title */}
              <h2 className={`mt-5 text-[10px] font-black uppercase tracking-[0.4em] font-sans transition-all duration-500 ${
                theme === Theme.MATRIX 
                  ? 'text-emerald-400/80 drop-shadow-[0_0_5px_rgba(16,185,129,0.4)]' 
                  : theme === Theme.CYBERPUNK 
                  ? 'text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-cyan-300 drop-shadow-[0_1px_5px_rgba(240,70,250,0.2)]' 
                  : 'text-white/70'
              }`}>
                TheMaster
              </h2>
            </motion.div>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {messages.map((msg, idx) => (
            <motion.div 
              key={msg.id}
              layout
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ 
                type: 'spring', 
                stiffness: 260, 
                damping: 20,
                delay: 0
              }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} group`}
            >
              <div className={`relative max-w-[85%] md:max-w-[75%] ${msg.role === 'assistant' ? 'w-full' : ''}`}>
                 {msg.role === 'assistant' && (
                    <div className="flex flex-col gap-4">
                       <div className="flex items-center gap-3 mb-2 px-1">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-lg ${theme === Theme.MATRIX ? 'bg-emerald-600 shadow-emerald-500/20' : 'bg-gradient-to-br from-blue-600 to-indigo-700 shadow-blue-500/20'}`}>
                             <span className="text-[10px] font-black tracking-tighter">TM</span>
                          </div>
                          <div className="flex flex-col">
                             <span className="text-[10px] font-black uppercase tracking-widest text-text-primary">TheMaster Core</span>
                             <span className="text-[9px] font-medium text-text-secondary/50">Phản hồi siêu trí tuệ</span>
                          </div>
                       </div>

                       <div className="markdown-body">
<div className={`p-6 md:p-8 rounded-[2.5rem] rounded-tl-sm border backdrop-blur-3xl shadow-2xl relative ${
                           theme === Theme.MATRIX
                             ? 'bg-black/60 border-emerald-500/20 shadow-emerald-950/20'
                             : theme === Theme.CYBERPUNK
                             ? 'bg-slate-950/60 border-fuchsia-500/20 shadow-fuchsia-950/10'
                             : 'bg-white/[0.03] border-white/10 shadow-black/40'
                        }`}>
                           <MarkdownRenderer content={msg.content} theme={theme} />
                        </div>
                       </div>

                       {msg.groundingSources && msg.groundingSources.length > 0 && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-6 p-6 bg-white/5 border border-white/5 rounded-[2rem] space-y-4"
                          >
                             <div className="flex items-center gap-2 mb-2">
                                <Search className="w-3 h-3 text-blue-500" />
                                <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Nguồn tài liệu xác thực</span>
                             </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {msg.groundingSources.map((source, sIdx) => (
                                   <a 
                                     key={sIdx}
                                     href={source.uri}
                                     target="_blank"
                                     rel="noopener noreferrer"
                                     className="flex flex-col p-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl transition-all group/source"
                                   >
                                      <span className="text-[10px] font-bold text-text-primary mb-1 group-hover/source:text-blue-400 transition-colors line-clamp-1">{source.title}</span>
                                      <span className="text-[9px] text-text-secondary/50 line-clamp-1">{source.uri}</span>
                                   </a>
                                ))}
                             </div>
                          </motion.div>
                       )}
                    </div>
                 )}

                 {msg.role === 'user' && (
                    <div className={`p-5 text-white rounded-[2rem] rounded-tr-sm shadow-xl font-medium leading-relaxed transition-all duration-500 ${
                        theme === Theme.MATRIX
                          ? 'bg-gradient-to-br from-emerald-600 to-teal-800 shadow-emerald-950/30'
                          : theme === Theme.CYBERPUNK
                          ? 'bg-gradient-to-br from-fuchsia-600 to-pink-700 shadow-fuchsia-950/20'
                          : 'bg-gradient-to-br from-blue-600 to-indigo-700 shadow-blue-900/20'
                     }`}>
                       {msg.content}
                    </div>
                 )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isThinking && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start"
          >
            <TypingIndicator />
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {selection && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            style={{ left: selection.x, top: selection.y }}
            className="fixed z-50 -translate-x-1/2 flex items-center gap-1 p-1 bg-secondary border border-white/10 rounded-2xl shadow-2xl backdrop-blur-xl scale-90 lg:scale-100"
          >
            <button 
              onClick={() => onQuote(selection.text)}
              className="p-2 hover:bg-white/5 rounded-xl text-[10px] font-black uppercase tracking-widest text-text-secondary hover:text-text-primary transition-all flex items-center gap-2"
            >
              <MessageSquare size={12} />
              Trích dẫn
            </button>
            <div className="w-[1px] h-4 bg-white/10" />
            <button 
               onClick={() => onCopy(selection.text)}
               className="p-2 hover:bg-white/5 rounded-xl text-[10px] font-black uppercase tracking-widest text-text-secondary hover:text-text-primary transition-all flex items-center gap-2"
            >
              <FileText size={12} />
              Sao chép
            </button>
            <div className="w-[1px] h-4 bg-white/10" />
            <button 
               onClick={onCloseSelection}
               className="p-2 hover:bg-white/5 rounded-xl text-text-secondary hover:text-red-500 transition-all"
            >
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MessageList;
