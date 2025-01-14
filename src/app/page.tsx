"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Chat } from "@/components/chat";
import { PDFViewerAndUpload } from "@/components/pdfViewer";

export default function Home() {
  const [chatHistory, setChatHistory] = useState<
    { title: string; id: number }[]
  >([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState<number | null>(null);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <div className={`${sidebarOpen ? "block" : "hidden"} md:block`}>
        <Sidebar
          selectedChat={selectedChat}
          setSelectedChat={setSelectedChat}
          chatHistory={chatHistory}
          setChatHistory={setChatHistory}
        />
      </div>
      <div className="flex-1">
        <header className="flex flex-col md:flex-row items-center justify-between p-4 border-b border-border">
          <div className="flex items-center mb-4 md:mb-0">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden mr-2"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu className="h-6 w-6" />
            </Button>
            <h1 className="text-2xl font-bold">
              {selectedChat ? `Chat ID: ${selectedChat}` : `Chat History`}
            </h1>
          </div>
        </header>
        <main className="p-6">
          {selectedChat ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <PDFViewerAndUpload />
              <Chat selectedChat={selectedChat} />
            </div>
          ) : (
            <div className="space-y-2">
              {chatHistory.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => setSelectedChat(chat.id)}
                  className={`flex items-center space-x-2 text-muted-foreground hover:text-primary p-2 rounded-md hover:bg-secondary ${
                    selectedChat === chat.id ? "bg-secondary" : ""
                  }`}
                >
                  <span>{chat.title}</span>
                </button>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
