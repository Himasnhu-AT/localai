"use client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Send, Loader, FileText } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";
import { invoke } from "@tauri-apps/api/tauri";
import PDFViewerAndUpload from "./pdfViewer";

interface ChatProps {
  selectedChat: number | null;
}

// Agent types
const AGENT_TYPES = [
  { id: "default", label: "Default AI" },
  { id: "deepResearch", label: "Deep Research" },
  { id: "shopping", label: "Shopping" },
  { id: "search", label: "Search" },
  { id: "documentSearch", label: "Document Search" },
];

export function Chat({ selectedChat }: ChatProps) {
  const [selectedModel, setSelectedModel] = useState<string | undefined>(
    undefined,
  );
  const [selectedAgent, setSelectedAgent] = useState("default");
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([{ role: "assistant", content: "Hello! How can I assist you today?" }]);
  const [models, setModels] = useState<string[]>([]);
  const [ollamaActive, setOllamaActive] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showDocuments, setShowDocuments] = useState<boolean>(false);

  useEffect(() => {
    // Check if Ollama is active
    invoke("ollama_active")
      .then((response: unknown) => {
        if (typeof response === "string") {
          console.log(response);
          setOllamaActive(true);
        }
      })
      .catch((error: unknown) => {
        console.error("Error checking Ollama status:", error);
        setOllamaActive(false);
      });
    // Fetch models from Ollama
    invoke("ollama_models_present")
      .then((response: unknown) => {
        if (
          Array.isArray(response) &&
          response.every((item) => typeof item === "string")
        ) {
          console.log("Models fetched:", response);
          setModels(response);
        }
      })
      .catch((error: unknown) => {
        console.error("Error fetching models:", error);
      });
  }, []);

  const handleSend = () => {
    if (!selectedModel) {
      toast({
        variant: "destructive",
        title: "ERROR, model not selected",
        description: "Please select a model from dropdown menu",
      });
      return;
    }
    if (chatInput.trim()) {
      setChatHistory((prev) => [...prev, { role: "user", content: chatInput }]);
      setIsLoading(true);
      
      // Add agent type to the parameters
      invoke("generate_response_ollama", {
        model: selectedModel,
        prompt: chatInput,
        agent: selectedAgent
      })
        .then((response: unknown) => {
          if (typeof response === "string") {
            console.log("Generated response:", response);
            setChatHistory((prev) => [
              ...prev,
              {
                role: "assistant",
                content: response,
              },
            ]);
          }
        })
        .catch((error: unknown) => {
          console.error("Error generating response:", error);
          toast({
            variant: "destructive",
            title: "ERROR",
            description: "Failed to generate response",
          });
        })
        .finally(() => {
          setIsLoading(false);
        });
      setChatInput("");
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <CardContent className="flex flex-col h-full p-4">
        {/* Agent Type Selector */}
        <div className="flex justify-between items-center mb-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                Agent: {AGENT_TYPES.find(a => a.id === selectedAgent)?.label || "Default AI"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Select Agent</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={selectedAgent} onValueChange={setSelectedAgent}>
                {AGENT_TYPES.map((agent) => (
                  <DropdownMenuRadioItem key={agent.id} value={agent.id}>
                    {agent.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* Model Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                {selectedModel ? selectedModel : "Choose Model"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuRadioGroup
                value={selectedModel}
                onValueChange={setSelectedModel}
              >
                <DropdownMenuLabel>Ollama</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {models.map((model) => (
                  <DropdownMenuRadioItem key={model} value={model}>
                    {model}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* Document toggle */}
          <Button 
            variant={showDocuments ? "secondary" : "outline"} 
            onClick={() => setShowDocuments(!showDocuments)}
            className="flex items-center gap-2"
          >
            <FileText className="h-4 w-4" />
            {showDocuments ? "Hide Documents" : "Show Documents"}
          </Button>
        </div>
        
        {/* Document uploader (conditionally shown) */}
        {showDocuments && (
          <div className="mb-4">
            <PDFViewerAndUpload />
          </div>
        )}
        
        {/* Chat messages */}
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
          {isLoading && (
            <div className="flex justify-center items-center">
              <Loader className="animate-spin h-6 w-6 text-gray-500" />
            </div>
          )}
        </ScrollArea>
        
        {/* Input area */}
        <div className="flex items-center space-x-2">
          <Input
            type="text"
            placeholder="Type your message..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            className="flex-grow"
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />
          <Button onClick={handleSend} size="icon" disabled={isLoading}>
            {isLoading ? (
              <Loader className="animate-spin h-4 w-4" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        
        {!ollamaActive && (
          <div className="text-red-500 mt-2">
            Ollama service is not active. Please check the service status.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
