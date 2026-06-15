import React from "react";
import { motion } from "motion/react";
import {
  Plus,
  Settings,
  LogOut,
  Cloud,
  Trash2,
  Menu,
  History,
  HardDrive,
  X,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  DragEndEvent,
  DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Chat, Folder, Theme, AIMode } from "../types";
import FolderItem from "./FolderItem";
import SortableChatItem from "./SortableChatItem";

interface SidebarProps {
  user: any;
  isOpen: boolean;
  chats: Chat[];
  folders: Folder[];
  activeChatId: string | null;
  deletingChatId: string | null;
  binaryTitle: string;
  theme: Theme;
  chatSearch: string;
  chatSearchMode: AIMode | "All";
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, e: React.MouseEvent) => void;
  onDeleteChat: (id: string, e: React.MouseEvent) => void;
  onRenameFolder: (id: string, e: React.MouseEvent) => void;
  onDeleteFolder: (id: string) => void;
  onChatSearchChange: (val: string) => void;
  onChatSearchModeChange: (mode: AIMode | "All") => void;
  onLogout: () => void;
  onOpenAuth: () => void;
  onSync: () => void;
  onClearHistory: () => void;
  onDragEnd: (event: DragEndEvent) => void;
  onDragStart: (event: DragStartEvent) => void;
  filteredChats: Chat[];
  onCloseSidebar?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  user,
  isOpen,
  chats,
  folders,
  activeChatId,
  deletingChatId,
  binaryTitle,
  theme,
  chatSearch,
  chatSearchMode,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onRenameFolder,
  onDeleteFolder,
  onChatSearchChange,
  onChatSearchModeChange,
  onLogout,
  onOpenAuth,
  onSync,
  onClearHistory,
  onDragEnd,
  onDragStart,
  filteredChats,
  onCloseSidebar,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  return (
    <motion.aside
      initial={false}
      animate={{ width: isOpen ? 320 : 0, opacity: isOpen ? 1 : 0 }}
      className="relative flex flex-col bg-secondary border-r border-white/5 h-full overflow-hidden z-20"
    >
      <div className="p-6 flex flex-col h-full">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <span className="text-sm font-black tracking-tighter">TM</span>
            </div>
            <div className="flex flex-col">
              <h1 className="text-sm font-black uppercase tracking-tight text-text-primary">
                TheMaster
              </h1>
            </div>
          </div>
          {onCloseSidebar && (
            <button
              onClick={onCloseSidebar}
              className="p-2 hover:bg-white/5 rounded-xl border border-white/5 text-text-secondary hover:text-text-primary transition-all"
              title="Tắt sidebar"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-between px-5 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl transition-all shadow-xl shadow-blue-600/20 mb-8 group overflow-hidden relative"
        >
          <div className="flex items-center gap-3 relative z-10">
            <Plus
              size={18}
              strokeWidth={3}
              className="group-hover:rotate-90 transition-transform duration-500"
            />
            <span className="text-xs font-black uppercase tracking-widest">
              New Session
            </span>
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
        </button>

        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-4 px-2">
            <div className="flex items-center gap-2">
              <History size={14} className="text-text-secondary" />
              <span className="text-[10px] font-black uppercase tracking-widest text-text-secondary">
                Recent Neural Links
              </span>
            </div>
            <button
              onClick={onClearHistory}
              className="p-1 px-2 hover:bg-red-500/10 text-[9px] font-black uppercase tracking-widest text-text-secondary hover:text-red-500 rounded-lg transition-all border border-transparent hover:border-red-500/20"
            >
              Clear
            </button>
          </div>

          <div className="mb-4 px-2 relative group">
            <input
              type="text"
              placeholder="Search threads..."
              value={chatSearch}
              onChange={(e) => onChatSearchChange(e.target.value)}
              className="w-full bg-tertiary/50 border border-white/5 rounded-xl px-4 py-2 text-xs placeholder:text-text-secondary/30 focus:border-blue-500/30 focus:ring-4 focus:ring-blue-500/5 transition-all outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar pb-6 space-y-2">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
              onDragStart={onDragStart}
            >
              {folders.map((folder) => (
                <FolderItem
                  key={folder.id}
                  folder={folder}
                  isOver={false}
                  onRename={onRenameFolder}
                  onDelete={onDeleteFolder}
                  chats={filteredChats.filter((c) => c.folderId === folder.id)}
                  activeChatId={activeChatId}
                  deletingChatId={deletingChatId}
                  binaryTitle={binaryTitle}
                  theme={theme}
                  onSelectChat={onSelectChat}
                  onRenameChat={onRenameChat}
                  onDeleteChat={onDeleteChat}
                />
              ))}

              <div className="pt-4 border-t border-white/5 pb-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary/40 px-3">
                  Uncategorized
                </span>
              </div>
              <SortableContext
                items={filteredChats
                  .filter((c) => !c.folderId)
                  .map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                {filteredChats
                  .filter((c) => !c.folderId)
                  .map((chat) => (
                    <SortableChatItem
                      key={chat.id}
                      chat={chat}
                      activeChatId={activeChatId}
                      deletingChatId={deletingChatId}
                      binaryTitle={binaryTitle}
                      theme={theme}
                      onSelect={onSelectChat}
                      onRename={onRenameChat}
                      onDelete={onDeleteChat}
                    />
                  ))}
              </SortableContext>
            </DndContext>
          </div>
        </div>

        <div className="pt-6 border-t border-white/5 flex flex-col gap-3">
          {user ? (
            <div className="flex items-center justify-between p-3 bg-tertiary/30 rounded-[1.5rem] border border-white/5 group">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-8 h-8 rounded-xl bg-blue-600/20 flex items-center justify-center text-blue-400 font-black text-xs shrink-0">
                  {user.username[0].toUpperCase()}
                </div>
                <div className="flex flex-col truncate">
                  <span className="text-xs font-bold text-text-primary truncate">
                    {user.username}
                  </span>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[9px] font-black uppercase text-emerald-500/80">
                      Authorized
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="p-2 hover:bg-red-500/10 text-text-secondary hover:text-red-500 rounded-xl transition-all opacity-0 group-hover:opacity-100"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="w-full py-4 text-[10px] font-black uppercase tracking-widest text-text-secondary hover:text-blue-400 bg-white/5 hover:bg-blue-500/5 border border-white/5 hover:border-blue-500/20 rounded-2xl transition-all flex items-center justify-center gap-2 group"
            >
              <Cloud size={14} className="group-hover:animate-bounce" />
              Master Sync Activation
            </button>
          )}
        </div>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
