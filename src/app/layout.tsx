"use client";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { Sidebar } from "@/components/sidebar";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

interface ChatHistoryItem {
  title: string;
  id: string;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const searchParams = useSearchParams();
  const chatIdFromUrl = searchParams.get("chat");
  
  const [chatHistory, setChatHistory] = useState<ChatHistoryItem[]>([]);
  const [selectedChat, setSelectedChat] = useState<string | null>(chatIdFromUrl);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Update selectedChat when URL changes
  useEffect(() => {
    if (chatIdFromUrl) {
      setSelectedChat(chatIdFromUrl);
    }
  }, [chatIdFromUrl]);
  
  const handleNewChat = () => {
    setSelectedChat(null);
  };
  
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider attribute="class">
          <div className="flex min-h-screen bg-background text-foreground">
            <div className={`${sidebarOpen ? "block" : "hidden"} md:block z-30`}>
              <Sidebar
                selectedChat={selectedChat}
                setSelectedChat={setSelectedChat}
                chatHistory={chatHistory}
                setChatHistory={setChatHistory}
                onNewChat={handleNewChat}
              />
            </div>
            <div className="flex-1">
              {children}
            </div>
          </div>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
