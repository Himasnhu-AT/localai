"use client";
import { useState } from "react";
import { Chat } from "@/components/chat";

export default function Home() {
  const [selectedChat, setSelectedChat] = useState<string | null>(null);

  const handleNewChat = () => {
    setSelectedChat(null);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden">
      <header className="flex items-center justify-between p-4 border-b border-border">
        <h1 className="text-xl font-semibold">LocalAI Chat</h1>
      </header>

      <main className="flex-1 p-4 overflow-auto">
        <Chat 
          selectedChat={selectedChat} 
          setSelectedChat={setSelectedChat}
          onNewChat={handleNewChat}
        />
      </main>
    </div>
  );
}
