"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/tauri";

export default function LogsPage() {
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        // You'll need to implement this on the Rust side
        const logsData = await invoke<string>("get_application_logs");
        setLogs(logsData.split('\n'));
      } catch (error) {
        console.error("Error fetching logs:", error);
        setLogs(["Error fetching logs. Please try again later."]);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
    // Set up a periodic refresh
    const intervalId = setInterval(fetchLogs, 30000); // Refresh every 30 seconds

    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Application Logs</h1>
      <Card>
        <CardHeader>
          <CardTitle className="flex justify-between items-center">
            <span>System Logs</span>
            <span className="text-sm text-muted-foreground">
              {loading ? "Loading..." : `${logs.length} entries`}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px] w-full rounded-md border p-4">
            {logs.length > 0 ? (
              <pre className="text-xs font-mono">
                {logs.map((log, index) => (
                  <div 
                    key={index} 
                    className={`py-1 ${
                      log.includes("ERROR") 
                        ? "text-red-500" 
                        : log.includes("WARN") 
                        ? "text-yellow-500" 
                        : log.includes("INFO") 
                        ? "text-blue-500"
                        : ""
                    }`}
                  >
                    {log}
                  </div>
                ))}
              </pre>
            ) : (
              <p className="text-center text-muted-foreground py-4">
                {loading ? "Loading logs..." : "No logs available"}
              </p>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}