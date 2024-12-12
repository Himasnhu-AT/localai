"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { Progress } from "@/components/ui/progress";

import { Sidebar } from "@/components/sidebar";
import { Chat } from "@/components/chat";
import { PDFViewerAndUpload } from "@/components/pdfViewer";

// Placeholder data for system stats
const systemStats = [
  { name: "CPU", value: 45 },
  { name: "RAM", value: 62 },
  { name: "GPU", value: 30 },
  { name: "Storage", value: 75 },
];

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <div className={`${sidebarOpen ? "block" : "hidden"} md:block`}>
        <Sidebar />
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
            <h1 className="text-2xl font-bold">Chat with Docs</h1>
          </div>
          <div className="flex flex-wrap justify-center md:justify-end gap-4 w-full md:w-auto">
            {systemStats.map((stat) => (
              <div key={stat.name} className="flex flex-col items-center w-24">
                <span className="text-sm text-muted-foreground mb-1">
                  {stat.name}
                </span>
                <Progress value={stat.value} className="h-2 w-full" />
                <span className="text-xs mt-1">{stat.value}%</span>
              </div>
            ))}
          </div>
        </header>
        <main className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PDFViewerAndUpload />
            <Chat />
          </div>
        </main>
      </div>
    </div>
  );
}
