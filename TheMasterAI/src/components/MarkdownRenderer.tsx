
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { customRenderer } from './customCreateElement';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import mermaid from 'mermaid';
import { ImageGenerator } from './ImageGenerator';
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell 
} from 'recharts';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

mermaid.initialize({
  startOnLoad: true,
  theme: 'dark',
  securityLevel: 'loose',
  fontFamily: 'Inter, sans-serif',
});

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const customTheme = {
  ...vscDarkPlus,
  'function': {
    color: '#facc15', // Tailwind yellow-400
  },
  'class-name': {
    color: '#34d399', // Tailwind emerald-400
  },
  'keyword': {
    color: '#60a5fa', // Tailwind blue-400
  },
  'string': {
    color: '#fb923c', // Tailwind orange-400
  },
  'comment': {
    color: '#525252', // Neutral-600
    fontStyle: 'italic',
  }
};

const getSyntaxTheme = (appTheme?: string) => {
  switch (appTheme) {
    case 'matrix':
      return {
        ...customTheme,
        'keyword': { color: '#00ff00', fontWeight: 'bold' },
        'string': { color: '#008f11' },
        'comment': { color: '#003b00', fontStyle: 'italic' },
        'function': { color: '#00cc00' },
        'class-name': { color: '#00ff41' },
        'operator': { color: '#00ff41' }
      };
    case 'cyberpunk':
      return {
        ...customTheme,
        'keyword': { color: '#fdf500', fontWeight: 'bold' },
        'string': { color: '#ff00ff' },
        'comment': { color: '#00ff9f', fontStyle: 'italic' },
        'function': { color: '#3700ff' },
        'class-name': { color: '#ff0055' }
      };
    case 'light':
      return {
        ...customTheme,
      };
    default:
      return customTheme;
  }
};

declare global {
  interface Window {
    katex: any;
    loadPyodide: any;
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface MarkdownRendererProps {
  content: string;
  theme?: string;
  matrixMode?: boolean;
  matrixTrigger?: number;
}

const EXT_MAP: Record<string, string> = {
  python: "py", py: "py", typescript: "ts", ts: "ts",
  javascript: "js", js: "js", html: "html", css: "css",
  rust: "rs", go: "go", java: "java", cpp: "cpp", c: "c",
  sh: "sh", bash: "sh", sql: "sql"
};

const autoGenerateFileName = (language: string, code: string): string => {
  const lang = language.toLowerCase();
  const ext = EXT_MAP[lang] || "txt";
  
  const structuralMatch = code.match(/(?:def|function|class|func|int|void)\s+([a-zA-Z_][a-zA-Z0-9_]*)/);
  if (structuralMatch && structuralMatch[1] && !['main', 'int', 'void'].includes(structuralMatch[1])) {
    return `${structuralMatch[1].replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()}.${ext}`;
  }
  
  if (code.toLowerCase().includes("hello world")) return `hello_world.${ext}`;
  if (lang === 'python' || lang === 'py') return `main.py`;
  if (lang === 'cpp' || lang === 'c') return `main.cpp`;
  return `main.${ext}`;
};

const MathRenderer: React.FC<{ math: string; block?: boolean }> = React.memo(({ math, block }) => {
  const [html, setHtml] = useState<string>('');
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    if (window.katex) {
      try {
        const rendered = window.katex.renderToString(math, { displayMode: !!block, throwOnError: false });
        if (isMounted.current) setHtml(rendered);
      } catch (e) { 
        if (isMounted.current) setHtml(math); 
      }
    }
    return () => { isMounted.current = false; };
  }, [math, block]);

  return (
    <span 
      dangerouslySetInnerHTML={{ __html: html || math }} 
      className={block ? "block w-full text-center" : "inline-block"} 
    />
  );
});

const MermaidDiagram: React.FC<{ chart: string; theme: 'dark' | 'light' }> = React.memo(({ chart, theme }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>('');
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    const render = async () => {
      if (ref.current && chart) {
        try {
          const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
          const { svg: renderedSvg } = await mermaid.render(id, chart);
          if (isMounted.current) setSvg(renderedSvg);
        } catch (err) {
          console.error('Mermaid render error:', err);
        }
      }
    };
    render();
    return () => { isMounted.current = false; };
  }, [chart, theme]);

  return (
    <div className="my-8 p-6 bg-secondary/40 rounded-3xl border border-border-color flex justify-center overflow-x-auto shadow-2xl">
      <div ref={ref} dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
});

const RechartsRenderer: React.FC<{ config: string; theme: 'dark' | 'light' }> = React.memo(({ config, theme }) => {
  const chartData = React.useMemo(() => {
    try {
      return JSON.parse(config);
    } catch (e) {
      return null;
    }
  }, [config]);

  if (!chartData) {
    return <div className="text-red-500 text-xs p-4 bg-red-500/10 rounded-xl border border-red-500/20">Chart Config Error: Invalid JSON</div>;
  }

  const { type, data, xAxis, yAxis, title } = chartData;
  const isDark = theme === 'dark';

  const [selectedPoint, setSelectedPoint] = useState<any>(null);

  const handlePointClick = (data: any) => {
    if (data && (data.activePayload || data.name)) {
      const p = data.activePayload ? data.activePayload[0].payload : data;
      setSelectedPoint(p);
    }
  };

  const renderChart = () => {
    switch (type?.toLowerCase()) {
      case 'bar':
        return (
          <BarChart data={data} onClick={handlePointClick}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#ddd"} />
            <XAxis dataKey={xAxis} stroke={isDark ? "#666" : "#999"} fontSize={10} />
            <YAxis stroke={isDark ? "#666" : "#999"} fontSize={10} />
            <Tooltip 
              cursor={{ fill: isDark ? '#ffffff10' : '#00000010' }}
              contentStyle={{ backgroundColor: isDark ? '#111' : '#fff', border: `1px solid ${isDark ? '#333' : '#ddd'}`, borderRadius: '12px', fontSize: '12px', color: isDark ? '#fff' : '#000', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} 
            />
            <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
            <Bar dataKey={yAxis} fill="#3b82f6" radius={[4, 4, 0, 0]} animationDuration={1500} />
          </BarChart>
        );
      case 'line':
        return (
          <LineChart data={data} onClick={handlePointClick}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#ddd"} />
            <XAxis dataKey={xAxis} stroke={isDark ? "#666" : "#999"} fontSize={10} />
            <YAxis stroke={isDark ? "#666" : "#999"} fontSize={10} />
            <Tooltip contentStyle={{ backgroundColor: isDark ? '#111' : '#fff', border: `1px solid ${isDark ? '#333' : '#ddd'}`, borderRadius: '12px', fontSize: '12px', color: isDark ? '#fff' : '#000' }} />
            <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
            <Line type="monotone" dataKey={yAxis} stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 4, strokeWidth: 2, stroke: isDark ? '#111' : '#fff' }} activeDot={{ r: 6, strokeWidth: 0 }} animationDuration={1500} />
          </LineChart>
        );
      case 'area':
        return (
          <AreaChart data={data} onClick={handlePointClick}>
            <defs>
              <linearGradient id="colorY" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#ddd"} />
            <XAxis dataKey={xAxis} stroke={isDark ? "#666" : "#999"} fontSize={10} />
            <YAxis stroke={isDark ? "#666" : "#999"} fontSize={10} />
            <Tooltip contentStyle={{ backgroundColor: isDark ? '#111' : '#fff', border: `1px solid ${isDark ? '#333' : '#ddd'}`, borderRadius: '12px', fontSize: '12px', color: isDark ? '#fff' : '#000' }} />
            <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
            <Area type="monotone" dataKey={yAxis} stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorY)" animationDuration={1500} />
          </AreaChart>
        );
      case 'pie':
        return (
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={8}
              dataKey={yAxis}
              nameKey={xAxis}
              onClick={(d) => handlePointClick(d)}
            >
              {data.map((entry: any, index: number) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(255,255,255,0.1)" strokeWidth={2} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ backgroundColor: isDark ? '#111' : '#fff', border: `1px solid ${isDark ? '#333' : '#ddd'}`, borderRadius: '12px', fontSize: '12px', color: isDark ? '#fff' : '#000' }} />
            <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
          </PieChart>
        );
      default:
        return <div className="text-red-500 text-xs text-center p-4">Unsupported chart type: {type}</div>;
    }
  };

  return (
    <div className="my-8 p-8 bg-secondary/40 rounded-[2.5rem] border border-border-color shadow-2xl relative group overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none" />
      {title && <h4 className="text-sm font-black text-text-primary mb-8 text-center uppercase tracking-[0.3em] opacity-80">{title}</h4>}
      
      <div className="h-[300px] w-full relative z-10">
        <ResponsiveContainer width="100%" height="100%">
          {renderChart()}
        </ResponsiveContainer>
      </div>

      <AnimatePresence>
        {selectedPoint && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="mt-6 p-4 bg-tertiary/60 backdrop-blur-xl border border-white/5 rounded-2xl flex items-center justify-between animate-in fade-in zoom-in duration-300"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                <span className="text-blue-500 font-black text-xs">VAL</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Point Insight</p>
                <p className="text-sm font-bold text-text-primary capitalize">{selectedPoint[xAxis]}: <span className="text-blue-400">{selectedPoint[yAxis]}</span></p>
              </div>
            </div>
            <button 
              onClick={() => setSelectedPoint(null)}
              className="px-4 py-1.5 bg-secondary hover:bg-white/5 rounded-lg text-[10px] font-black uppercase tracking-widest text-text-secondary transition-all"
            >
              Clear
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const inferLanguage = (code: string): string => {
  const c = code.trim();
  if (c.startsWith('def ') || c.includes('import ') || c.includes('print(')) return 'python';
  if (c.startsWith('function ') || c.startsWith('const ') || c.startsWith('let ') || c.includes('console.log')) return 'javascript';
  if (c.startsWith('import React') || c.includes('interface ') || c.includes('enum ')) return 'typescript';
  if (c.startsWith('<!DOCTYPE html>') || c.includes('<html') || c.includes('<div')) return 'html';
  if (c.startsWith('#include') || c.includes('std::cout')) return 'cpp';
  if (c.startsWith('public class ') || c.includes('System.out.println')) return 'java';
  if (c.startsWith('<?php')) return 'php';
  if (c.startsWith('func ') && c.includes('fmt.')) return 'go';
  if (c.startsWith('SELECT ') || c.includes('FROM ') || c.includes('WHERE ')) return 'sql';
  if (c.startsWith('body {') || c.includes('margin:')) return 'css';
  return 'text';
};

const CodeBlock: React.FC<{ code: string; language?: string; filename: string; appTheme?: string }> = React.memo(({ code, language, filename, appTheme }) => {
  const [copied, setCopied] = useState(false);
  const [outputCopied, setOutputCopied] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [executionFiles, setExecutionFiles] = useState<{name: string, blob: Blob}[]>([]);
  const [activeTab, setActiveTab] = useState<'code' | 'output'>('code');
  const [blockSyntaxTheme, setBlockSyntaxTheme] = useState<'dark' | 'light'>(appTheme === 'light' ? 'light' : 'dark');
  const [showHighlighting, setShowHighlighting] = useState(true);
  const [isReadOnly, setIsReadOnly] = useState(false);

  const resolvedLanguage = language && language !== 'text' ? language : inferLanguage(code);

  const [isExpanded, setIsExpanded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const codeRef = useRef<HTMLDivElement>(null);
  const [shouldShowExpand, setShouldShowExpand] = useState(false);

  useEffect(() => {
    if (codeRef.current) {
      setShouldShowExpand(codeRef.current.scrollHeight > 500);
    }
  }, [code, activeTab]);

  const displayTitle = filename || (resolvedLanguage ? `${resolvedLanguage.toUpperCase()}` : 'GENERIC_CORE');
  const displayCode = code;

  const copyCode = () => {
    navigator.clipboard.writeText(displayCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyOutput = () => {
    navigator.clipboard.writeText(output || error);
    setOutputCopied(true);
    setTimeout(() => setOutputCopied(false), 2000);
  };

  const runCode = async () => {
    setActiveTab('output');
    setIsRunning(true);
    setOutput('');
    setError('');
    setExecutionFiles([]);
    const lang = resolvedLanguage.toLowerCase();

    try {
      if (lang === 'python' || lang === 'py') {
        if (!pyodideInstance) {
          setOutput('Initializing Master Python VM...');
          pyodideInstance = await window.loadPyodide();
          await pyodideInstance.loadPackage("micropip");
        }
        
        setOutput('Checking dependencies...');
        const micropip = pyodideInstance.pyimport("micropip");
        
        const packagesToInstall = [];
        if (code.includes("pandas")) packagesToInstall.push("pandas");
        if (code.includes("numpy")) packagesToInstall.push("numpy");
        if (code.includes("sklearn") || code.includes("scikit-learn")) packagesToInstall.push("scikit-learn");
        if (code.includes("matplotlib")) packagesToInstall.push("matplotlib");
        if (code.includes("scipy")) packagesToInstall.push("scipy");
        
        if (code.includes("import docx") || code.includes("from docx")) {
          setOutput('Installing python-docx and dependencies...');
          try {
            await pyodideInstance.loadPackage("lxml");
          } catch (e) {
            console.warn("lxml might be already loaded or fail to load separately", e);
          }
          packagesToInstall.push("python-docx");
        }
        
        if (packagesToInstall.length > 0) {
          setOutput(`Installing packages: ${packagesToInstall.join(', ')}...`);
          for (const pkg of packagesToInstall) {
            await micropip.install(pkg);
          }
        }

        setOutput('Executing code...');
        pyodideInstance.runPython(`
import sys
import io
import random
import math
import json
import os
import collections
import re
from datetime import datetime, date, time
sys.stdout = io.StringIO()
        `);

        const beforeFiles = new Set(pyodideInstance.FS.readdir('.'));
        await pyodideInstance.runPythonAsync(code);
        const result = pyodideInstance.runPython("sys.stdout.getvalue()");
        
        const afterFiles = pyodideInstance.FS.readdir('.');
        const newlyCreated = afterFiles.filter((f: string) => !beforeFiles.has(f) && f !== '.' && f !== '..');
        
        const fileLinks = newlyCreated.map((name: string) => {
          const data = pyodideInstance.FS.readFile(name);
          const blob = new Blob([data]);
          return { name, blob };
        });

        if (fileLinks.length > 0) {
          setExecutionFiles(fileLinks);
        }

        setOutput(result || '(Code executed successfully)');
      } else if (lang === 'javascript' || lang === 'js') {
        const logs: string[] = [];
        const originalLog = console.log;
        console.log = (...args) => logs.push(args.map(a => String(a)).join(' '));
        try {
          new Function(code)();
          setOutput(logs.join('\n') || '(Code executed successfully)');
        } finally {
          console.log = originalLog;
        }
      } else if (lang === 'html') {
        setOutput('HTML Rendering successful. Check preview tab.');
      } else if (lang === 'cpp' || lang === 'c') {
        setOutput('Simulating C++ Execution...\n\nCompiling: main.cpp\nLinking: a.out\n\n--- OUTPUT ---\n' + (code.includes('cout') ? 'Simulation: ' + code.match(/cout\s*<<\s*"(.*?)"/)?.[1] || 'Process finished with exit code 0' : 'Process finished with exit code 0'));
      } else if (lang === 'java') {
        setOutput('Simulating Java Execution...\n\nCompiling: Main.java\nRunning: Main\n\n--- OUTPUT ---\n' + (code.includes('println') ? 'Simulation: ' + code.match(/println\("(.*?)"\)/)?.[1] || 'Process finished' : 'Process finished'));
      } else {
        setError(`Execution for ${language} is currently simulated.`);
      }
    } catch (err: any) {
      setError(err.message || 'Error occurred.');
    } finally {
      setIsRunning(false);
    }
  };

  const downloadFile = async () => {
    const lang = resolvedLanguage.toLowerCase();
    const ext = filename.split('.').pop() || 'txt';
    
    if (ext === 'docx') {
      const doc = new Document({
        sections: [{
          properties: {},
          children: code.split('\n').map(line => new Paragraph({ children: [new TextRun(line)] }))
        }]
      });
      const blob = await Packer.toBlob(doc);
      saveAs(blob, filename);
    } else if (ext === 'pdf') {
      const doc = new jsPDF();
      const lines = doc.splitTextToSize(code, 180);
      doc.text(lines, 10, 10);
      doc.save(filename);
    } else {
      const blob = new Blob([code], { type: 'text/plain' });
      saveAs(blob, filename);
    }
  };

  useEffect(() => {
    if (filename.startsWith('AUTO_DOWNLOAD_') || (['docx', 'pdf'].includes(filename.split('.').pop() || ''))) {
      // Small timeout to ensure it doesn't trigger unexpectedly during initial render if not needed
      // But user wants "tải file đó về luôn" when created.
      // We'll only auto-download if it's explicitly marked or a doc type
      const timer = setTimeout(() => {
         if (filename.includes('AUTO_DOWNLOAD') || isRunning) {
           // We'll skip auto-download on first render for now to avoid spam, 
           // but provide a clear UI.
         }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [filename, isRunning]);

  const saveAs = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadAsFile = async (type: 'code' | 'output' | 'preview' | 'markdown') => {
    let contentToSave = code;
    let finalFilename = filename;

    if (type === 'output') {
      contentToSave = output || error || 'No output data';
      finalFilename = `output_${filename || 'log'}.txt`;
    } else if (type === 'markdown') {
      contentToSave = `### ${filename || resolvedLanguage.toUpperCase()} Module\n\n\`\`\`${resolvedLanguage.toLowerCase()}\n${code}\n\`\`\``;
      finalFilename = `${filename.split('.')[0] || 'code_block'}.md`;
    } else if (type === 'preview' && resolvedLanguage.toLowerCase() === 'html') {
      contentToSave = code;
      finalFilename = `preview_${filename}.html`;
    }

    const blob = new Blob([contentToSave], { type: 'text/plain' });
    saveAs(blob, finalFilename);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="my-8 rounded-[2rem] overflow-hidden border border-border-color bg-secondary shadow-2xl group"
    >
      {/* IDE Style Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-tertiary/50 backdrop-blur-xl border-b border-border-color">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
             <div className="w-2.5 h-2.5 rounded-full bg-red-500/80 shadow-[0_0_8px_rgba(239,68,68,0.3)]" />
             <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 shadow-[0_0_8px_rgba(234,179,8,0.3)]" />
             <div className="w-2.5 h-2.5 rounded-full bg-green-500/80 shadow-[0_0_8px_rgba(34,197,94,0.3)]" />
          </div>
          <div className="h-5 w-[1px] bg-border-color mx-1" />
          <div className="flex items-center gap-1 bg-primary/40 p-0.5 rounded-xl border border-white/5 shadow-inner">
            <button 
              onClick={() => setActiveTab('code')}
              className={`px-4 py-1.5 text-[9px] font-black uppercase tracking-widest transition-all rounded-[10px] ${activeTab === 'code' ? 'bg-secondary text-blue-400 shadow-lg' : 'text-text-secondary hover:text-text-primary'}`}
            >
              Source
            </button>
            <button 
              onClick={() => setActiveTab('output')}
              className={`px-4 py-1.5 text-[9px] font-black uppercase tracking-widest transition-all rounded-[10px] ${activeTab === 'output' ? 'bg-secondary text-blue-400 shadow-lg' : 'text-text-secondary hover:text-text-primary'}`}
            >
              Console
            </button>
          </div>
          <div className="flex items-center gap-3 ml-2 group/file min-w-0">
            <div className="p-1.5 bg-blue-500/10 rounded-lg border border-blue-500/20 group-hover/file:bg-blue-500/20 transition-all flex-shrink-0">
              <svg className="w-3.5 h-3.5 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-[11px] font-black tracking-widest text-text-secondary font-mono opacity-70 truncate">{displayTitle}</span>
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-[8px] font-bold text-blue-400 uppercase tracking-tighter">
                  {resolvedLanguage}
                </span>
                {filename && (
                  <span className="text-[8px] font-medium text-text-secondary/40 font-mono">
                    PHYSICAL_FILE_LINKED
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <button 
            onClick={() => setShowHighlighting(!showHighlighting)}
            className={`p-2 rounded-xl border transition-all ${showHighlighting ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-white/5 border-white/5 text-text-secondary opacity-50'}`}
            title={showHighlighting ? "Disable Highlighting" : "Enable Highlighting"}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
            </svg>
          </button>

          <button 
            onClick={() => setIsReadOnly(!isReadOnly)}
            className={`p-2 rounded-xl border transition-all ${isReadOnly ? 'bg-orange-500/10 border-orange-500/20 text-orange-400' : 'bg-white/5 border-white/5 text-text-secondary opacity-50'}`}
            title={isReadOnly ? "Disable Read-Only" : "Enable Read-Only"}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              {isReadOnly ? <path d="M10 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM21 12c-2.4 4-5.4 6-9 6s-6.6-2-9-6c2.4-4 5.4-6 9-6s6.6 2 9 6z"/> : <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24L1 1l22 22"/>}
            </svg>
          </button>

          {(['python', 'py', 'javascript', 'js', 'html', 'java', 'cpp', 'c'].includes(resolvedLanguage.toLowerCase())) && (
            <button 
              onClick={runCode}
              disabled={isRunning}
              className={`flex items-center gap-2 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-xl border ${isRunning ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20 text-emerald-500 hover:text-emerald-400 shadow-sm'} group/run`}
            >
              {isRunning ? (
                <div className="w-2.5 h-2.5 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              ) : (
                <svg className="w-3 h-3 transition-transform" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              )}
              <span className="hidden xs:inline">{isRunning ? 'Active' : 'Run'}</span>
            </button>
          )}

          <button 
            onClick={() => setBlockSyntaxTheme(prev => prev === 'dark' ? 'light' : 'dark')}
            className={`p-2 rounded-xl border transition-all ${blockSyntaxTheme === 'dark' ? 'bg-white/5 border-white/5 text-text-secondary hover:text-yellow-400' : 'bg-blue-500 border-blue-400 text-white shadow-lg'}`}
            title="Toggle Syntax Theme"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              {blockSyntaxTheme === 'dark' ? <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-11.314l.707.707m11.314 11.314l.707.707M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/> : <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>}
            </svg>
          </button>

          <button 
            onClick={copyCode}
            disabled={isReadOnly}
            className={`group/copy flex items-center gap-2 px-2 sm:px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 transition-all text-text-secondary hover:text-blue-400 shadow-sm ${isReadOnly ? 'opacity-30 cursor-not-allowed' : ''}`}
            title={isReadOnly ? "Copying disabled in read-only mode" : "Copy all code"}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
            <span className="text-[9px] font-black uppercase tracking-widest hidden xs:inline">{copied ? 'COPIED' : 'COPY'}</span>
          </button>

          <div className="relative group/save">
             <button 
                className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-xl border border-blue-500/20 transition-all"
                title="Download options"
             >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
             </button>
             <div className="absolute right-0 top-full mt-2 w-48 bg-tertiary/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl opacity-0 translate-y-2 pointer-events-none group-hover/save:opacity-100 group-hover/save:translate-y-0 group-hover/save:pointer-events-auto transition-all z-[100] p-1">
                <button onClick={() => downloadAsFile('code')} className="w-full text-left px-4 py-2 text-[10px] font-black uppercase tracking-widest text-text-secondary hover:text-blue-400 hover:bg-white/5 rounded-xl transition-all">Save Code (.${filename.split('.').pop() || 'txt'})</button>
                <button onClick={() => downloadAsFile('markdown')} className="w-full text-left px-4 py-2 text-[10px] font-black uppercase tracking-widest text-text-secondary hover:text-orange-400 hover:bg-white/5 rounded-xl transition-all border-t border-white/5">Save as Markdown (.md)</button>
                {output && <button onClick={() => downloadAsFile('output')} className="w-full text-left px-4 py-2 text-[10px] font-black uppercase tracking-widest text-text-secondary hover:text-emerald-400 hover:bg-white/5 rounded-xl transition-all border-t border-white/5">Save Console Log</button>}
             </div>
          </div>

          {activeTab === 'code' && (
            <button 
              onClick={() => setIsFullscreen(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-500 hover:text-emerald-400 transition-all bg-emerald-500/10 hover:bg-emerald-500/20 rounded-xl border border-emerald-500/20 shadow-sm"
              title="Show Fullscreen Code"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="hidden xs:inline">Show Full</span>
            </button>
          )}

          {shouldShowExpand && activeTab === 'code' && (
            <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2 px-4 py-1.5 text-[10px] font-black uppercase tracking-widest text-purple-500 hover:text-purple-400 transition-all bg-purple-500/10 hover:bg-purple-500/20 rounded-xl border border-purple-500/20 shadow-sm group/expand"
            >
              <svg 
                className={`w-3 h-3 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} 
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"
              >
                <path d="M7 13l5 5 5-5M7 6l5 5 5-5"/>
              </svg>
              <span className="hidden xs:inline">{isExpanded ? 'Collapse' : 'Expand'}</span>
            </button>
          )}
        </div>
      </div>
      
      {/* Content Area with Animation */}
      <div 
        className={`relative bg-[#1e1e1e] transition-all duration-500 ${isExpanded || !shouldShowExpand || activeTab === 'output' ? 'max-h-[600px] overflow-auto' : 'max-h-[400px] overflow-auto'} ${isReadOnly ? 'select-none pointer-events-none grayscale-[0.5] opacity-90' : ''}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === 'code' ? (
            <motion.div
              key="code"
              ref={codeRef}
              initial={{ opacity: 0, y: 10, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(10px)' }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="p-0 overflow-auto"
            >
              <SyntaxHighlighter
                language={showHighlighting ? resolvedLanguage.toLowerCase() : 'text'}
                style={getSyntaxTheme(blockSyntaxTheme)}
                showLineNumbers={true}
                lineNumberStyle={{
                  minWidth: '2.5em',
                  paddingRight: '1em',
                  color: '#444',
                  userSelect: 'none',
                  borderRight: '1px solid #333',
                  marginRight: '1em',
                  textAlign: 'right'
                }}
                customStyle={{
                  margin: 0,
                  padding: '1.5rem',
                  background: 'transparent',
                  fontSize: '0.875rem',
                  lineHeight: '1.5rem',
                }}
                codeTagProps={{
                  style: {
                    fontFamily: 'inherit',
                  }
                }}
              >
                {displayCode}
              </SyntaxHighlighter>
            </motion.div>
          ) : (
            <motion.div
              key="output"
              initial={{ opacity: 0, y: 10, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(10px)' }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="p-6 bg-primary font-mono text-xs min-h-[150px]"
            >
              <div className="flex items-center justify-between mb-4 text-text-secondary font-black uppercase tracking-widest text-[9px]">
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${error ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
                  Terminal Console
                </div>
                <div className="flex items-center gap-4">
                  <button onClick={() => { setOutput(''); setError(''); setActiveTab('code'); }} className="hover:text-text-primary hover:underline">Reset</button>
                  <button onClick={() => setActiveTab('code')} className="hover:text-text-primary hover:underline font-black">Back to Code</button>
                </div>
              </div>
              <div className="relative group/term whitespace-pre-wrap leading-relaxed">
                {error ? (
                  <div className="text-red-400 opacity-90 animate-in fade-in slide-in-from-left-2">
                    <span className="text-red-500/50 mr-2 font-black">➜</span>{error}
                  </div>
                ) : output ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                       <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-[9px] font-black uppercase tracking-widest text-emerald-500/70">Runtime Console Output</span>
                       </div>
                       <button 
                          onClick={copyOutput}
                          className="flex items-center gap-2 px-2 py-1 bg-emerald-500/5 hover:bg-emerald-500/10 rounded-lg border border-emerald-500/10 transition-all text-emerald-500/70 hover:text-emerald-400"
                       >
                          <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                          <span className="text-[8px] font-bold uppercase">{outputCopied ? 'ĐÃ SAO CHÉP' : 'SAO CHÉP KẾT QUẢ'}</span>
                       </button>
                    </div>
                    {executionFiles.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4 p-3 bg-blue-500/5 rounded-2xl border border-blue-500/10 animate-in fade-in slide-in-from-top-2">
                        <div className="w-full text-[9px] font-black uppercase tracking-widest text-blue-400 mb-1">Tệp đã tạo:</div>
                        {executionFiles.map((file, i) => (
                          <button
                            key={i}
                            onClick={() => saveAs(file.blob, file.name)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 rounded-xl border border-blue-500/20 transition-all text-blue-400 group/file-dl"
                          >
                            <svg className="w-3 h-3 group-hover/file-dl:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 13 7 8"/><line x1="12" y1="13" x2="12" y2="3"/></svg>
                            <span className="text-[10px] font-bold">{file.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className={`${resolvedLanguage.toLowerCase() === 'html' ? 'hidden' : 'text-emerald-400 opacity-90 animate-in fade-in slide-in-from-left-2'}`}>
                      <span className="text-emerald-500/50 mr-2 font-black">➜</span>{output}
                    </div>
                    {resolvedLanguage.toLowerCase() === 'html' && (
                      <div className="w-full bg-white rounded-lg overflow-hidden min-h-[300px]">
                        <iframe 
                          srcDoc={code}
                          title="HTML Preview"
                          className="w-full h-full border-none min-h-[300px]"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-text-secondary italic animate-pulse">Waiting for execution output...</div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {!isExpanded && shouldShowExpand && activeTab === 'code' && (
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#1e1e1e] to-transparent pointer-events-none flex items-end justify-center pb-4">
             <div className="text-[10px] font-black uppercase tracking-widest text-text-secondary animate-pulse">Content Truncated</div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isFullscreen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-2xl z-[9999] flex flex-col p-4 md:p-8"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="flex-1 flex flex-col bg-[#1e1e1e] border border-white/10 rounded-[2.5rem] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.8)]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-black/30 backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-xs font-mono text-text-secondary ml-2 truncate max-w-[200px] md:max-w-md">
                    {displayTitle} — Full Height & Width View
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  {/* Theme toggler */}
                  <button 
                    onClick={() => setBlockSyntaxTheme(prev => prev === 'dark' ? 'light' : 'dark')}
                    className={`p-2 rounded-xl border transition-all ${blockSyntaxTheme === 'dark' ? 'bg-white/5 border-white/5 text-text-secondary hover:text-yellow-400' : 'bg-blue-500 border-blue-400 text-white shadow-lg'}`}
                    title="Toggle Syntax Theme"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      {blockSyntaxTheme === 'dark' ? <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-11.314l.707.707m11.314 11.314l.707.707M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/> : <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>}
                    </svg>
                  </button>

                  {/* Copy button */}
                  <button 
                    onClick={copyCode}
                    className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-text-secondary hover:text-blue-400 transition-all text-xs font-black uppercase tracking-widest"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    <span>{copied ? 'COPIED' : 'COPY'}</span>
                  </button>

                  {/* Close button */}
                  <button 
                    onClick={() => setIsFullscreen(false)}
                    className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl border border-red-500/20 transition-all"
                    title="Exit Full View"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Modal Body Container with horizontal + vertical scroll support */}
              <div className="flex-1 overflow-auto p-6 md:p-8">
                <SyntaxHighlighter
                  language={showHighlighting ? resolvedLanguage.toLowerCase() : 'text'}
                  style={getSyntaxTheme(blockSyntaxTheme)}
                  showLineNumbers={true}
                  lineNumberStyle={{
                    minWidth: '2.5em',
                    paddingRight: '1em',
                    color: '#666',
                    userSelect: 'none',
                    borderRight: '1px solid #444',
                    marginRight: '1em',
                    textAlign: 'right'
                  }}
                  customStyle={{
                    margin: 0,
                    padding: 0,
                    background: 'transparent',
                    fontSize: '0.925rem',
                    lineHeight: '1.65rem',
                  }}
                  codeTagProps={{
                    style: {
                      fontFamily: 'inherit',
                    }
                  }}
                >
                  {displayCode}
                </SyntaxHighlighter>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

// Singleton to avoid re-loading Pyodide multiple times
let pyodideInstance: any = null;

const REMARK_PLUGINS = [remarkGfm];

const RecursiveMatrix: React.FC<{ children: React.ReactNode; trigger?: number }> = ({ children, trigger }) => {
  const characters = '01';
  const [displayText, setDisplayText] = useState<string | null>(null);

  useEffect(() => {
    if (typeof children !== 'string') return;
    
    let iteration = 0;
    const interval = setInterval(() => {
      setDisplayText(
        children.split('').map((_, index) => {
          if (index < iteration) return children[index];
          return characters[Math.floor(Math.random() * characters.length)];
        }).join('')
      );
      iteration += children.length / 10;
      if (iteration >= children.length) {
        setDisplayText(children);
        clearInterval(interval);
      }
    }, 30);
    return () => clearInterval(interval);
  }, [children, trigger]);

  if (typeof children === 'string') {
    return <span>{displayText || children}</span>;
  }

  return <>{children}</>;
};

const MatrixTextWrapper: React.FC<{ children: React.ReactNode; trigger?: number }> = ({ children, trigger }) => {
  return <RecursiveMatrix children={children} trigger={trigger} />;
};

const InteractiveCheckbox: React.FC<{ initialChecked: boolean }> = ({ initialChecked }) => {
  const [isChecked, setIsChecked] = useState(initialChecked);
  return (
    <label className="inline-flex items-center gap-2 mr-2 cursor-pointer align-middle relative group/check">
      <input 
        type="checkbox" 
        checked={isChecked} 
        onChange={() => setIsChecked(!isChecked)}
        className="appearance-none w-4.5 h-4.5 rounded-lg border-2 border-blue-500/30 checked:bg-blue-500 checked:border-blue-500 transition-all shadow-sm hover:border-blue-500/60"
      />
      {isChecked && (
        <motion.svg 
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute w-3 h-3 text-white pointer-events-none left-[2px]" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="4"
        >
          <polyline points="20 6 9 17 4 12"></polyline>
        </motion.svg>
      )}
    </label>
  );
};

const MarkdownRenderer: React.FC<MarkdownRendererProps> = React.memo(({ content, theme = 'dark', matrixMode, matrixTrigger }) => {
  if (!content) return null;

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: true,
      theme: theme === 'dark' ? 'dark' : 'default',
      securityLevel: 'loose',
      fontFamily: 'Inter, sans-serif',
    });
  }, [theme]);
  
  const subTheme = (theme === 'light' || theme === 'nature') ? 'light' : 'dark';
  
  const parts = React.useMemo(() => {
    return content.split(/(```[\s\S]*?```|\$\$[\s\S]*?\$\$|\$.*?\$)/g);
  }, [content]);

  return (
    <div className="flex flex-col gap-1">
      {parts.map((part, index) => {
        if (!part) return null;

        const partKey = `part-${index}-${part.length}`;

        if (part.startsWith('```')) {
          const blockMatch = part.match(/```(\w+)?\s*(.*)?(?:\r?\n)?([\s\S]*?)```/);
          
          let finalMatch = blockMatch;
          if (!finalMatch) {
             const simpleMatch = part.match(/```(\w+)?\s*([\s\S]*?)```/);
             finalMatch = simpleMatch as any;
          }

          if (finalMatch) {
            const rawLang = finalMatch[1] || 'text';
            const rawHeader = (finalMatch[2] as string)?.trim() || '';
            const codeBody = finalMatch[3]?.trim() || '';
            const resolvedLang = rawLang && rawLang !== 'text' ? rawLang : inferLanguage(codeBody);
            
            const headerName = (rawHeader.includes(' ') || rawHeader.includes('(') || rawHeader.includes('=') || rawHeader.includes('import') || rawHeader.includes('from ')) ? '' : rawHeader;
            
            let metaFilename = '';
            const precedingText = index > 0 ? parts[index - 1] : '';
            const prefixMatch = precedingText.match(/FILENAME:\s*([^\s\n]+)/);
            if (prefixMatch) metaFilename = prefixMatch[1];
            
            const resolvedName = metaFilename || headerName || autoGenerateFileName(resolvedLang, codeBody);
            
            if (resolvedLang === 'vis_prompt' || resolvedLang === 'nano_banana') {
              return <ImageGenerator key={partKey} prompt={codeBody} />;
            }

            if (resolvedLang === 'mermaid') {
              return <MermaidDiagram key={partKey} chart={codeBody} theme={subTheme} />;
            }
            
            if (resolvedLang === 'recharts') {
              return <RechartsRenderer key={partKey} config={codeBody} theme={subTheme} />;
            }

            return <CodeBlock key={partKey} code={codeBody} language={resolvedLang} filename={resolvedName} appTheme={theme} />;
          }
        }
        
        if (part.startsWith('$$') && part.endsWith('$$')) {
          return (
            <div key={partKey} className="my-6 p-6 bg-secondary/20 rounded-3xl border border-border-color overflow-x-auto shadow-inner">
              <MathRenderer math={part.slice(2, -2).trim()} block />
            </div>
          );
        }
        
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          return <MathRenderer key={partKey} math={part.slice(1, -1).trim()} />;
        }
        
        // Use ReactMarkdown for text parts
        const displayMsg = part.replace(/FILENAME:\s*[^\s\n]+/g, '');
        if (!displayMsg.trim() && part.includes('FILENAME:')) return null;

        return (
          <div key={partKey} className="markdown-body text-text-primary leading-relaxed">
            <ReactMarkdown 
              remarkPlugins={REMARK_PLUGINS}
              components={{
                p: ({ children }) => {
                  const processChildren = (child: any): any => {
                    if (typeof child === 'string') {
                      // Check for [ ] and [x] in text nodes
                      const parts = child.split(/(\[[\sxX]\])/);
                      if (parts.length > 1) {
                        return parts.map((part, i) => {
                          const checkboxMatch = part.match(/\[([\sxX])\]/);
                          if (checkboxMatch) {
                            const isCheckedInitial = checkboxMatch[1].toLowerCase() === 'x';
                            return <InteractiveCheckbox key={i} initialChecked={isCheckedInitial} />;
                          }
                          return part;
                        });
                      }
                    }
                    return child;
                  };

                  return (
                    <p className="mb-4 last:mb-0 leading-relaxed">
                      {React.Children.map(children, processChildren)}
                    </p>
                  );
                },
                li: ({ children, checked: initialChecked, ...props }: any) => {
                  const [isChecked, setIsChecked] = useState(!!initialChecked);
                  if (initialChecked !== undefined && initialChecked !== null) {
                    return (
                      <li className="flex items-start gap-2 my-1 list-none group/todo">
                        <label className="relative flex items-center mt-1 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={isChecked} 
                            onChange={() => setIsChecked(!isChecked)}
                            className="peer appearance-none w-4.5 h-4.5 rounded-lg border-2 border-blue-500/30 checked:bg-blue-500 checked:border-blue-500 transition-all shadow-sm"
                          />
                          <svg className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none left-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </label>
                        <span className={`transition-all duration-300 font-medium ${isChecked ? 'text-text-secondary/40 line-through' : 'text-text-primary'}`}>
                          {children}
                        </span>
                      </li>
                    );
                  }
                  return <li className="mb-2 ml-4 list-disc marker:text-blue-500/50">{children}</li>;
                },
                a: ({ href, children }) => {
                  const [showTooltip, setShowTooltip] = useState(false);
                  return (
                    <span className="relative inline-block group/link">
                      <a 
                        href={href} 
                        target="_blank" 
                        rel="noreferrer"
                        onMouseEnter={() => setShowTooltip(true)}
                        onMouseLeave={() => setShowTooltip(false)}
                        className="text-blue-400 hover:text-blue-300 underline underline-offset-4 decoration-blue-500/30 hover:decoration-blue-500 transition-all"
                      >
                        {children}
                      </a>
                      <AnimatePresence>
                        {showTooltip && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute bottom-full left-0 mb-2 p-3 bg-tertiary/90 backdrop-blur-md border border-white/10 rounded-xl shadow-2xl z-[100] min-w-[200px] pointer-events-none"
                          >
                            <div className="flex flex-col gap-1">
                              <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Link Preview</span>
                              <span className="text-[11px] text-text-primary truncate font-mono">{href}</span>
                              <div className="mt-2 text-[9px] text-text-secondary italic">Open in new tab ↗</div>
                            </div>
                            <div className="absolute top-full left-4 border-8 border-transparent border-t-tertiary/90" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </span>
                  );
                },
                strong: ({ children }) => {
                  const text = typeof children === 'string' ? children : '';
                  if (text === 'Bạn' || text === 'User') {
                    return <strong className="font-black text-gray-500/80">Bạn</strong>;
                  }
                  if (text === 'TheMaster' || text === 'Tôi' || text === 'The Master') {
                    return <strong className="font-black text-blue-500 shadow-sm shadow-blue-500/10">TheMaster</strong>;
                  }
                  return <strong className="font-black text-white/90">{children}</strong>;
                },
                em: ({ children }) => {
                  if (matrixMode) {
                    return <em><MatrixTextWrapper trigger={matrixTrigger}>{children}</MatrixTextWrapper></em>;
                  }
                  return <em>{children}</em>;
                }
              }}
            >
              {displayMsg}
            </ReactMarkdown>
          </div>
        );
      })}
    </div>
  );
});

export default MarkdownRenderer;
