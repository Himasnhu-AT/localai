"use client";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { invoke } from "@tauri-apps/api/tauri";
import { Progress } from "@/components/ui/progress";

export default function SettingsPage() {
  const [ollamaSettings, setOllamaSettings] = useState({
    url: "http://localhost:11434",
  });
  const [generalSettings, setGeneralSettings] = useState({
    maxHistoryLength: 50,
    theme: "system",
  });
  const [apiKeys, setApiKeys] = useState({
    openai: "",
    anthropic: "",
    gemini: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [systemInfo, setSystemInfo] = useState({
    memory: { total: 0, used: 0 },
    cpu: { usage: 0 },
    disk: { total: 0, used: 0 },
  });
  const [debugInfo, setDebugInfo] = useState<string>("");

  // Fetch settings on page load
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const settings = await invoke<string>("get_settings");
        const parsedSettings = JSON.parse(settings);
        
        if (parsedSettings.ollama) {
          setOllamaSettings(parsedSettings.ollama);
        }
        
        if (parsedSettings.general) {
          setGeneralSettings(parsedSettings.general);
        }
        
        if (parsedSettings.apiKeys) {
          setApiKeys(parsedSettings.apiKeys);
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
        toast({
          variant: "destructive",
          title: "Failed to load settings",
          description: "Please try again later.",
        });
      }
    };

    const fetchSystemInfo = async () => {
      try {
        const info = await invoke<string>("get_system_info");
        setSystemInfo(JSON.parse(info));
      } catch (error) {
        console.error("Error fetching system info:", error);
      }
    };

    fetchSettings();
    fetchSystemInfo();

    // Update system info every 5 seconds
    const intervalId = setInterval(fetchSystemInfo, 5000);
    return () => clearInterval(intervalId);
  }, []);

  const saveSettings = async () => {
    setIsLoading(true);
    try {
      await invoke("save_settings", {
        settings: JSON.stringify({
          ollama: ollamaSettings,
          general: generalSettings,
          apiKeys: apiKeys,
        }),
      });
      
      toast({
        title: "Settings saved",
        description: "Your settings have been saved successfully.",
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      
      toast({
        variant: "destructive",
        title: "Failed to save settings",
        description: "Please try again later.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const checkChatStorage = async () => {
    try {
      // Generate a test chat
      const testChat = {
        id: "test-storage-" + Date.now(),
        title: "Storage Test",
        messages: [
          { role: "assistant", content: "This is a test message for storage debugging" }
        ],
        created_at: Date.now(),
        updated_at: Date.now()
      };
      
      // Try to save it
      await invoke("save_chat", { chat: testChat });
      
      // Try to load it back
      const loadedChat = await invoke("load_chat", { id: testChat.id });
      
      // Get chat history
      const history = await invoke("get_chat_history");
      
      setDebugInfo(
        `Test chat saved and loaded successfully!
         Chat ID: ${testChat.id}
         Chat history contains ${JSON.stringify(history, null, 2)} entries
         Loaded chat: ${JSON.stringify(loadedChat, null, 2)}`
      );
      
      toast({
        title: "Storage Test Successful",
        description: "Chat was successfully saved and loaded",
      });
    } catch (error) {
      console.error("Storage test failed:", error);
      setDebugInfo(`Storage test failed: ${JSON.stringify(error)}`);
      toast({
        variant: "destructive",
        title: "Storage Test Failed",
        description: typeof error === 'string' ? error : "Unknown error occurred",
      });
    }
  };

  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Ollama Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Ollama URL</label>
              <Input 
                value={ollamaSettings.url}
                onChange={(e) => setOllamaSettings({...ollamaSettings, url: e.target.value})}
                placeholder="http://localhost:11434"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>General Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Max Chat History Length</label>
              <Input 
                type="number"
                value={generalSettings.maxHistoryLength}
                onChange={(e) => setGeneralSettings({...generalSettings, maxHistoryLength: parseInt(e.target.value)})}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Keys</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">OpenAI API Key</label>
              <Input 
                type="password"
                value={apiKeys.openai}
                onChange={(e) => setApiKeys({...apiKeys, openai: e.target.value})}
                placeholder="sk-..."
              />
            </div>
            <div>
              <label className="text-sm font-medium">Anthropic API Key</label>
              <Input 
                type="password"
                value={apiKeys.anthropic}
                onChange={(e) => setApiKeys({...apiKeys, anthropic: e.target.value})}
                placeholder="sk-ant-..."
              />
            </div>
            <div>
              <label className="text-sm font-medium">Google Gemini API Key</label>
              <Input 
                type="password"
                value={apiKeys.gemini}
                onChange={(e) => setApiKeys({...apiKeys, gemini: e.target.value})}
                placeholder="..."
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium">Memory</span>
                <span className="text-sm text-muted-foreground">
                  {formatBytes(systemInfo.memory.used)} / {formatBytes(systemInfo.memory.total)}
                </span>
              </div>
              <Progress value={(systemInfo.memory.used / systemInfo.memory.total) * 100} />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium">CPU Usage</span>
                <span className="text-sm text-muted-foreground">{systemInfo.cpu.usage.toFixed(1)}%</span>
              </div>
              <Progress value={systemInfo.cpu.usage} />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium">Disk</span>
                <span className="text-sm text-muted-foreground">
                  {formatBytes(systemInfo.disk.used)} / {formatBytes(systemInfo.disk.total)}
                </span>
              </div>
              <Progress value={(systemInfo.disk.used / systemInfo.disk.total) * 100} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex justify-end">
        <Button onClick={saveSettings} disabled={isLoading}>
          {isLoading ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <div className="mt-8 space-y-8">
        <div className="space-y-4">
          <h2 className="text-xl font-medium">Storage Debugging</h2>
          <Button onClick={checkChatStorage}>Test Chat Storage</Button>
          
          {debugInfo && (
            <div className="mt-4 p-4 bg-muted rounded-md">
              <h3 className="font-medium mb-2">Debug Information:</h3>
              <pre className="whitespace-pre-wrap text-sm">{debugInfo}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}