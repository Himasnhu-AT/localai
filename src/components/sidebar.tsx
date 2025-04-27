import Link from "next/link";
import { FileText, MessageSquare, Settings, Info, Plus, Trash2, Edit2 } from "lucide-react";
import ThemeSwitcher from "./themeSwitcher";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/tauri";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "./ui/dropdown-menu";

const navItems = [
  { icon: MessageSquare, label: "Chat", href: "/" },
  { icon: FileText, label: "Logs", href: "/logs" },
  { icon: Settings, label: "Settings", href: "/settings" },
  { icon: Info, label: "About", href: "/about" },
];

interface ChatHistoryItem {
  title: string;
  id: string;
}

interface SidebarProps {
  selectedChat: string | null;
  setSelectedChat: (id: string | null) => void;
  chatHistory: ChatHistoryItem[];
  setChatHistory: (chats: ChatHistoryItem[]) => void;
  onNewChat: () => void;
}

export function Sidebar({
  selectedChat,
  setSelectedChat,
  chatHistory,
  setChatHistory,
  onNewChat,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isEditingTitle, setIsEditingTitle] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    fetchChatHistory();
  }, []);

  const fetchChatHistory = async () => {
    try {
      const chats = await invoke<ChatHistoryItem[]>("get_chat_history");
      setChatHistory(chats);
    } catch (error) {
      console.error("Failed to fetch chat history:", error);
    }
  };

  const handleChatClick = (chatId: string) => {
    setSelectedChat(chatId);
    // Navigate to the home page with the chat ID as a query parameter
    router.push(`/?chat=${chatId}`);
  };

  const handleDeleteChat = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      await invoke("delete_chat", { id });
      
      // Update local state
      setChatHistory(chatHistory.filter(chat => chat.id !== id));
      
      // If the deleted chat was selected, clear selection
      if (selectedChat === id) {
        setSelectedChat(null);
        router.push('/');
      }
    } catch (error) {
      console.error("Failed to delete chat:", error);
    }
  };

  const handleEditTitle = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    const chat = chatHistory.find(c => c.id === id);
    if (chat) {
      setIsEditingTitle(id);
      setEditTitle(chat.title);
    }
  };

  const saveEditedTitle = async (id: string) => {
    if (!editTitle.trim()) return;
    
    try {
      await invoke("update_chat_title", { id, newTitle: editTitle });
      
      // Update local state
      setChatHistory(
        chatHistory.map(chat => 
          chat.id === id ? { ...chat, title: editTitle } : chat
        )
      );
      
      setIsEditingTitle(null);
    } catch (error) {
      console.error("Failed to update chat title:", error);
    }
  };

  const handleNewChat = () => {
    onNewChat();
    router.push('/');
  };

  return (
    <aside className="w-64 bg-background p-4 h-screen border-r border-border flex flex-col">
      <div className="mb-4">
        <Button 
          className="w-full justify-start" 
          variant="outline"
          onClick={handleNewChat}
        >
          <Plus className="w-4 h-4 mr-2" />
          New Chat
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.label}>
              <Link
                href={item.href}
                className={`flex items-center space-x-2 p-2 rounded-md hover:bg-secondary ${
                  pathname === item.href 
                    ? "text-primary bg-secondary" 
                    : "text-muted-foreground hover:text-primary"
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mt-6 mb-2 font-medium text-sm text-muted-foreground px-2">
          Chat History
        </h2>
        
        <ul className="space-y-1">
          {chatHistory.map((chat) => (
            <li key={chat.id}>
              {isEditingTitle === chat.id ? (
                <div className="flex items-center p-1">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEditedTitle(chat.id);
                      if (e.key === 'Escape') setIsEditingTitle(null);
                    }}
                    onBlur={() => saveEditedTitle(chat.id)}
                    autoFocus
                    className="flex-1 p-1 bg-background border rounded-md"
                  />
                </div>
              ) : (
                <div
                  onClick={() => handleChatClick(chat.id)}
                  className={`flex items-center justify-between p-2 rounded-md hover:bg-secondary cursor-pointer ${
                    selectedChat === chat.id ? "bg-secondary" : ""
                  }`}
                >
                  <div className="flex items-center truncate">
                    <MessageSquare className="w-4 h-4 mr-2 shrink-0 text-muted-foreground" />
                    <span className="truncate text-sm">{chat.title}</span>
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <Settings className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={(e) => handleEditTitle(chat.id, e as React.MouseEvent)}>
                        <Edit2 className="mr-2 h-4 w-4" />
                        <span>Rename</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => handleDeleteChat(chat.id, e as React.MouseEvent)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        <span>Delete</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </li>
          ))}
          {chatHistory.length === 0 && (
            <li className="text-sm text-muted-foreground px-2 py-1">
              No chat history yet
            </li>
          )}
        </ul>
      </nav>
      
      <div className="mt-auto pt-4">
        <ThemeSwitcher />
      </div>
    </aside>
  );
}
