"use client";
import { useState, useEffect, useRef } from "react";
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
import { v4 as uuidv4 } from 'uuid';

interface ChatProps {
  selectedChat: string | null;
  setSelectedChat: (id: string | null) => void;
  onNewChat: () => void;
}

// Agent types
const AGENT_TYPES = [
  { id: "default", label: "Default AI" },
  { id: "deepResearch", label: "Deep Research" },
  { id: "shopping", label: "Shopping" },
  { id: "search", label: "Search" },
  { id: "documentSearch", label: "Document Search" },
];

// Chat message interface
interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// Full chat interface
interface Chat {
  id: string;
  title: string;
  messages: ChatMessage[];
  created_at: number;
  updated_at: number;
}

export function Chat({ selectedChat, setSelectedChat, onNewChat }: ChatProps) {
  const [selectedModel, setSelectedModel] = useState<string | undefined>(undefined);
  const [selectedAgent, setSelectedAgent] = useState("default");
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Hello! How can I assist you today?" },
  ]);
  const [chatTitle, setChatTitle] = useState<string>("New Chat");
  const [models, setModels] = useState<string[]>([]);
  const [ollamaActive, setOllamaActive] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showDocuments, setShowDocuments] = useState<boolean>(false);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  
  // Ref for scroll container
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messageEndRef = useRef<HTMLDivElement>(null);

  // Check if Ollama is active and fetch models
  useEffect(() => {
    invoke("ollama_active")
      .then((response: unknown) => {
        if (typeof response === "string") {
          console.log("Ollama active response:", response);
          setOllamaActive(true);
        }
      })
      .catch((error: unknown) => {
        console.error("Error checking Ollama status:", error);
        setOllamaActive(false);
      });

    invoke("ollama_models_present")
      .then((response: unknown) => {
        if (Array.isArray(response) && response.every((item) => typeof item === "string")) {
          console.log("Models fetched:", response);
          setModels(response);
        }
      })
      .catch((error: unknown) => {
        console.error("Error fetching models:", error);
      });
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const scrollToBottom = () => {
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Load chat when selectedChat changes
  useEffect(() => {
    if (selectedChat) {
      loadChat(selectedChat);
    } else {
      // Reset to a new chat
      setCurrentChatId(null);
      setChatTitle("New Chat");
      setChatMessages([{ role: "assistant", content: "Hello! How can I assist you today?" }]);
    }
  }, [selectedChat]);

  // Load a chat by ID
  const loadChat = async (chatId: string) => {
    try {
      const chat = await invoke<Chat>("load_chat", { id: chatId });
      console.log("Loaded chat:", chat);
      setChatTitle(chat.title);
      setChatMessages(chat.messages);
      setCurrentChatId(chat.id);
    } catch (error) {
      console.error("Error loading chat:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load chat",
      });
    }
  };

  // Generate the first message's content as the title
  const generateTitle = (message: string): string => {
    // Limit title to first 30 chars of first line
    const firstLine = message.split('\n')[0].trim();
    return firstLine.length > 30 ? firstLine.substring(0, 27) + '...' : firstLine;
  };

  // Handle sending a message
  const handleSend = async () => {
    if (!selectedModel) {
      toast({
        variant: "destructive",
        title: "ERROR, model not selected",
        description: "Please select a model from dropdown menu",
      });
      return;
    }

    if (chatInput.trim()) {
      // Store input before clearing
      const userInputText = chatInput;
      
      // Add user message to UI immediately for responsiveness
      const userMessage = { role: "user" as const, content: userInputText };
      const updatedMessages = [...chatMessages, userMessage];
      setChatMessages(updatedMessages);
      
      // Clear input and set loading state
      setChatInput("");
      setIsLoading(true);
      
      try {
        // Generate response from AI using the backend that now handles chat saving
        console.log("Sending to Ollama, model:", selectedModel, "prompt:", userInputText);
        const responseJson = await invoke<string>("generate_response_ollama", {
          model: selectedModel,
          prompt: userInputText,
          agent: selectedAgent,
          chat_id: currentChatId,
          chat_title: chatTitle
        });
        
        // Parse the response JSON
        console.log("Received response JSON:", responseJson);
        const responseData = JSON.parse(responseJson);
        console.log("Parsed response data:", responseData);
        
        // Update UI with AI response
        const aiMessage = { role: "assistant" as const, content: responseData.response };
        const finalMessages = [...updatedMessages, aiMessage];
        setChatMessages(finalMessages);
        
        // If this is a new chat, we need to set the ID from the response
        if (!currentChatId) {
          console.log("Setting new chat ID:", responseData.id);
          setCurrentChatId(responseData.id);
          setSelectedChat(responseData.id);
          setChatTitle(responseData.title);
        }
      } catch (error) {
        console.error("Error generating response:", error);
        toast({
          variant: "destructive",
          title: "ERROR",
          description: "Failed to generate response",
        });
        
        // Remove the user message if AI response failed
        setChatMessages(previousMessages); // Use the stored state for rollback
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Create a new chat
  const createNewChat = () => {
    setCurrentChatId(null);
    setChatTitle("New Chat");
    setChatMessages([{ role: "assistant", content: "Hello! How can I assist you today?" }]);
    setSelectedChat(null);
    onNewChat();
  };

  return (
    <Card className="h-full flex flex-col">
      <CardContent className="flex flex-col h-full p-4">
        {/* Chat title and controls */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium">{chatTitle}</h2>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={createNewChat}
              className="ml-2"
            >
              New Chat
            </Button>
          </div>
        </div>
        
        {/* Agent Type and Model Selectors */}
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
        <div className="flex-grow relative overflow-hidden mb-4">
          <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
            <div className="space-y-4 pb-4">
              {chatMessages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-lg ${
                      message.role === "user" 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-center items-center py-2">
                  <Loader className="animate-spin h-6 w-6 text-gray-500" />
                </div>
              )}
              <div ref={messageEndRef} />
            </div>
          </ScrollArea>
        </div>
        
        {/* Input area */}
        <div className="flex items-center space-x-2">
          <Input
            type="text"
            placeholder="Type your message..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            className="flex-grow"
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            disabled={isLoading}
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
