
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AIMode, Language, Message, Attachment, GroundingSource, Chat, Folder, Theme, KnowledgeNode, MemoryStats, TerminalLog } from './types';
import { UI_TRANSLATIONS } from './constants';
import { sendMessageStream, translateMessage, clearChatMemory, getMemoryData, deleteMemoryNode, tagMemoryNode, brain } from './geminiService';
import MarkdownRenderer from './components/MarkdownRenderer';
import MatrixRain from './components/MatrixRain';
import { NuclearFallout, NukeStage } from './components/NuclearFallout';
import { Auth } from './components/Auth';
import { ImageGenerator } from './components/ImageGenerator';
import NeuralTree from './components/NeuralTree';
import MemoryVisualizer from './components/MemoryVisualizer';
import GalaxyBackground from './components/GalaxyBackground';
import RadioactiveBackground from './components/RadioactiveBackground';
import SortableChatItem from './components/SortableChatItem';
import FolderItem from './components/FolderItem';
import TypingIndicator from './components/TypingIndicator';
import InputPreview from './components/InputPreview';
import AudioVisualizer from './components/AudioVisualizer';
import MessageList from './components/MessageList';
import Sidebar from './components/Sidebar';
import ChatInput from './components/ChatInput';
import { PromptBuilder } from './components/PromptBuilder';
import { User, Search, Download, FileText, Move, MoreVertical, X, MessageSquare, Tag, Briefcase, GraduationCap, Menu, Plus, Settings, Globe, Package, Zap, ExternalLink, Moon, Sun, Monitor, Code, Trash2, ChevronLeft, ChevronRight, LayoutGrid, Terminal, Share2, Star, Shield, Command, Activity, Cpu, Database, Network, Palette, Volume2, VolumeX, Music, Play, Pause, SkipForward, SkipBack } from 'lucide-react';
import Fuse from 'fuse.js';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  defaultDropAnimationSideEffects,
  DragEndEvent,
  DragStartEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const Scanlines: React.FC = () => <div className="scanlines" />;

const App: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [language, setLanguage] = useState<Language>(Language.VIETNAMESE); 
  const [input, setInput] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isOverloadActive, setIsOverloadActive] = useState(false);
  const [isNeuralTreeOpen, setIsNeuralTreeOpen] = useState(false);
  const [nodeUpdate, setNodeUpdate] = useState(0);
  const [isApiOnline, setIsApiOnline] = useState(true);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>(() => {
    const saved = localStorage.getItem('tm-terminal-logs');
    return saved ? JSON.parse(saved) : [];
  });
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('tm-terminal-logs', JSON.stringify(terminalLogs));
  }, [terminalLogs]);

  useEffect(() => {
    const savedUser = localStorage.getItem('shadow_brain_user');
    if (savedUser) {
      const u = JSON.parse(savedUser);
      setUser(u);
      brain.setUserId(u.email);
      addTerminalLog(`USER_SYNC: Đã khôi phục phiên của ${u.username}`, 'success' as any);
    } else {
      addTerminalLog('USER_SYNC: Đang chạy với tư cách Khách (Guest)', 'warn');
    }
  }, []);

  const handleAuthSuccess = (userData: any) => {
    setUser(userData);
    localStorage.setItem('shadow_brain_user', JSON.stringify(userData));
    setIsAuthModalOpen(false);
    brain.setUserId(userData.email);
    addTerminalLog(`AUTH: Chào mừng ${userData.username} đã quay trở lại!`, 'success' as any);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('shadow_brain_user');
    brain.setUserId('guest');
    addTerminalLog('AUTH: Đã đăng xuất. Quay lại chế độ Khách.', 'warn');
  };

  const addTerminalLog = (message: string, type: TerminalLog['type'] = 'info') => {
    const newLog: TerminalLog = {
      id: Date.now().toString() + Math.random(),
      type,
      message,
      timestamp: Date.now()
    };
    setTerminalLogs(prev => [...prev.slice(-100), newLog]);
  };

  const handleTerminalCommand = async (cmd: string) => {
    const command = cmd.trim().toLowerCase();
    addTerminalLog(`# ${command}`, 'info');

    const runProcessing = async (duration = 500) => {
      const steps = 10;
      for (let i = 1; i <= steps; i++) {
        const bar = '[' + '='.repeat(i) + ' '.repeat(steps - i) + ']';
        const progress = Math.floor((i / steps) * 100);
        if (i === steps) addTerminalLog(`${bar} ${progress}% COMPLETE`, 'system');
        await new Promise(r => setTimeout(r, duration / steps));
      }
    };

    if (command === 'matrix_overload') {
      addTerminalLog('CRITICAL OVERLOAD INITIATED...', 'error');
      setIsOverloadActive(true);
      await runProcessing(1000);
      
      const startTime = Date.now();
      const interval = setInterval(() => {
        const randomHex = Math.random().toString(16).slice(2, 10).toUpperCase();
        const types: TerminalLog['type'][] = ['neural', 'system', 'logic', 'info', 'warn'];
        const type = types[Math.floor(Math.random() * types.length)];
        addTerminalLog(`DUMP_0x${randomHex}: CACHE_FLUSH | NEURON_ID: ${Math.random().toString(36).slice(2, 8)} | STATUS: OK`, type);
        
        if (Date.now() - startTime > 5000) {
          clearInterval(interval);
          setIsOverloadActive(false);
          addTerminalLog('--- OVERLOAD SEQUENCE TERMINATED ---', 'system');
          addTerminalLog('ALL DATA DUMPED TO PERSISTENT BUFFER.', 'success' as any);
        }
      }, 50);
      return;
    }

    if (command === 'commands' || command === '/list') {
      await runProcessing(300);
      addTerminalLog('--- OS COMMAND CATALOG v14.2 ---', 'system');
      const coreCmds = [
        { cmd: 'ls', desc: 'List all neural knowledge nodes in deep memory' },
        { cmd: 'stats', desc: 'Display core IQ, cognitive level and memory metrics' },
        { cmd: 'iq', desc: 'Check current reasoning engine level and performance' },
        { cmd: 'neurons', desc: 'Visualize Neural Tree with TM center' },
        { cmd: 'env', desc: 'Show kernel environment, uptime and system theme' },
        { cmd: 'raw', desc: 'Perform a raw memory dump of the most recent node' },
        { cmd: 'clear', desc: 'Purge all terminal session logs from buffer' },
        { cmd: 'matrix_overload', desc: 'Initiate 5-second technical data storm' },
        { cmd: '/list', desc: 'View this command and function directory' }
      ];
      
      coreCmds.forEach(c => {
        addTerminalLog(`[${c.cmd.toUpperCase()}]: ${c.desc}`, 'info');
      });

      const sysTools = ['cpu', 'ram', 'net', 'kernel', 'shadow', 'cortex', 'axon', 'root', 'binary', 'hex', 'scan', 'ping', 'whoami', 'uptime', 'logs', 'top', 'kill', 'learn', 'save', 'load', 'hack', 'shield', 'overdrive', 'sleep'];
      addTerminalLog('--- EXTENDED DIAGNOSTIC TOOLS ---', 'system');
      addTerminalLog(sysTools.join(' | '), 'system');
      addTerminalLog('... TOTAL 100+ OPERATIONS READY.', 'system');
      return;
    }

    await runProcessing(200);

    switch (command) {
      case 'quota-sim':
        addTerminalLog('CRITICAL: SIMULATING API QUOTA EXHAUD (CODE_429)', 'error');
        addTerminalLog('Neural Engine: Switching to ShadowBrain Fallback...', 'warn');
        setIsApiOnline(false);
        setTimeout(() => {
          setIsApiOnline(true);
          addTerminalLog('SIMULATION ENDED: System back to Cloud API.', 'system');
        }, 10000);
        break;
      case 'vision-ext':
        addTerminalLog('INITIATING MULTI-STREAM VISION PROCESSING...', 'neural');
        addTerminalLog('CAPACITY INCREASED: > 20 Image buffers active.', 'system');
        break;
      case 'help':
        addTerminalLog('AVAILABLE COMMANDS:', 'system');
        addTerminalLog('ls        - LIST MEMORY NODES', 'info');
        addTerminalLog('stats     - CORE SYSTEM METRICS', 'info');
        addTerminalLog('iq        - COGNITIVE LEVEL STATUS', 'info');
        addTerminalLog('neurons   - NEURAL TREE VISUALIZATION', 'info');
        addTerminalLog('env       - KERNEL ENVIRONMENT', 'info');
        addTerminalLog('raw       - RECENT MEMORY DUMP', 'info');
        addTerminalLog('clear     - PURGE TERMINAL LOGS', 'info');
        addTerminalLog('quota-sim - SIMULATE 429 ERROR', 'warn');
        addTerminalLog('vision-ext- ENHANCE VISION BUFFER', 'neural');
        break;
      case 'online':
        setIsApiOnline(true);
        addTerminalLog('GEMINI CLOUD API: STANDBY (ONLINE MODE)', 'success' as any);
        break;
      case 'offline':
        setIsApiOnline(false);
        addTerminalLog('GEMINI CLOUD API: DISABLED (FORCE OFFLINE MODE)', 'warn');
        break;
      case 'clear':
        setTerminalLogs([]);
        break;
      case 'stats':
        const stats = brain.getContext().memoryStats;
        addTerminalLog('--- THEMASTER CORE STATS ---', 'system');
        addTerminalLog(`Total Nodes: ${stats.totalNodes}`, 'info');
        if (user?.role === 'admin') {
          addTerminalLog(`API Status: ${isApiOnline ? 'ONLINE' : 'OFFLINE'}`, isApiOnline ? 'success' as any : 'warn');
        }
        addTerminalLog(`IQ Level: ${brain.getCognitiveLevel()}`, 'info');
        addTerminalLog(`Stability: 100% (TheMaster Authorized)`, 'info');
        break;
      case 'iq':
        addTerminalLog(`COGNITIVE STATUS: [THEMASTER LEVEL ${brain.getCognitiveLevel()}]`, 'system');
        addTerminalLog('Reasoning Engine: THEMASTER-REASONING v2.4', 'info');
        addTerminalLog(`Total Memory Nodes: ${brain.getMemoryNodes().length}`, 'info');
        const nextLevel = (Math.floor(brain.getMemoryNodes().length / 40) + 1) * 40;
        addTerminalLog(`Next Evolution: ${brain.getMemoryNodes().length}/${nextLevel} nodes`, 'warn');
        break;
      case 'cpu':
        const cpuLoad = (Math.random() * 5 + 1).toFixed(2);
        addTerminalLog(`TM_PROCESSOR_LOAD: ${cpuLoad}%`, 'system');
        addTerminalLog(`Status: Optimal | Heat: 36°C`, 'info');
        break;
      case 'ram':
        const ramUsed = (Math.random() * 50 + 200).toFixed(0);
        addTerminalLog(`TM_MEMORY_VOLTAGE: ${ramUsed}MB / 8.0GB`, 'system');
        addTerminalLog(`Integrity: 100%`, 'info');
        break;
      case 'net':
        addTerminalLog(`TM_NETWORK: ENCRYPTED_TUNNEL`, 'system');
        addTerminalLog(`Latency: ${Math.floor(Math.random() * 10 + 2)}ms`, 'info');
        break;
      case 'neurons':
        if (user?.role === 'admin') {
          addTerminalLog('INITIATING THEMASTER NEURAL PROJECTION...', 'neural');
          setTimeout(() => setIsNeuralTreeOpen(true), 500);
        } else {
          addTerminalLog('ACCESS DENIED: Neural visualization is restricted to TheMaster.', 'error');
        }
        break;
      case 'ls':
        const brainNodes = brain.getMemoryNodes();
        if (brainNodes.length === 0) {
          addTerminalLog('Hệ thống trống. Chờ đợi dữ liệu từ Bạn.', 'warn');
        } else {
          addTerminalLog(`DANH MỤC TRI THỨC: ${brainNodes.length} NODES`, 'system');
          brainNodes.slice(0, 15).forEach(n => {
            const size = (JSON.stringify(n).length / 1024).toFixed(2);
            addTerminalLog(`[NODE: ${n.id}] ${n.category} | ${size}KB | ${n.difficulty.toUpperCase()}`, 'neural');
          });
        }
        break;
      case 'env':
        addTerminalLog('OS: TheMaster OS v2.0', 'system');
        addTerminalLog(`Kernel Center: TheMaster`, 'system');
        addTerminalLog(`Uptime: ${Math.floor(performance.now() / 1000)}s`, 'system');
        break;
      case 'raw':
        const lastNode = brain.getMemoryNodes()[0];
        if (lastNode) {
          addTerminalLog(`RAW DUMP [${lastNode.id}]:`, 'neural');
          addTerminalLog(JSON.stringify(lastNode, null, 2).slice(0, 500), 'neural');
        }
        break;
      default:
        addTerminalLog(`COMMAND NOT RECOGNIZED: ${command}`, 'error');
        addTerminalLog('TYPE "HELP" FOR SUPPORTED COMMANDS.', 'info');
    }
  };
  const [memoryData, setMemoryData] = useState<{ nodes: KnowledgeNode[], stats: MemoryStats } | null>(null);
  const [defaultAIMode, setDefaultAIMode] = useState<AIMode>(() => {
    const saved = localStorage.getItem('tm-default-mode');
    return (saved as AIMode) || AIMode.CHAT;
  });
  const [mode, setMode] = useState<AIMode>(defaultAIMode);

  const getModeStyles = (mode: AIMode) => {
    switch (mode) {
      case AIMode.CODE:
        return {
          glow: 'from-emerald-500 via-green-500 to-teal-500',
          border: 'border-emerald-500/30',
          bg: 'bg-emerald-500/5',
          icon: '💻',
          label: 'Code Mode',
          animationClass: 'mode-code-scanline',
          bubble: 'border-emerald-500/20 shadow-emerald-500/5',
          aiIcon: 'bg-emerald-600'
        };
      case AIMode.MATH:
        return {
          glow: 'from-blue-400 via-cyan-400 to-sky-400',
          border: 'border-blue-400/30',
          bg: 'bg-blue-400/5',
          icon: '🔢',
          label: 'Math Mode',
          animationClass: 'mode-math-bg',
          bubble: 'border-blue-400/20 shadow-blue-400/5',
          aiIcon: 'bg-blue-600'
        };
      case AIMode.TRADING:
        return {
          glow: 'from-amber-400 via-yellow-400 to-orange-400',
          border: 'border-amber-400/30',
          bg: 'bg-amber-400/5',
          icon: '📈',
          label: 'Trading Mode',
          animationClass: 'animate-pulse',
          bubble: 'border-amber-400/20 shadow-amber-400/5',
          aiIcon: 'bg-amber-600'
        };
      case AIMode.RESEARCH:
        return {
          glow: 'from-purple-400 via-indigo-400 to-violet-400',
          border: 'border-purple-400/30',
          bg: 'bg-purple-400/5',
          icon: '📚',
          label: 'Research Mode',
          animationClass: 'opacity-20',
          bubble: 'border-purple-400/20 shadow-purple-400/5',
          aiIcon: 'bg-purple-600'
        };
      case AIMode.DEEP:
        return {
          glow: 'from-fuchsia-500 via-pink-500 to-rose-500',
          border: 'border-fuchsia-500/30',
          bg: 'bg-fuchsia-500/5',
          icon: '🧠',
          label: 'Deep Analysis',
          animationClass: 'mode-deep-pulse',
          bubble: 'border-fuchsia-500/20 shadow-fuchsia-500/5',
          aiIcon: 'bg-fuchsia-600'
        };
      case AIMode.FAST:
        return {
          glow: 'from-orange-500 via-red-500 to-yellow-500',
          border: 'border-orange-500/30',
          bg: 'bg-orange-500/5',
          icon: '⚡',
          label: 'Fast Mode',
          animationClass: 'mode-fast-lines',
          bubble: 'border-orange-500/20 shadow-orange-500/5',
          aiIcon: 'bg-orange-600'
        };
      case AIMode.CREATIVE:
        return {
          glow: 'from-pink-400 via-purple-400 to-indigo-400',
          border: 'border-pink-400/30',
          bg: 'bg-pink-400/5',
          icon: '🎨',
          label: 'Creative Mode',
          animationClass: 'mode-creative-sparkle',
          bubble: 'border-pink-400/20 shadow-pink-400/5',
          aiIcon: 'bg-pink-600'
        };
      default:
        return {
          glow: 'from-blue-600 via-indigo-600 to-purple-600',
          border: 'border-white/10',
          bg: 'bg-white/5',
          icon: '💬',
          label: 'Chat Mode',
          animationClass: '',
          bubble: 'border-white/5 shadow-black/20',
          aiIcon: 'bg-gradient-to-br from-blue-600 to-indigo-700'
        };
    }
  };

  const modeStyles = getModeStyles(mode);
  const [isAssistantResponding, setIsAssistantResponding] = useState(false);
  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [replyTo, setReplyTo] = useState<{ id: string, text: string, role: string } | null>(null);
  const [selection, setSelection] = useState<{ text: string, x: number, y: number } | null>(null);
  const [theme, setTheme] = useState<Theme>(Theme.DARK);
  const [isPromptBuilderActive, setIsPromptBuilderActive] = useState(false);
  const [isEcoMode, setIsEcoMode] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [isMatrixMode, setIsMatrixMode] = useState(false);
  const [isModeChanging, setIsModeChanging] = useState(false);
  const [particles, setParticles] = useState<{id: number, left: number}[]>([]);
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [isMatrixFading, setIsMatrixFading] = useState(false);
  const [isCyberpunkDeleting, setIsCyberpunkDeleting] = useState(false);
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);
  const [chargeProgress, setChargeProgress] = useState(0);
  const [isCharging, setIsCharging] = useState(false);
  const chargeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [ripples, setRipples] = useState<{id: number, x: number, y: number}[]>([]);
  const [matrixDrops, setMatrixDrops] = useState<{id: number, x: number, y: number, char: string}[]>([]);
  const [binaryTitle, setBinaryTitle] = useState('');
  const [isExploding, setIsExploding] = useState(false);
  const [isNuking, setIsNuking] = useState(false);
  const [nukeStage, setNukeStage] = useState<NukeStage>('idle');
  const [isUiHidden, setIsUiHidden] = useState(false);
  const [nukeCenter, setNukeCenter] = useState<{ x: number; y: number } | undefined>(undefined);
  const chatBarRef = useRef<HTMLDivElement>(null);
  const [isAmbientSoundOn, setIsAmbientSoundOn] = useState(false);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);

  // Background Music States & Logic (YouTube Embedded loop)
  const [isMusicPlaying, setIsMusicPlaying] = useState(() => {
    return localStorage.getItem('themaster_bg_music_enabled') !== 'false';
  });

  useEffect(() => {
    localStorage.setItem('themaster_bg_music_enabled', isMusicPlaying ? 'true' : 'false');
  }, [isMusicPlaying]);
  
  const [typingParticles, setTypingParticles] = useState<{id: number, x: number, y: number, char: string, color: string}[]>([]);
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({});
  const [isSending, setIsSending] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [lastKeystroke, setLastKeystroke] = useState(0);
  const [chatMousePos, setChatMousePos] = useState({ x: 0, y: 0 });
  const [mentionMenu, setMentionMenu] = useState<{ show: boolean, search: string } | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);

  useEffect(() => {
    setIsModeChanging(true);
    const timer = setTimeout(() => setIsModeChanging(false), 800);
    return () => clearTimeout(timer);
  }, [mode]);

  useEffect(() => {
    if (theme === Theme.GALAXY && isAmbientSoundOn) {
      if (!ambientAudioRef.current) {
        ambientAudioRef.current = new Audio('https://assets.mixkit.co/music/preview/mixkit-deep-space-97.mp3');
        ambientAudioRef.current.loop = true;
        ambientAudioRef.current.volume = 0.3;
      }
      ambientAudioRef.current.play().catch(e => console.log("Audio play blocked", e));
    } else {
      if (ambientAudioRef.current) {
        ambientAudioRef.current.pause();
      }
    }
    return () => {
      if (ambientAudioRef.current) {
        ambientAudioRef.current.pause();
      }
    };
  }, [theme, isAmbientSoundOn]);
  const [matrixTrigger, setMatrixTrigger] = useState(0);
  const [mouseTrail, setMouseTrail] = useState<{id: number, x: number, y: number, color: string}[]>([]);
  const [keyFlash, setKeyFlash] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (theme === Theme.CYBERPUNK) {
      const handleMouseMove = (e: MouseEvent) => {
        const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
        const newTrail = {
          id: Date.now(),
          x: e.clientX,
          y: e.clientY,
          color: colors[Math.floor(Math.random() * colors.length)]
        };
        setMouseTrail(prev => [...prev.slice(-15), newTrail]);
        setTimeout(() => {
          setMouseTrail(prev => prev.filter(t => t.id !== newTrail.id));
        }, 800);
      };
      window.addEventListener('mousemove', handleMouseMove);
      return () => window.removeEventListener('mousemove', handleMouseMove);
    }
  }, [theme]);

  useEffect(() => {
    if (isThinking) {
      let p = 0;
      const interval = setInterval(() => {
        p += Math.random() * 5;
        if (p >= 100) p = 0;
        setProgress(p);
      }, 200);
      return () => clearInterval(interval);
    } else {
      setProgress(0);
    }
  }, [isThinking]);

  useEffect(() => {
    if (theme === Theme.MATRIX) {
      setMatrixTrigger(prev => prev + 1);
    }
  }, [theme]);

  useEffect(() => {
    let audio: HTMLAudioElement | null = null;
    if (isThinking && theme === Theme.MATRIX) {
      audio = new Audio('https://www.soundjay.com/communication/digital-beeps-05.mp3');
      audio.loop = true;
      audio.volume = 0.05;
      audio.play().catch(() => {});
    }
    return () => {
      if (audio) {
        audio.pause();
        audio = null;
      }
    };
  }, [isThinking, theme]);
  const [rpd, setRpd] = useState<{ count30: number; count25: number; lastReset: string }>(() => {
    const saved = localStorage.getItem('tm_rpd_v2');
    if (saved) {
      const parsed = JSON.parse(saved);
      const today = new Date().toLocaleDateString();
      if (parsed.lastReset === today) return parsed;
    }
    return { count30: 0, count25: 0, lastReset: new Date().toLocaleDateString() };
  });
  const [rpm, setRpm] = useState<{ count30: number; count25: number; lastMinute: number }>({ count30: 0, count25: 0, lastMinute: Math.floor(Date.now() / 60000) });
  const [currentModel, setCurrentModel] = useState<'gemini-3-flash-preview'>('gemini-3-flash-preview');
  const [promptBuilder, setPromptBuilder] = useState({
    role: '',
    context: '',
    task: '',
    constraints: '',
    format: ''
  });
  
  const [isIntroActive, setIsIntroActive] = useState(true);
  const [introText, setIntroText] = useState('');
  const [isUpdatesModalOpen, setIsUpdatesModalOpen] = useState(false);
  const [isKnowledgeModalOpen, setIsKnowledgeModalOpen] = useState(false);
  const [manualKnowledge, setManualKnowledge] = useState({ 
    content: '', 
    category: 'Chat', 
    sourceType: 'manual_ans',
    question: '',
    answer: '',
    tags: ''
  });
  const [votes, setVotes] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('tm_votes_v2');
    return saved ? JSON.parse(saved) : {};
  });

  const [chats, setChats] = useState<Chat[]>([]);
  const [folders, setFolders] = useState<Folder[]>([
    { id: 'work', name: 'Công việc', color: '#3b82f6', icon: 'work' },
    { id: 'study', name: 'Học tập', color: '#10b981', icon: 'study' },
    { id: 'personal', name: 'Cá nhân', color: '#f59e0b', icon: 'personal' }
  ]);
  const [chatSearch, setChatSearch] = useState('');
  const [chatSearchMode, setChatSearchMode] = useState<AIMode | 'All'>('All');
  const [chatSearchDateFrom, setChatSearchDateFrom] = useState('');
  const [chatSearchDateTo, setChatSearchDateTo] = useState('');
  const [isSidebarSearchExpanded, setIsSidebarSearchExpanded] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const filteredChats = React.useMemo(() => {
    let result = chats;
    
    if (chatSearchMode !== 'All') {
      result = result.filter(c => c.mode === chatSearchMode);
    }

    if (chatSearchDateFrom) {
      const from = new Date(chatSearchDateFrom).getTime();
      result = result.filter(c => (c.lastTimestamp || 0) >= from);
    }
    if (chatSearchDateTo) {
      const to = new Date(chatSearchDateTo);
      to.setDate(to.getDate() + 1);
      const toTime = to.getTime();
      result = result.filter(c => (c.lastTimestamp || 0) < toTime);
    }

    if (!chatSearch.trim()) return result;
    
    const fuse = new Fuse(result, {
      keys: ['title', 'messages.content'],
      threshold: 0.4,
      ignoreLocation: true
    });

    return fuse.search(chatSearch).map(res => res.item);
  }, [chats, chatSearch, chatSearchMode, chatSearchDateFrom, chatSearchDateTo]);

  useEffect(() => {
    const backupInterval = setInterval(() => {
      const backupData = {
        chats,
        folders,
        brainNodes: getMemoryData()
      };
      localStorage.setItem('themaster_backup', JSON.stringify(backupData));
      addTerminalLog(`SYSTEM: Scheduled data backup completed successfully.`, 'neural');
    }, 5 * 60 * 1000);

    return () => clearInterval(backupInterval);
  }, [chats, folders]);

  const syncToCloud = async () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    setAuthLoading(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    addTerminalLog(`CLOUD_SYNC: Master Cluster synchronization complete. Integrity check: 100%.`, 'neural');
    setAuthLoading(false);
  };

  const exportChatAsMarkdown = () => {
    const activeChatVisible = chats.find(chat => chat.id === activeChatId);
    if (!activeChatVisible) return;

    let markdown = `# ${activeChatVisible.title}\n\n`;
    markdown += `Exported on: ${new Date().toLocaleString()}\n`;
    markdown += `Model: TheMaster (Core v3.1 Flash)\n\n---\n\n`;

    activeChatVisible.messages.forEach(message => {
      const role = message.role === 'user' ? 'USER' : 'THEMASTER';
      const time = new Date(message.timestamp).toLocaleTimeString();
      markdown += `### [${role}] - ${time}\n\n`;
      markdown += `${message.content}\n\n`;
      if (message.thought) {
        markdown += `> Thought: ${message.thought}\n\n`;
      }
      markdown += `---\n\n`;
    });

    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Chat_${activeChatVisible.title.replace(/[^a-z0-9]/gi, '_')}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    addTerminalLog(`SYSTEM: Threads exported as Markdown.`, 'success' as any);
  };
  const [isWarping, setIsWarping] = useState(false);
  const [isBlackHoleActive, setIsBlackHoleActive] = useState(false);
  const [isSucking, setIsSucking] = useState(false);
  const [isShrinking, setIsShrinking] = useState(false);
  const [accretionIntensity, setAccretionIntensity] = useState(0);
  const [supernovaTrigger, setSupernovaTrigger] = useState(0);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const t = UI_TRANSLATIONS[language];

  useEffect(() => {
    const checkApiStatus = () => {
      addTerminalLog(`--- THEMASTER SYSTEM CORE ONLINE ---`, 'system');
      addTerminalLog(`TheMaster OS v3.1 Kernel successfully initialized.`, 'info');
      addTerminalLog(`SYSTEM STATUS: Online | SECURE RUNTIME: Active`, 'success' as any);
      setTimeout(() => setIsIntroActive(false), 300);
    };
    checkApiStatus();
  }, []);

  useEffect(() => {
    const userPrefix = user?.email || 'guest';
    const saved = localStorage.getItem(`tm_chats_v2_${userPrefix}`);
    if (saved) {
      setChats(JSON.parse(saved));
    } else {
      setChats([]);
    }
  }, [user?.email]);

  useEffect(() => {
    const userPrefix = user?.email || 'guest';
    const saved = localStorage.getItem(`tm_folders_v2_${userPrefix}`);
    if (saved) {
      setFolders(JSON.parse(saved));
    } else {
      setFolders([
        { id: 'work', name: 'Công việc', color: '#3b82f6', icon: 'work' },
        { id: 'study', name: 'Học tập', color: '#10b981', icon: 'study' },
        { id: 'personal', name: 'Cá nhân', color: '#f59e0b', icon: 'personal' }
      ]);
    }
  }, [user?.email]);

  useEffect(() => {
    const userPrefix = user?.email || 'guest';
    localStorage.setItem(`tm_chats_v2_${userPrefix}`, JSON.stringify(chats));
  }, [chats, user?.email]);

  useEffect(() => {
    const userPrefix = user?.email || 'guest';
    localStorage.setItem(`tm_folders_v2_${userPrefix}`, JSON.stringify(folders));
  }, [folders, user?.email]);

  useEffect(() => {
    localStorage.setItem('tm_votes_v2', JSON.stringify(votes));
  }, [votes]);

  useEffect(() => {
    localStorage.setItem('tm_rpd_v2', JSON.stringify(rpd));
  }, [rpd]);

  useEffect(() => {
    localStorage.setItem('tm_folders_v2', JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    localStorage.setItem('tm_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    
    document.documentElement.classList.remove('dark', 'light', 'matrix', 'cyberpunk', 'galaxy');
    
    switch (theme) {
      case Theme.DARK:
        document.documentElement.classList.add('dark');
        break;
      case Theme.LIGHT:
        document.documentElement.classList.add('light');
        break;
      case Theme.MATRIX:
        document.documentElement.classList.add('matrix', 'dark');
        break;
      case Theme.CYBERPUNK:
        document.documentElement.classList.add('cyberpunk', 'dark');
        break;
      case Theme.GALAXY:
        document.documentElement.classList.add('galaxy', 'dark');
        break;
      default:
        document.documentElement.classList.add('dark');
    }
  }, [theme]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setMessages(prev => {
        let changed = false;
        const newMessages = prev.map(msg => {
          if (msg.countdownEnd && msg.countdownEnd > now) {
            const secondsLeft = Math.ceil((msg.countdownEnd - now) / 1000);
            const hours = Math.floor(secondsLeft / 3600);
            const minutes = Math.floor((secondsLeft % 3600) / 60);
            const seconds = secondsLeft % 60;
            
            let timeStr = '';
            if (hours > 0) timeStr = `${hours} giờ ${minutes} phút`;
            else if (minutes > 0) timeStr = `${minutes} phút ${seconds} giây`;
            else timeStr = `${seconds} giây`;

            const newContent = msg.content.replace(/vui lòng chờ ".*?"/gi, `vui lòng chờ "${timeStr}"`);
            if (newContent !== msg.content) {
              changed = true;
              return { ...msg, content: newContent };
            }
          }
          return msg;
        });
        return changed ? newMessages : prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (activeChatId && messages.length > 0) {
      setChats(prev => prev.map(c => {
        if (c.id === activeChatId) {
          const firstUserMsg = messages.find(m => m.role === 'user');
          const title = (c.title === 'Cuộc trò chuyện mới' || !c.title) && firstUserMsg
            ? firstUserMsg.content.slice(0, 30) + (firstUserMsg.content.length > 30 ? '...' : '')
            : c.title;
          return { ...c, messages, title, lastTimestamp: Date.now() };
        }
        return c;
      }));
    }
  }, [messages, activeChatId]);

  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      setTimeout(() => {
        const sel = window.getSelection();
        if (sel && sel.toString().trim().length > 0 && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          let node: Node | null = sel.anchorNode;
          let isInsideMessage = false;
          while (node) {
            if (node instanceof HTMLElement && node.classList.contains('markdown-body')) {
              isInsideMessage = true;
              break;
            }
            node = node.parentNode;
          }

          if (isInsideMessage) {
            setSelection({
              text: sel.toString().trim(),
              x: rect.left + rect.width / 2,
              y: rect.top - 50
            });
            return;
          }
        }
        setSelection(null);
      }, 10);
    };

    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, []);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const now = Date.now();
    
    if (lastKeystroke > 0) {
      const diff = now - lastKeystroke;
      if (diff < 2000) {
        const currentWpm = 60000 / diff;
        setWpm(prev => (prev * 0.8) + (currentWpm * 0.2));
      }
    }
    setLastKeystroke(now);

    const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-single-key-press-in-a-laptop-2541.mp3');
    audio.volume = 0.1;
    audio.play().catch(() => {});

    if (input.length > value.length) {
      const deletedChar = input[input.length - 1];
      const newParticle = {
        id: Date.now(),
        x: (chatBarRef.current?.getBoundingClientRect().left || 0) + (input.length * 8),
        y: (chatBarRef.current?.getBoundingClientRect().top || 0),
        char: deletedChar,
        color: theme === Theme.MATRIX ? '#00ff00' : '#3b82f6'
      };
      setTypingParticles(prev => [...prev, newParticle]);
      setTimeout(() => {
        setTypingParticles(prev => prev.filter(p => p.id !== newParticle.id));
      }, 1000);
    }

    if (value.length <= 2065) {
      setInput(value);
      
      const cursorPosition = e.target.selectionStart;
      const textBeforeCursor = value.substring(0, cursorPosition);
      const mentionMatch = textBeforeCursor.match(/@(\w*)$/);
      
      if (mentionMatch) {
        setMentionMenu({ show: true, search: mentionMatch[1] });
        setMentionIndex(0);
      } else {
        setMentionMenu(null);
      }

      if (value.length > 0) {
        const commonPrompts = [
          'how to build a website',
          'what is the meaning of life',
          'tell me a joke',
          'write a poem about space',
          'explain quantum physics',
          'how to code in typescript',
          'what is the weather today',
          'create a react component',
          'tóm tắt nội dung này',
          'dịch sang tiếng việt',
          'giải thích đoạn mã này',
          'viết một bài thơ về tình yêu',
          'cách nấu món phở bò',
          'lịch sử việt nam tóm tắt',
          'thời tiết hôm nay thế nào',
          'kể một câu chuyện cười',
          'viết code python cơ bản',
          'hướng dẫn học lập trình',
          'những địa điểm du lịch đẹp',
          'công thức làm bánh mì'
        ];
        const match = commonPrompts.find(p => p.toLowerCase().startsWith(value.toLowerCase()) && p.length > value.length);
        if (match) {
          setSuggestion(match.slice(value.length));
        } else {
          setSuggestion('');
        }
      } else {
        setSuggestion('');
      }
    }
    
    if (theme === Theme.CYBERPUNK) {
      setKeyFlash(true);
      setTimeout(() => setKeyFlash(false), 100);
    }

    if (theme === Theme.CYBERPUNK) {
      const audio = new Audio('https://www.soundjay.com/button/button-16.mp3');
      audio.volume = 0.1;
      audio.play().catch(() => {});
    }

    if (Math.random() > 0.7) {
      const newParticle = { id: Date.now(), left: Math.random() * 100 };
      setParticles(prev => [...prev.slice(-10), newParticle]);
      setTimeout(() => {
        setParticles(prev => prev.filter(p => p.id !== newParticle.id));
      }, 1000);
    }
  };

  const getMagicChips = () => {
    const text = input.toLowerCase();
    const chips = [];
    if (text.includes('code') || text.includes('lập trình') || text.includes('python') || text.includes('js')) {
      chips.push({ label: '💻 Chế độ Code', action: () => setMode(AIMode.CODE), color: 'text-blue-400 bg-blue-500/10' });
    }
    if (text.includes('ảnh') || text.includes('vẽ') || text.includes('image') || text.includes('tranh')) {
      chips.push({ label: '🎨 Chế độ Sáng tạo', action: () => setMode(AIMode.CREATIVE), color: 'text-purple-400 bg-purple-500/10' });
    }
    if (text.includes('tính') || text.includes('toán') || text.includes('math') || text.includes('giải')) {
      chips.push({ label: '🧮 Chế độ Toán', action: () => setMode(AIMode.MATH), color: 'text-emerald-400 bg-emerald-500/10' });
    }
    if (text.includes('dịch') || text.includes('translate')) {
      chips.push({ label: '🌍 Dịch thuật', action: () => setPromptBuilder({...promptBuilder, task: 'Dịch văn bản sau sang tiếng Việt/Anh...'}), color: 'text-orange-400 bg-orange-500/10' });
    }
    return chips;
  };

  const magicChips = getMagicChips();

  const triggerNuke = (x?: number, y?: number) => {
    setNukeCenter(x && y ? { x, y } : undefined);
    setNukeStage('missile');
    setTimeout(() => {
      setNukeStage('flash');
      setIsUiHidden(true);
    }, 1500);
    setTimeout(() => {
      setNukeStage('explosion');
      setInput(''); 
    }, 1700);
    setTimeout(() => setNukeStage('emp-blackout'), 3000);
    setTimeout(() => setNukeStage('aftermath'), 5000);
    
    setTimeout(() => {
      setNukeStage('idle');
      setTimeout(() => setIsUiHidden(false), 2000);
    }, 8000); 
  };

  const handleClear = () => {
    if (theme === Theme.PIXEL) {
      if (chatBarRef.current) {
        const rect = chatBarRef.current.getBoundingClientRect();
        triggerNuke(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
      return;
    }

    if (theme === Theme.GALAXY) {
      setIsBlackHoleActive(true);
      setTimeout(() => {
        setIsSucking(true); 
        setTimeout(() => {
          setIsSucking(false);
          setIsBlackHoleActive(false);
          setInput('');
          
          setIsShrinking(true);
          
          setTimeout(() => {
            setIsShrinking(false);
            setIsExploding(true);
            
            setSupernovaTrigger(prev => prev + 1);
            
            setTimeout(() => {
              setIsExploding(false);
              setAccretionIntensity(0);
            }, 1000); 
            
          }, 2000); 
          
        }, 4000);
      }, 500);
      return;
    }

    if (theme === Theme.MATRIX) {
      const originalText = input;
      let currentText = originalText.split('');
      setIsMatrixFading(true);
      
      const interval = setInterval(() => {
        let changed = false;
        for (let i = 0; i < Math.max(2, Math.floor(currentText.length / 3)); i++) {
          const index = Math.floor(Math.random() * currentText.length);
          if (currentText[index] !== '0' && currentText[index] !== '1') {
            currentText[index] = Math.random() > 0.5 ? '0' : '1';
            changed = true;
          }
        }
        
        setInput(currentText.join(''));
        
        if (!changed || currentText.every(char => char === '0' || char === '1')) {
          clearInterval(interval);
          setTimeout(() => {
            setInput('');
            setIsMatrixFading(false);
          }, 300);
        }
      }, 30);
      return;
    }

    if (theme === Theme.CYBERPUNK) {
      setIsCyberpunkDeleting(true);
      let currentText = input.split('');
      const specialChars = '!<>-_/[]{}—=+*^?#'.split('');
      
      const interval = setInterval(() => {
        currentText = currentText.map(char => {
          if (Math.random() > 0.8) return ''; 
          if (Math.random() > 0.5) return specialChars[Math.floor(Math.random() * specialChars.length)]; 
          return char;
        }).filter(Boolean); 
        
        setInput(currentText.join(''));
        
        if (currentText.length === 0) {
          clearInterval(interval);
          setInput('');
          setIsCyberpunkDeleting(false);
        }
      }, 50);
      return;
    }

    const originalText = input;
    let currentText = originalText.split('').map(() => Math.random() > 0.5 ? '0' : '1').join('');
    setInput(currentText);

    const interval = 50; 
    const timer = setInterval(() => {
      currentText = currentText.slice(0, -1);
      setInput(currentText);
      
      if (currentText.length === 0) {
        clearInterval(timer);
        setInput('');
      }
    }, interval);
  };

  const handleLanguageChange = async (newLang: Language) => {
    setLanguage(newLang);
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.role === 'assistant' && !isThinking) {
      setIsThinking(true);
      try {
        const translatedContent = await translateMessage(lastMessage.content, newLang);
        setMessages(prev => prev.map(m => 
          m.id === lastMessage.id ? { ...m, content: translatedContent } : m
        ));
      } catch (err) {
        console.error("Trans error");
      } finally {
        setIsThinking(false);
      }
    }
  };

  const evaluateMathLocally = (expr: string): string | null => {
    const cleanExpr = expr.toLowerCase().trim();
    
    const localeMap: Record<Language, string> = {
      [Language.ENGLISH]: 'en-US',
      [Language.SPANISH]: 'es-ES',
      [Language.FRENCH]: 'fr-FR',
      [Language.GERMAN]: 'de-DE',
      [Language.CHINESE]: 'zh-CN',
      [Language.JAPANESE]: 'ja-JP',
      [Language.VIETNAMESE]: 'vi-VN'
    };
    const currentLocale = localeMap[language] || 'en-US';

    const isDirectTimeQuery = (cleanExpr.startsWith('mấy giờ') || cleanExpr.startsWith('giờ hiện tại') || cleanExpr.startsWith('time') || cleanExpr.startsWith('current time'));
    const isDirectDateQuery = (cleanExpr.startsWith('ngày mấy') || cleanExpr.startsWith('hôm nay là ngày') || cleanExpr.startsWith('date') || cleanExpr.startsWith('today date'));

    if (isDirectTimeQuery) {
      return new Date().toLocaleTimeString(currentLocale);
    }
    if (isDirectDateQuery) {
      return new Date().toLocaleDateString(currentLocale);
    }

    const mathRegex = /^[0-9+\-*/().\s,^sin|cos|tan|sqrt|log|pow|pi|e]*$/;
    if (!mathRegex.test(cleanExpr)) return null;
    
    if (!/[0-9]/.test(cleanExpr) || (!/[+\-*/^()]/.test(cleanExpr) && !/(sin|cos|tan|sqrt|log|pow|pi|e)/.test(cleanExpr))) return null;

    try {
      let jsExpr = cleanExpr
        .replace(/pi/g, 'Math.PI')
        .replace(/e/g, 'Math.E')
        .replace(/sin\(/g, 'Math.sin(')
        .replace(/cos\(/g, 'Math.cos(')
        .replace(/tan\(/g, 'Math.tan(')
        .replace(/sqrt\(/g, 'Math.sqrt(')
        .replace(/log\(/g, 'Math.log(')
        .replace(/pow\(/g, 'Math.pow(')
        .replace(/\^/g, '**');

      const result = new Function(`return ${jsExpr}`)();
      if (typeof result === 'number' && isFinite(result)) {
        return result.toLocaleString(currentLocale);
      }
    } catch (e) {
      return null;
    }
    return null;
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Trình duyệt không hỗ trợ nhận diện giọng nói.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === Language.VIETNAMESE ? 'vi-VN' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev + ' ' + transcript);
    };
    recognition.start();
  };
  const activeChat = chats.find(c => c.id === activeChatId);
  const currentMessages = activeChat ? activeChat.messages : messages;

  const nukeTheConversation = () => {
    triggerNuke();
    handleClear();
  };

  const createNewChat = (folderId?: string) => {
    const newChat: Chat = {
      id: Date.now().toString(),
      title: 'Cuộc trò chuyện mới',
      messages: [],
      folderId,
      mode: defaultAIMode,
      language,
      lastTimestamp: Date.now()
    };
    setChats(prev => [newChat, ...prev]);
    setActiveChatId(newChat.id);
    setMessages([]);
    setMode(defaultAIMode);
    clearChatMemory();
  };

  const selectChat = (chatId: string) => {
    const chat = chats.find(c => c.id === chatId);
    if (chat) {
      setActiveChatId(chatId);
      setMessages(chat.messages);
      setMode(chat.mode);
      setLanguage(chat.language);
      clearChatMemory();
    }
  };

  const deleteChat = (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (theme === Theme.MATRIX) {
      const chat = chats.find(c => c.id === chatId);
      if (chat) {
        setDeletingChatId(chatId);
        let iterations = 0;
        const totalChars = chat.title.length;
        
        const interval = setInterval(() => {
          setBinaryTitle(chat.title.split('').map((char, index) => {
            if (index < iterations) {
              return Math.random() > 0.5 ? '0' : '1';
            }
            return char;
          }).join(''));
          iterations += 1;
          
          if (iterations > totalChars + 5) {
            clearInterval(interval);
            setIsMatrixFading(true);
            setTimeout(() => {
              setChats(prev => prev.filter(c => c.id !== chatId));
              setActiveChatId(prev => {
                if (prev === chatId) {
                  setMessages([]);
                  clearChatMemory();
                  return null;
                }
                return prev;
              });
              setDeletingChatId(null);
              setIsMatrixFading(false);
            }, 600);
          }
        }, 30);
      }
    } else if (theme === Theme.CYBERPUNK) {
      const chat = chats.find(c => c.id === chatId);
      if (chat) {
        setDeletingChatId(chatId);
        let currentText = chat.title.split('');
        
        const interval = setInterval(() => {
          currentText = currentText.filter(() => Math.random() > 0.15);
          
          setBinaryTitle(currentText.join(''));
          
          if (currentText.length === 0) {
            clearInterval(interval);
            setChats(prev => prev.filter(c => c.id !== chatId));
            setActiveChatId(prev => {
              if (prev === chatId) {
                setMessages([]);
                clearChatMemory();
                return null;
              }
              return prev;
            });
            setDeletingChatId(null);
          }
        }, 30);
      }
    } else {
      setChats(prev => prev.filter(c => c.id !== chatId));
      setActiveChatId(prev => {
        if (prev === chatId) {
          setMessages([]);
          clearChatMemory();
          return null;
        }
        return prev;
      });
    }
  };

  const moveChatToFolder = (chatId: string, folderId: string | undefined) => {
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, folderId } : c));
  };

  const renameChat = (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const chat = chats.find(c => c.id === chatId);
    const newTitle = prompt(t.renameChatPrompt, chat?.title);
    if (newTitle) {
      setChats(prev => prev.map(c => c.id === chatId ? { ...c, title: newTitle } : c));
    }
  };

  const renameFolder = (folderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const folder = folders.find(f => f.id === folderId);
    const newName = prompt(t.renameFolderPrompt, folder?.name);
    if (newName) {
      setFolders(prev => prev.map(f => f.id === folderId ? { ...f, name: newName } : f));
    }
  };

  const createFolder = (name: string) => {
    const newFolder: Folder = {
      id: Date.now().toString(),
      name,
      color: `#${Math.floor(Math.random()*16777215).toString(16)}`
    };
    setFolders(prev => [...prev, newFolder]);
  };

  const deleteFolder = (folderId: string) => {
    setFolders(prev => prev.filter(f => f.id !== folderId));
    setChats(prev => prev.map(c => c.folderId === folderId ? { ...c, folderId: undefined } : c));
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);

    if (over && active.id !== over.id) {
      const activeId = active.id as string;
      const overId = over.id as string;

      const isOverFolder = folders.some(f => f.id === overId);
      if (isOverFolder) {
        moveChatToFolder(activeId, overId);
        addTerminalLog(`SYSTEM: Thread moved to cluster [${overId}]`, 'neural');
      } else {
        const oldIndex = chats.findIndex(c => c.id === activeId);
        const newIndex = chats.findIndex(c => c.id === overId);
        if (oldIndex !== -1 && newIndex !== -1) {
          setChats(prev => arrayMove(prev, oldIndex, newIndex));
        }
      }
    }
  };

  const handleChatMouseMove = (e: React.MouseEvent) => {
    const rect = chatBarRef.current?.getBoundingClientRect();
    if (rect) {
      setChatMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
  };

  const handleChatClick = (e: React.MouseEvent) => {
    const rect = chatBarRef.current?.getBoundingClientRect();
    if (rect) {
      const newRipple = {
        id: Date.now(),
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
      setRipples(prev => [...prev, newRipple]);
      setTimeout(() => {
        setRipples(prev => prev.filter(r => r.id !== newRipple.id));
      }, 600);
    }
  };

  const startCharge = () => {
    if (!input.trim() || isSending) return;
    const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-sci-fi-power-up-recharge-1721.mp3');
    audio.volume = 0.2;
    audio.play().catch(() => {});
    
    chargeTimerRef.current = setInterval(() => {
      setChargeProgress(prev => {
        if (prev >= 100) {
          clearInterval(chargeTimerRef.current!);
          return 100;
        }
        return prev + 5;
      });
    }, 50);
  };

  const endCharge = () => {
    if (chargeTimerRef.current) {
      clearInterval(chargeTimerRef.current);
      if (chargeProgress >= 100) {
        handleSend();
      }
      setChargeProgress(0);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' && suggestion) {
      e.preventDefault();
      setInput(input + suggestion);
      setSuggestion('');
    }
    if (e.key === 'Enter' && mentionMenu && mentionMenu.show) {
      e.preventDefault();
      const assistants = messages.filter(m => m.role === 'assistant');
      const mention = assistants[assistants.length - 1 - mentionIndex]?.content.slice(0, 30);
      if (mention) {
        const before = input.substring(0, input.lastIndexOf('@'));
        setInput(before + `@Ref: "${mention}..." `);
        setMentionMenu(null);
      }
      return;
    }
    if (e.key === 'ArrowUp' && mentionMenu && mentionMenu.show) {
      e.preventDefault();
      setMentionIndex(prev => Math.max(0, prev - 1));
      return;
    }
    if (e.key === 'ArrowDown' && mentionMenu && mentionMenu.show) {
      e.preventDefault();
      const count = messages.filter(m => m.role === 'assistant').length;
      setMentionIndex(prev => Math.min(Math.max(0, count - 1), prev + 1));
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    } else if (e.key.length === 1) {
      const rect = chatBarRef.current?.getBoundingClientRect();
      if (rect) {
        const target = e.target as HTMLTextAreaElement;
        const textBeforeCursor = target.value.substring(0, target.selectionStart);
        const lines = textBeforeCursor.split('\n');
        const currentLine = lines[lines.length - 1];
        
        const charWidth = 8;
        const lineHeight = 24;
        const paddingLeft = 48;
        const paddingTop = 20;
        
        const x = rect.left + paddingLeft + (currentLine.length * charWidth) % (rect.width - paddingLeft * 2);
        const y = rect.top + paddingTop + (lines.length - 1) * lineHeight;

        let color = '#3b82f6';
        if (theme === Theme.MATRIX) color = '#10b981';
        else if (theme === Theme.CYBERPUNK) color = '#f472b6';
        else if (theme === Theme.GALAXY) color = '#a855f7';
        else if (theme === Theme.PIXEL) color = '#eab308';

        for (let i = 0; i < 2; i++) {
          const newParticle = {
            id: Date.now() + Math.random(),
            x: x + (Math.random() - 0.5) * 15,
            y: y + (Math.random() - 0.5) * 10,
            char: e.key === ' ' ? '•' : e.key,
            color
          };
          setTypingParticles(prev => [...prev, newParticle]);
          setTimeout(() => {
            setTypingParticles(prev => prev.filter(p => p.id !== newParticle.id));
          }, 1200);
        }
      }
    }
  };

  const handleSend = async (textOverride?: string) => {
    const textBase = textOverride || input.trim();
    if (!textBase || isThinking) return;

    let trimmedInput = textBase;
    if (replyTo) {
      trimmedInput = `[QUOTE: "${replyTo.text}"]\n\n${textBase}`;
    }

    addTerminalLog(`Ý định của Bạn: "${textBase.slice(0, 50)}${textBase.length > 50 ? '...' : ''}"`, 'info');

    setIsSending(true);
    setReplyTo(null);
    setTimeout(() => setIsSending(false), 600);

    const now = Date.now();
    const currentMinute = Math.floor(now / 60000);
    
    if (rpm.lastMinute !== currentMinute) {
      setRpm({ count30: 0, count25: 0, lastMinute: currentMinute });
    }

    let currentChatId = activeChatId;
    if (!currentChatId) {
      const newChat: Chat = {
        id: Date.now().toString(),
        title: trimmedInput.slice(0, 30) + (trimmedInput.length > 30 ? '...' : ''),
        messages: [],
        mode,
        language,
        lastTimestamp: Date.now()
      };
      setChats(prev => [newChat, ...prev]);
      setActiveChatId(newChat.id);
      currentChatId = newChat.id;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmedInput,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachments([]);

    const localResult = evaluateMathLocally(trimmedInput);
    if (localResult && attachments.length === 0) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `🔢 **${t.mathResult}** ${localResult}`,
        timestamp: Date.now()
      }]);
      return;
    }

    if (theme === Theme.GALAXY && window.innerWidth > 768) {
      setIsWarping(true);
      setTimeout(() => setIsWarping(false), 500);
    }

    setIsThinking(true);
    const controller = new AbortController();
    setAbortController(controller);

    let assistantContent = '';
    let currentSources: GroundingSource[] = [];
    const assistantId = (Date.now() + 1).toString();

    try {
      const stream = sendMessageStream(trimmedInput, messages, mode, language, attachments, controller.signal, isEcoMode, currentModel, isApiOnline);
      
      setMessages(prev => [...prev, {
        id: assistantId,
        role: 'assistant',
        content: '',
        thought: '',
        timestamp: Date.now()
      }]);

      setIsAssistantResponding(true);
      let assistantThought = '';
      for await (const chunk of stream) {
        const c = chunk as any;
        
        if (c.isLearned !== undefined || c.isUsedLocal !== undefined) {
          setMessages(prev => prev.map(m => 
            m.id === assistantId ? { 
              ...m, 
              isLearned: c.isLearned ?? m.isLearned,
              isUsedLocal: c.isUsedLocal ?? m.isUsedLocal
            } : m
          ));
        }

        if (c.terminalLogs && c.terminalLogs.length > 0) {
          c.terminalLogs.forEach((l: any) => {
            if (user?.role === 'admin') {
              addTerminalLog(l.message, l.type);
            } else if (l.type === 'info' || l.type === 'warn' || l.type === 'error') {
              const cleanerMsg = l.message
                .replace(/\[SOURCE: CLOUD_API\]/g, '')
                .replace(/via TM AI\./g, '')
                .trim();
              if (cleanerMsg) addTerminalLog(cleanerMsg, l.type);
            }
          });
        }

        if (c.text) {
          assistantContent += c.text;
        }
        assistantThought += c.thought || '';
        
        if (c.sources && c.sources.length > 0) {
          currentSources = [...currentSources, ...c.sources];
          currentSources = Array.from(new Map(currentSources.map(item => [item.uri, item])).values());
        }

        setMessages(prev => prev.map(m => 
          m.id === assistantId ? { ...m, content: assistantContent, thought: assistantThought, groundingSources: currentSources } : m
        ));
      }
      setIsAssistantResponding(false);

      const suggestionMatch = assistantContent.match(/\[SUGGESTIONS: (.*?)\]/);
      if (suggestionMatch) {
        const suggestions = suggestionMatch[1].split(',').map(s => s.trim()).filter(s => s.length > 0);
        
        setMessages(prev => prev.map(m => 
          m.id === assistantId ? { 
            ...m, 
            content: assistantContent.replace(/\[SUGGESTIONS: .*?\]/, '').trim(),
            suggestedQuestions: suggestions
          } : m
        ));
      }

    } catch (err: any) {
      console.error(err);
      let errorMessage = `⚠️ ${t.coreConnectionFailed}: ${err.message || 'Unknown error'}`;
      
      if (err.message?.includes('429') || err.message?.includes('quota')) {
        const countdownEnd = now + 60000 - (now % 60000);
        errorMessage = `⚠️ **${t.serverOverload}**\n\n${t.serverOverloadDetail || 'Hệ thống đang ở đỉnh tải (Quota Exceeded). Mình đã tự động kích hoạt **TheMaster Neural Fallback** để hỗ trợ bạn bằng lõi kiến thức sẵn có.'}`;
        
        setIsOverloadActive(true);
        setTimeout(() => setIsOverloadActive(false), 3000);
        if (user?.role === 'admin') {
          addTerminalLog(`[QUOTA_LIMIT] API RESOURCE_EXHAUSTED. Metamorphosis mode: LOCAL.`, 'error');
        }
      }

      setMessages(prev => prev.map(m => 
        m.id === assistantId ? { ...m, content: errorMessage, countdownEnd: err.message?.includes('429') ? now + 60000 - (now % 60000) : undefined } : m
      ));
    } finally {
      setIsThinking(false);
      setAbortController(null);
    }
  };

  const handleStop = () => {
    if (abortController) {
      abortController.abort();
      setIsThinking(false);
      setAbortController(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      const newAttachment: Attachment = {
        id: Math.random().toString(36).substring(7),
        name: file.name,
        type: file.type.startsWith('image/') ? 'image' : 'file',
        mimeType: file.type,
        size: file.size,
        data: base64
      };
      setAttachments(prev => {
        const updated = [...prev, newAttachment];
        if (updated.filter(a => a.type === 'image').length > 5) {
          addTerminalLog(`[VISION_SYNC] Processing ${updated.filter(a => a.type === 'image').length} images. Capacity: HIGH.`, 'neural');
        }
        return updated;
      });
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            const base64 = result.split(',')[1];
            const newAttachment: Attachment = {
              id: Math.random().toString(36).substring(7),
              name: `pasted-image-${Date.now()}.png`,
              type: 'image',
              mimeType: file.type,
              size: file.size,
              data: base64
            };
            setAttachments(prev => {
              const updated = [...prev, newAttachment];
              if (updated.filter(a => a.type === 'image').length > 5) {
                addTerminalLog(`[VISION_SYNC] Processing ${updated.filter(a => a.type === 'image').length} images. Capacity: HIGH.`, 'neural');
              }
              return updated;
            });
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleVote = (id: string) => {
    setVotes(prev => ({
      ...prev,
      [id]: (prev[id] || 0) + 1
    }));
  };

  const UPCOMING_UPDATES = [
    { id: 'voice', ...t.updates.voice },
    { id: 'vision', ...t.updates.vision },
    { id: 'workspace', ...t.updates.workspace },
    { id: 'memory', ...t.updates.memory },
    { id: 'plugins', ...t.updates.plugins },
    { id: 'code_interpreter', ...t.updates.code_interpreter },
    { id: 'search_plus', ...t.updates.search_plus },
    { id: 'mobile_app', ...t.updates.mobile_app }
  ];

  const handlePromptBuilderSend = () => {
    const { role, context, task, constraints, format } = promptBuilder;
    if (!task.trim()) return;

    const structuredPrompt = `
[ROLE]: ${role || 'AI Assistant'}
[CONTEXT]: ${context || 'General conversation'}
[TASK]: ${task}
[CONSTRAINTS]: ${constraints || 'None'}
[FORMAT]: ${format || 'Standard response'}
`.trim();

    setInput(structuredPrompt);
    setIsPromptBuilderActive(false);
    setPromptBuilder({ role: '', context: '', task: '', constraints: '', format: '' });
  };

  const handleChatBarMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!chatBarRef.current) return;
    const rect = chatBarRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -5;
    const rotateY = ((x - centerX) / centerX) * 5;
    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`,
      transition: 'transform 0.1s'
    });
  };

  const handleChatBarMouseLeave = () => {
    setTiltStyle({
      transform: `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`,
      transition: 'transform 0.5s ease-out'
    });
  };

  const handleChatBarKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    } else if (e.key.length === 1) {
      const rect = chatBarRef.current?.getBoundingClientRect();
      if (rect) {
        const target = e.target as HTMLTextAreaElement;
        const textBeforeCursor = target.value.substring(0, target.selectionStart);
        const lines = textBeforeCursor.split('\n');
        const currentLine = lines[lines.length - 1];
        
        const charWidth = 8;
        const lineHeight = 24;
        const paddingLeft = 24;
        const paddingTop = 24;
        
        const x = paddingLeft + (currentLine.length * charWidth) % (rect.width - paddingLeft * 2);
        const y = paddingTop + (lines.length - 1) * lineHeight;

        let color = 'text-blue-400';
        if (theme === Theme.MATRIX) color = 'text-green-500';
        else if (theme === Theme.CYBERPUNK) color = 'text-pink-500';
        else if (theme === Theme.GALAXY) color = 'text-purple-400';
        else if (theme === Theme.PIXEL) color = 'text-yellow-400';

        const newParticle = { id: Date.now() + Math.random(), x, y, char: e.key, color };
        setTypingParticles(prev => [...prev, newParticle]);
        setTimeout(() => {
          setTypingParticles(prev => prev.filter(p => p.id !== newParticle.id));
        }, 1000);
      }
    }
  };

  if (isIntroActive) {
    return (
      <div className="fixed inset-0 z-50 bg-primary flex flex-col items-center justify-center">
        <div className="relative w-28 h-28 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-[2.5rem] flex items-center justify-center text-4xl font-black text-white shadow-[0_0_60px_rgba(37,99,235,0.4)] animate-pulse">
          TM
        </div>
        <div className="mt-8 text-3xl font-black tracking-tighter text-text-primary font-mono uppercase">
          {introText}
        </div>
      </div>
    );
  }

  if (isAuthModalOpen) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-primary p-4 overflow-auto">
        <Auth onSuccess={handleAuthSuccess} onCancel={() => setIsAuthModalOpen(false)} />
      </div>
    );
  }

  return (
    <div className={`flex h-screen z-0 ${(theme === Theme.GALAXY || theme === Theme.PIXEL) ? 'bg-transparent' : 'bg-primary'} ${theme === Theme.PIXEL ? 'pixel-theme' : ''} text-text-primary overflow-hidden font-sans transition-colors duration-300 relative ${(isSucking || isShrinking || isExploding || nukeStage === 'explosion') ? 'singularity-shake nuke-shake-active' : ''} ${nukeStage === 'missile' ? 'static-glitch' : ''} ${nukeStage === 'explosion' ? 'shockwave-distortion chromatic-aberration' : ''} ${nukeStage === 'emp-blackout' ? 'emp-blackout' : ''} ${nukeStage === 'aftermath' ? 'toxic-glow' : ''} ${(nukeStage === 'explosion' || nukeStage === 'emp-blackout' || nukeStage === 'aftermath') ? 'thermal-burn' : ''}`}>
      {theme === Theme.PIXEL && (
        <>
          <NuclearFallout 
            stage={nukeStage} 
            center={nukeCenter}
          />
          {nukeStage === 'flash' && <div className="fixed inset-0 bg-white z-[10000] animate-flash-white" />}
        </>
      )}

      {typingParticles.map(p => (
        <div 
          key={p.id}
          className="fixed pointer-events-none z-[10000] font-mono text-lg animate-matrix-char-fall"
          style={{ left: p.x, top: p.y, color: p.color }}
        >
          {p.char}
        </div>
      ))}
      
      {isBlackHoleActive && (
        <div className={`singularity ${isShrinking ? 'black-hole-shrink' : ''}`} />
      )}

      {theme === Theme.CYBERPUNK && progress > 0 && (
        <div className="fixed top-0 left-0 h-1 bg-gradient-to-r from-red-500 via-yellow-500 via-green-500 via-blue-500 to-purple-500 z-[100] transition-all duration-300" style={{ width: `${progress}%` }} />
      )}

      {mouseTrail.map(t => (
        <div 
          key={t.id} 
          className="fixed pointer-events-none w-2 h-2 rounded-full z-[9999] animate-ping"
          style={{ left: t.x, top: t.y, backgroundColor: t.color, boxShadow: `0 0 10px ${t.color}` }}
        />
      ))}

      <div className={`fixed inset-0 -z-10 mesh-gradient-bg transition-opacity duration-1000 ${isThinking ? 'thinking opacity-40' : 'opacity-20'}`}></div>
      
      {(isMatrixMode || theme === Theme.MATRIX) && <MatrixRain />}

      {theme === Theme.GALAXY && <GalaxyBackground scrollOffset={scrollOffset} isWarping={isWarping} isBlackHoleActive={isBlackHoleActive} isShrinking={isShrinking} accretionIntensity={accretionIntensity} supernovaTrigger={supernovaTrigger} isThinking={isThinking} isAssistantResponding={isAssistantResponding} />}

      {theme === Theme.PIXEL && (
        <>
          <div className="pixel-bg" />
          <div className="pixel-stars" />
          <div className="pixel-clouds" />
          <div className="pixel-mountains" />
          <div className="shooting-star" />
          <div className="pixel-overlay" />
          <div className="scanline" />
        </>
      )}

      {isZenMode && (
        <button 
          onClick={() => setIsZenMode(false)}
          className="fixed top-4 right-4 z-50 p-3 rounded-[2rem] bg-white/10 backdrop-blur-md hover:bg-white/20 text-text-secondary hover:text-text-primary transition-all shadow-xl animate-in fade-in zoom-in flex items-center gap-2 border border-white/10"
          title="Exit Focus Mode"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
          <span className="text-[10px] pr-2 font-black uppercase tracking-widest">Exit Focus Mode</span>
        </button>
      )}

      <AnimatePresence>
        {isMemoryOpen && memoryData && (
          <MemoryVisualizer 
            nodes={memoryData.nodes}
            stats={memoryData.stats}
            onClose={() => setIsMemoryOpen(false)}
            onPrune={(id) => {
              deleteMemoryNode(id);
              setMemoryData(getMemoryData() as any);
            }}
            onTag={(id, tag) => {
              tagMemoryNode(id, tag);
              setMemoryData(getMemoryData() as any);
            }}
            onOpenInjector={() => setIsKnowledgeModalOpen(true)}
            theme={theme}
            addTerminalLog={addTerminalLog}
          />
        )}
      </AnimatePresence>

      <div className={`flex flex-1 overflow-hidden transition-all duration-[1000ms] ease-out ${isUiHidden ? 'opacity-0 scale-95 blur-2xl pointer-events-none' : 'opacity-100 scale-100 blur-0'}`}>
        <Sidebar 
          user={user}
          isOpen={isSidebarOpen}
          chats={chats}
          folders={folders}
          activeChatId={activeChatId}
          deletingChatId={deletingChatId}
          binaryTitle={binaryTitle}
          theme={theme}
          chatSearch={chatSearch}
          chatSearchMode={chatSearchMode}
          onNewChat={() => createNewChat()}
          onSelectChat={selectChat}
          onRenameChat={renameChat}
          onDeleteChat={deleteChat}
          onRenameFolder={renameFolder}
          onDeleteFolder={deleteFolder}
          onChatSearchChange={setChatSearch}
          onChatSearchModeChange={setChatSearchMode}
          onLogout={handleLogout}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onSync={syncToCloud}
          onClearHistory={() => setChats([])}
          onDragEnd={handleDragEnd}
          onDragStart={handleDragStart}
          filteredChats={filteredChats}
          onCloseSidebar={() => setIsSidebarOpen(false)}
        />

        <main className={`flex-1 flex flex-col relative min-w-0 bg-transparent ${theme === Theme.MATRIX ? 'matrix phosphor-glow' : ''}`}>
          <AnimatePresence>
            {isModeChanging && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.15, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8 }}
                className={`fixed inset-0 pointer-events-none z-[100] bg-gradient-to-br ${modeStyles.glow}`}
              />
            )}
          </AnimatePresence>

          {theme === Theme.MATRIX && <Scanlines />}
          
          {theme === Theme.MATRIX && (
            <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
              <div className="absolute top-4 left-24 font-mono text-[9px] text-emerald-500/40 uppercase tracking-[0.2em] animate-pulse hidden lg:block">
                Hệ thống: Hoạt động | Logic: TheMaster OS v3.1 Flash
              </div>
              <div className="absolute top-[30px] left-24 font-mono text-[8px] text-emerald-500/30 uppercase tracking-[0.1em] hidden lg:block">
                Observability Terminal: ${isTerminalOpen ? 'ONLINE' : 'MINIMIZED (ALT+T)'}
              </div>
              <div className="absolute bottom-6 right-8 font-mono text-[9px] text-emerald-500/40 uppercase tracking-[0.2em] hidden lg:block">
                Status: Memory Augmented | Learning: Online
              </div>
            </div>
          )}

          <AnimatePresence>
            {user?.role === 'admin' && !isTerminalOpen && (
              <motion.button
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={() => setIsTerminalOpen(true)}
                className="fixed top-6 right-6 z-[100] w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:scale-110 active:scale-95 transition-transform"
              >
                <div className="absolute inset-0 rounded-full border border-emerald-500 animate-ping opacity-20" />
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>
              </motion.button>
            )}

            {user?.role === 'admin' && isTerminalOpen && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0, x: 100, y: -100 }}
                animate={{ 
                  scale: 1, 
                  opacity: 1, 
                  x: isOverloadActive ? [0, -5, 5, -5, 0] : 0, 
                  y: isOverloadActive ? [0, 5, -5, 5, 0] : 0 
                }}
                exit={{ scale: 0.8, opacity: 0, x: 100, y: -100 }}
                transition={isOverloadActive ? { duration: 0.1, repeat: Infinity } : { type: 'spring', damping: 20, stiffness: 150 }}
                className="fixed top-6 right-6 w-[400px] max-w-[90vw] h-[500px] max-h-[70vh] bg-black/90 border border-emerald-500/40 z-[100] shadow-[0_20px_50px_rgba(0,0,0,1),0_0_20px_rgba(16,185,129,0.1)] rounded-2xl font-mono flex flex-col overflow-hidden backdrop-blur-xl"
              >
                <div className="flex items-center justify-between px-4 py-3 bg-emerald-500/10 border-emerald-500/20">
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${isOverloadActive ? 'bg-red-500 animate-ping' : 'bg-red-500/30'}`} />
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/30" />
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/30" />
                    </div>
                    <span className="text-emerald-500 text-[10px] font-black tracking-[0.3em] uppercase">SYSTEM_KERNEL_V13</span>
                  </div>
                  <button onClick={() => setIsTerminalOpen(false)} className="p-1 hover:bg-emerald-500/20 rounded-lg text-emerald-500/50 hover:text-emerald-500 transition-all">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  </button>
                </div>

                <div className="absolute inset-0 pointer-events-none opacity-[0.05] overflow-hidden z-0">
                  <div className="flex justify-around w-full h-full">
                    {[...Array(10)].map((_, i) => (
                      <div key={i} className="text-emerald-500 text-[8px] animate-matrix-drop" style={{ animationDelay: `${i * 0.5}s` }}>
                        {Array.from({ length: 40 }).map(() => Math.floor(Math.random() * 2)).join('\n')}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-1.5 scrollbar-hide text-[10px] relative z-0">
                  {terminalLogs.length === 0 && (
                    <div className="text-emerald-500/20 animate-pulse mt-10 text-center uppercase tracking-widest italic">
                      Waiting for incoming signals...
                    </div>
                  )}
                  {terminalLogs.map(log => (
                    <div key={log.id} className="flex gap-2.5 leading-relaxed group">
                      <span className="text-emerald-500/20 font-light select-none group-hover:text-emerald-500/40 transition-colors">{'>>'}</span>
                      <span className={`
                        break-words
                        ${log.type === 'error' ? 'text-red-500 text-shadow-red' : ''}
                        ${log.type === 'warn' ? 'text-amber-500' : ''}
                        ${log.type === 'info' ? 'text-blue-400' : ''}
                        ${log.type === 'neural' ? 'text-fuchsia-400 opacity-90' : ''}
                        ${log.type === 'system' ? 'text-emerald-400 font-bold' : ''}
                        ${log.type === 'logic' ? 'text-cyan-400 italic' : ''}
                      `}>
                        {log.message}
                      </span>
                    </div>
                  ))}
                  <div ref={terminalEndRef} />
                </div>

                <div className="p-4 bg-black/60 border-t border-emerald-500/10 flex items-center gap-3">
                  <span className="text-emerald-500 animate-pulse font-black">#</span>
                  <input 
                    type="text" 
                    placeholder="ENTER KERNEL COMMAND..."
                    className="flex-1 bg-transparent border-none outline-none text-emerald-500 text-[10px] placeholder:text-emerald-500/10 font-bold tracking-widest uppercase"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleTerminalCommand(e.currentTarget.value);
                        e.currentTarget.value = '';
                      }
                    }}
                    autoFocus
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isNeuralTreeOpen && (
              <NeuralTree 
                key={nodeUpdate}
                nodes={brain.getMemoryNodes()} 
                onClose={() => setIsNeuralTreeOpen(false)} 
                onDeleteNode={(id) => {
                  brain.deleteNode(id);
                  setNodeUpdate(prev => prev + 1);
                  addTerminalLog(`[BRAIN_MOD] Neuron ${id} pruned from synaptic structure.`, 'warn');
                }}
              />
            )}
          </AnimatePresence>

          <header className={`shrink-0 h-20 border-b border-white/5 flex items-center justify-between px-8 relative z-30 transition-all duration-300 ${isZenMode ? 'opacity-0 -translate-y-full pointer-events-none' : 'opacity-100 translate-y-0'}`}>
              <div className="flex items-center gap-6">
                <button 
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
                  className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all flex items-center justify-center text-text-primary"
                  title={isSidebarOpen ? "Tắt sidebar" : "Mở sidebar"}
                >
                  {isSidebarOpen ? (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="3" y1="12" x2="21" y2="12"></line>
                      <line x1="3" y1="6" x2="21" y2="6"></line>
                      <line x1="3" y1="18" x2="21" y2="18"></line>
                    </svg>
                  )}
                </button>
                {/* Header title removed per user request */}
              </div>

              <div className="flex items-center gap-3">
                 {/* Mode Switcher Dropdown */}
                 <div className="relative">
                    <button
                      onClick={() => setIsModeMenuOpen(!isModeMenuOpen)}
                      className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-[9px] font-black uppercase tracking-widest text-text-primary transition-all shadow-lg active:scale-95"
                      title="Chọn chế độ hoạt động"
                    >
                      {defaultAIMode === AIMode.CODE ? (
                        <span className="font-mono font-black text-xs text-blue-400">&lt;/&gt;</span>
                      ) : defaultAIMode === AIMode.MATH ? (
                        <span className="font-mono font-black text-xs text-amber-400">&radic;x</span>
                      ) : defaultAIMode === AIMode.CHAT ? (
                        <MessageSquare size={13} className="text-emerald-400" />
                      ) : defaultAIMode === AIMode.DEEP ? (
                        <Cpu size={13} className="text-purple-400" />
                      ) : defaultAIMode === AIMode.FAST ? (
                        <Zap size={13} className="text-yellow-400" />
                      ) : defaultAIMode === AIMode.CREATIVE ? (
                        <Palette size={13} className="text-pink-400" />
                      ) : defaultAIMode === AIMode.TRADING ? (
                        <Activity size={13} className="text-emerald-400" />
                      ) : (
                        <Search size={13} className="text-cyan-400" />
                      )}
                      <span>{t.modes[defaultAIMode]}</span>
                    </button>

                    {isModeMenuOpen && (
                      <div className="absolute top-full right-0 mt-2 w-48 bg-secondary rounded-2xl shadow-2xl py-2 z-50 overflow-hidden border border-white/5 animate-in slide-in-from-top-2 duration-200">
                        {(Object.values(AIMode) as AIMode[]).map((m) => (
                          <button
                            key={m}
                            onClick={() => {
                              setDefaultAIMode(m);
                              setIsModeMenuOpen(false);
                              addTerminalLog(`[SYSTEM] Chuyển đổi chế độ hoạt động sang: ${m}`, 'system');
                            }}
                            className={`w-full text-left px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-2.5 ${defaultAIMode === m ? 'text-blue-400 bg-blue-500/5' : 'text-text-secondary hover:bg-tertiary hover:text-text-primary'}`}
                          >
                            <span className="w-5 flex items-center justify-center">
                              {m === AIMode.CODE ? (
                                <span className="font-mono font-black text-xs text-blue-400">&lt;/&gt;</span>
                              ) : m === AIMode.MATH ? (
                                <span className="font-mono font-black text-xs text-amber-400">&radic;x</span>
                              ) : m === AIMode.CHAT ? (
                                <MessageSquare size={13} className="text-emerald-400" />
                              ) : m === AIMode.DEEP ? (
                                <Cpu size={13} className="text-purple-400" />
                              ) : m === AIMode.FAST ? (
                                <Zap size={13} className="text-yellow-400" />
                              ) : m === AIMode.CREATIVE ? (
                                <Palette size={13} className="text-pink-400" />
                              ) : m === AIMode.TRADING ? (
                                <Activity size={13} className="text-emerald-400" />
                              ) : (
                                <Search size={13} className="text-cyan-400" />
                              )}
                            </span>
                            <span>{t.modes[m]}</span>
                          </button>
                        ))}
                      </div>
                    )}
                 </div>

                 {/* Language Selector Dropdown */}
                 <div className="relative">
                    <button
                      onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                      className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-text-primary transition-all flex items-center justify-center"
                      title="Chọn ngôn ngữ / Language Select"
                    >
                      <Globe size={16} />
                    </button>
                    {isLanguageMenuOpen && (
                      <div className="absolute top-full right-0 mt-2 w-48 bg-secondary rounded-2xl shadow-2xl py-2 z-50 overflow-hidden border border-white/5 animate-in slide-in-from-top-2 duration-200">
                        {Object.values(Language).map((langItem) => (
                          <button
                            key={langItem}
                            onClick={() => {
                              handleLanguageChange(langItem);
                              setIsLanguageMenuOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-between ${language === langItem ? 'text-blue-400 bg-blue-500/5' : 'text-text-secondary hover:bg-tertiary hover:text-text-primary'}`}
                          >
                            <span>{t.languages[langItem]}</span>
                            {language === langItem && (
                              <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                 </div>

                 {/* Background Music Toggle Button */}
                 <div className="relative flex items-center">
                    <button
                      onClick={() => setIsMusicPlaying(!isMusicPlaying)}
                      className={`p-2.5 rounded-xl border border-white/5 transition-all flex items-center justify-center relative group ${
                        isMusicPlaying 
                          ? 'bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border-blue-500/20' 
                          : 'bg-white/5 hover:bg-white/10 text-text-secondary hover:text-text-primary'
                      }`}
                      title={isMusicPlaying ? "Tắt nhạc nền (YouTube)" : "Bật nhạc nền (YouTube)"}
                    >
                      {isMusicPlaying ? (
                        <>
                          <Volume2 size={16} className="animate-pulse" />
                          <span className="absolute -top-1 -right-1 flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-400"></span>
                          </span>
                        </>
                      ) : (
                        <VolumeX size={16} />
                      )}
                    </button>
                 </div>

                 <div className="h-6 w-[1px] bg-white/5 mx-1" />

                 <div className="flex items-center gap-2">
                    <button onClick={() => setIsTerminalOpen(true)} className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl transition-all">
                       <Terminal size={16} />
                    </button>
                    <div className="relative">
                       <button onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)} className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl transition-all">
                          <Palette size={16} />
                       </button>
                       {isThemeMenuOpen && (
                        <div className="absolute top-full right-0 mt-2 w-48 bg-secondary rounded-2xl shadow-2xl py-2 animate-in slide-in-from-top-2 duration-200 z-50 overflow-hidden border border-white/5">
                          {Object.values(Theme).map(th => (
                            <button
                              key={th}
                              onClick={() => { setTheme(th); setIsThemeMenuOpen(false); }}
                              className={`w-full text-left px-4 py-2 text-[11px] font-bold transition-colors flex items-center gap-2 ${theme === th ? 'text-blue-400 bg-blue-500/5' : 'text-text-secondary hover:bg-tertiary hover:text-text-primary'}`}
                            >
                              <div className={`w-2 h-2 rounded-full ${
                                th === Theme.DARK ? 'bg-neutral-800' :
                                th === Theme.LIGHT ? 'bg-white border border-gray-200' :
                                th === Theme.MATRIX ? 'bg-green-500 text-shadow-green shadow-[0_0_5px_green]' :
                                th === Theme.CYBERPUNK ? 'bg-yellow-400' :
                                'bg-emerald-400'
                              }`} />
                              {t.themes[th]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                 </div>
              </div>
          </header>

          <MessageList 
            messages={messages}
            isThinking={isThinking}
            theme={theme}
            selection={selection}
            onVote={handleVote}
            onCopy={handleCopy}
            onQuote={(text) => {
               setReplyTo({ id: Date.now().toString(), text, role: 'assistant' });
               setSelection(null);
               textareaRef.current?.focus();
            }}
            onCloseSelection={() => setSelection(null)}
            scrollRef={scrollRef}
            onScroll={(e) => setScrollOffset(e.currentTarget.scrollTop)}
          />

          <ChatInput 
            input={input}
            suggestion={suggestion}
            isThinking={isThinking}
            isRecording={isRecording}
            isFocused={isFocused}
            theme={theme}
            mode={mode}
            language={language}
            attachments={attachments}
            modeStyles={modeStyles}
            mentionMenu={mentionMenu}
            mentionIndex={mentionIndex}
            magicChips={magicChips}
            typingParticles={typingParticles}
            tiltStyle={tiltStyle}
            chatMousePos={chatMousePos}
            wpm={wpm}
            isCyberpunkDeleting={isCyberpunkDeleting}
            isMatrixFading={isMatrixFading}
            isBlackHoleActive={isBlackHoleActive}
            isSucking={isSucking}
            isExploding={isExploding}
            onInputChange={handleInputChange}
            onInputKeyDown={handleInputKeyDown}
            onSend={handleSend}
            onClear={handleClear}
            onAttachClick={() => fileInputRef.current?.click()}
            onToggleRecording={startListening}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onRemoveAttachment={(id) => setAttachments(prev => prev.filter(att => att.id !== id))}
            onSuggestionClick={() => { setInput(input + suggestion); setSuggestion(''); }}
            onMentionSelect={(mention) => {
               const before = input.substring(0, input.lastIndexOf('@'));
               setInput(before + `@Ref: "${mention}..." `);
               setMentionMenu(null);
            }}
            nukeConversation={nukeTheConversation}
            chatBarRef={chatBarRef}
            textareaRef={textareaRef}
            replyTo={replyTo}
            onCancelReply={() => setReplyTo(null)}
            onShowTools={() => setIsToolsMenuOpen(!isToolsMenuOpen)}
            isToolsMenuOpen={isToolsMenuOpen}
            isEcoMode={isEcoMode}
            onToggleEco={() => setIsEcoMode(!isEcoMode)}
            chargeProgress={chargeProgress}
            startCharge={startCharge}
            endCharge={endCharge}
            onOpenPromptBuilder={() => setIsPromptBuilderActive(true)}
          />
      </main>
      </div>

      {isPromptBuilderActive && (
        <PromptBuilder 
          data={promptBuilder}
          onUpdate={setPromptBuilder}
          onSend={handlePromptBuilderSend}
          onClose={() => setIsPromptBuilderActive(false)}
        />
      )}
      {isUpdatesModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-secondary w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-8 flex items-center justify-between bg-tertiary/20">
              <div>
                <h3 className="text-xl font-black text-text-primary uppercase tracking-tighter">{t.roadmapTitle}</h3>
                <p className="text-[10px] text-text-secondary font-bold uppercase tracking-widest mt-1">{t.voteForFeatures}</p>
              </div>
              <button onClick={() => setIsUpdatesModalOpen(false)} className="p-2 hover:bg-tertiary rounded-xl text-text-secondary transition-colors">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-4 no-scrollbar">
              {UPCOMING_UPDATES.map((update) => (
                <div key={update.id} className="p-5 rounded-3xl bg-tertiary/20 flex items-center justify-between group hover:bg-tertiary/40 transition-all">
                  <div className="flex-1 pr-4">
                    <h4 className="text-sm font-black text-text-primary uppercase tracking-tight">{update.title}</h4>
                    <p className="text-xs text-text-secondary mt-1">{update.desc}</p>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <button 
                      onClick={() => handleVote(update.id)}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20 active:scale-95"
                    >
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
                      {t.vote}
                    </button>
                    <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                      {votes[update.id] || 0} {t.votes}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-8 bg-tertiary/10">
              <p className="text-[9px] text-center text-text-secondary font-bold uppercase tracking-[0.2em]">
                {t.voteNote}
              </p>
            </div>
          </div>
        </div>
      )}

      {isKnowledgeModalOpen && (
        <div className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-secondary w-full max-w-2xl rounded-[3rem] border border-white/10 shadow-2xl overflow-hidden flex flex-col">
            <div className="p-8 flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>
                </div>
                <div>
                  <h3 className="text-xl font-black text-white uppercase tracking-tighter">{t.addKnowledge}</h3>
                  <p className="text-[10px] text-text-secondary font-bold uppercase tracking-widest mt-1">Manual Brain Augmentation</p>
                </div>
              </div>
              <button 
                onClick={() => setIsKnowledgeModalOpen(false)}
                className="p-2 hover:bg-white/5 rounded-xl text-text-secondary transition-colors"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-black block">Loại Tri Thức (Category)</label>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                      {['Chat', 'Code', 'Math', 'Science'].map(cat => (
                        <button
                          key={cat}
                          onClick={() => setManualKnowledge(prev => ({ ...prev, category: cat }))}
                          className={`py-2 px-3 rounded-xl text-[10px] font-black tracking-widest border transition-all ${manualKnowledge.category === cat ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 border-white/5 text-text-secondary hover:text-text-primary'}`}
                        >
                          {cat.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-black block">Phân loại nguồn (Source Type)</label>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                      {[
                        { id: 'manual_ans', label: 'Câu trả lời (Ans)' },
                        { id: 'manual_question', label: 'Câu hỏi (User Q)' },
                        { id: 'manual_instruction', label: 'Chỉ thị (System)' },
                        { id: 'qa_rule', label: 'Học Hỏi (Q&A)' }
                      ].map(type => (
                        <button
                          key={type.id}
                          onClick={() => setManualKnowledge(prev => ({ ...prev, sourceType: type.id as any }))}
                          className={`py-2 px-3 rounded-xl text-[9px] font-black tracking-widest border transition-all ${manualKnowledge.sourceType === type.id ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-600/20' : 'bg-white/5 border-white/5 text-text-secondary hover:text-text-primary'}`}
                        >
                          {type.label.toUpperCase()}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-black block">Nhãn phân loại (Tags - Phân cách bằng dấu phẩy)</label>
                      <input 
                        type="text"
                        value={manualKnowledge.tags}
                        onChange={(e) => setManualKnowledge(prev => ({ ...prev, tags: e.target.value }))}
                        placeholder="e.g. logic, error-handling, ui-ux"
                        className="w-full h-10 bg-white/5 border border-white/5 rounded-xl px-4 text-xs text-text-primary focus:border-blue-500 transition-colors outline-none"
                      />
                    </div>
                  </div>
                </div>

                {manualKnowledge.sourceType === 'qa_rule' ? (
                  <>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-black block">Câu hỏi mẫu (Question)</label>
                      <textarea
                        value={manualKnowledge.question}
                        onChange={(e) => setManualKnowledge(prev => ({ ...prev, question: e.target.value }))}
                        placeholder="Nhập câu hỏi mẫu. AI sẽ tìm kiếm các câu hỏi tương tự để lấy ra Answer bên dưới..."
                        className="w-full h-24 bg-white/5 border border-white/5 rounded-2xl p-4 text-sm text-text-primary outline-none focus:border-emerald-500 transition-colors resize-none no-scrollbar font-mono placeholder:text-text-secondary/30"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-black block">Câu trả lời (Answer)</label>
                      <textarea
                        value={manualKnowledge.answer}
                        onChange={(e) => setManualKnowledge(prev => ({ ...prev, answer: e.target.value }))}
                        placeholder="Nhập câu trả lời chính xác mà AI cần xuất ra khi gặp câu hỏi tương tự..."
                        className="w-full h-40 bg-white/5 border border-white/5 rounded-2xl p-4 text-sm text-text-primary outline-none focus:border-emerald-500 transition-colors resize-none no-scrollbar font-mono placeholder:text-text-secondary/30"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-black block">{t.knowledgeContent}</label>
                    <textarea
                      value={manualKnowledge.content}
                      onChange={(e) => setManualKnowledge(prev => ({ ...prev, content: e.target.value }))}
                      placeholder="Dán toàn bộ nội dung Bạn muốn lưu trữ vĩnh viễn vào đây..."
                      className="w-full h-48 bg-white/5 border border-white/5 rounded-2xl p-4 text-sm text-text-primary outline-none focus:border-blue-500 transition-colors resize-none no-scrollbar font-mono"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="p-8 bg-tertiary/20 flex gap-4">
              <button 
                onClick={() => setIsKnowledgeModalOpen(false)}
                className="flex-1 py-4 rounded-2xl text-sm font-bold text-text-secondary hover:bg-white/5 transition-all"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={() => {
                  const isQAMode = manualKnowledge.sourceType === 'qa_rule';
                  const isValid = isQAMode 
                    ? (manualKnowledge.question.trim() && manualKnowledge.answer.trim()) 
                    : manualKnowledge.content.trim();
                  
                  if (isValid) {
                    const finalContent = isQAMode 
                        ? `Q: ${manualKnowledge.question}\nA: ${manualKnowledge.answer}`
                        : manualKnowledge.content;

                    const tagList = manualKnowledge.tags
                        ? manualKnowledge.tags.split(',').map(t => t.trim()).filter(Boolean)
                        : [];

                    brain.processNewKnowledge(
                        finalContent, 
                        manualKnowledge.category, 
                        manualKnowledge.sourceType as any,
                        manualKnowledge.question,
                        manualKnowledge.answer,
                        tagList
                    );
                    
                    setManualKnowledge({ content: '', category: 'Chat', sourceType: 'manual_ans', question: '', answer: '', tags: '' });
                    setIsKnowledgeModalOpen(false);
                    const log = `[MANUAL_INJECTION] Tri thức loại ${manualKnowledge.category} | Nguồn ${manualKnowledge.sourceType} đã được nạp cưỡng bức.`;
                    brain.addTerminalLog(log, 'logic');
                  }
                }}
                disabled={manualKnowledge.sourceType === 'qa_rule' ? (!manualKnowledge.question.trim() || !manualKnowledge.answer.trim()) : !manualKnowledge.content.trim()}
                className="flex-[2] py-4 rounded-2xl bg-blue-600 text-sm font-black text-white hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50"
              >
                {t.inject}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Persistent Background Music Iframe - YouTube Stream */}
      {isMusicPlaying && (
        <iframe
          width="0"
          height="0"
          src="https://www.youtube.com/embed/AH3bpwnnuzc?autoplay=1&loop=1&playlist=AH3bpwnnuzc&controls=0&mute=0"
          title="TheMaster Ambient Tracker"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          className="hidden pointer-events-none"
        />
      )}
    </div>
  );
};

export default App;
