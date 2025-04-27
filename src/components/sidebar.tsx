import Link from "next/link";
import { FileText, MessageSquare, Settings, Info } from "lucide-react";
import ThemeSwitcher from "./themeSwitcher";
import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/tauri";
import { usePathname } from "next/navigation";

const navItems = [
  { icon: MessageSquare, label: "Chat", href: "/" },
  { icon: FileText, label: "Logs", href: "/logs" },
  { icon: Settings, label: "Settings", href: "/settings" },
  { icon: Info, label: "About", href: "/about" },
];

interface SidebarProps {
  selectedChat: number | null;
  setSelectedChat: (id: number) => void;
  chatHistory: { title: string; id: number }[];
  setChatHistory: (chats: { title: string; id: number }[]) => void;
}

export function Sidebar({
  selectedChat,
  setSelectedChat,
  chatHistory,
  setChatHistory,
}: SidebarProps) {
  const pathname = usePathname();

  useEffect(() => {
    const fetchChatHistory = async () => {
      const chatsJson = await invoke<string>("get_chat_history");
      const chats = JSON.parse(chatsJson) as { title: string; id: number }[];
      setChatHistory(chats);
    };
    fetchChatHistory();
  }, [setChatHistory]);

  return (
    <aside className="w-64 bg-background p-4 h-screen border-r border-border">
      <nav>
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
          <ThemeSwitcher />
        </ul>
        <h1 className="mt-4 ml-3 flex items-center space-x-2 p-2 rounded-md ">
          Chat History
        </h1>
        <ul className="mt-1 space-y-2">
          {chatHistory.map((chat) => (
            <li key={chat.id}>
              <button
                onClick={() => setSelectedChat(chat.id)}
                className={`flex items-center space-x-2 text-muted-foreground hover:text-primary p-2 rounded-md hover:bg-secondary ${
                  selectedChat === chat.id ? "bg-secondary" : ""
                }`}
              >
                <MessageSquare className="w-5 h-5" />
                <span>{chat.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
