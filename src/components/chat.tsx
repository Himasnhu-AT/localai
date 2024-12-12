"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Send } from "lucide-react";

export function Chat() {
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([{ role: "assistant", content: "Hello! How can I assist you today?" }]);

  const handleSend = () => {
    if (chatInput.trim()) {
      setChatHistory((prev) => [...prev, { role: "user", content: chatInput }]);
      // Here you would typically call your chat API
      // For now, we'll just add a placeholder response
      setTimeout(() => {
        setChatHistory((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              "I'm an AI assistant. How can I help you with your documents?",
          },
        ]);
      }, 1000);
      setChatInput("");
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <CardContent className="flex flex-col h-full p-4">
        <ScrollArea className="flex-grow mb-4">
          {chatHistory.map((message, index) => (
            <div
              key={index}
              className={`mb-4 flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] p-3 rounded-lg ${message.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
              >
                <p className="text-sm">{message.content}</p>
              </div>
            </div>
          ))}
        </ScrollArea>
        <div className="flex items-center">
          <Input
            type="text"
            placeholder="Type your message..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            className="flex-grow mr-2"
            onKeyPress={(e) => e.key === "Enter" && handleSend()}
          />
          <Button onClick={handleSend} size="icon">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
