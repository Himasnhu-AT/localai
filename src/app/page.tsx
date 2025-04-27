"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { Chat } from "@/components/chat";

export default function Home() {
  const [selectedChat, setSelectedChat] = useState<number | null>(null);

  return (
    <>
      <header className="flex flex-col md:flex-row items-center justify-between p-4 border-b border-border">
        <div className="flex items-center mb-4 md:mb-0">
          <h1 className="text-2xl font-bold">
            {selectedChat ? `Chat ID: ${selectedChat}` : `Chat History`}
          </h1>
        </div>
      </header>
      <main className="p-6">
        {selectedChat ? (
          <Chat selectedChat={selectedChat} />
        ) : (
          <div className="text-center p-8">
            <h2 className="text-xl font-semibold mb-2">No chat selected</h2>
            <p className="text-muted-foreground mb-4">Select a chat from the sidebar or start a new conversation</p>
            <Button onClick={() => setSelectedChat(Date.now())}>
              Start New Chat
            </Button>
          </div>
        )}
      </main>
    </>
  );
}
