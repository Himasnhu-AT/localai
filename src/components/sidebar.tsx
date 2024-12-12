import Link from "next/link";
import { FileText, MessageSquare, Settings, Info } from "lucide-react";
import ThemeSwitcher from "./themeSwitcher";

const navItems = [
  { icon: MessageSquare, label: "Chat History", href: "#" },
  { icon: FileText, label: "Logs", href: "#" },
  { icon: Settings, label: "Settings", href: "#" },
  { icon: Info, label: "About", href: "#" },
];

export function Sidebar() {
  return (
    <aside className="w-64 bg-background p-4 h-screen border-r border-border">
      <nav>
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.label}>
              <Link
                href={item.href}
                className="flex items-center space-x-2 text-muted-foreground hover:text-primary p-2 rounded-md hover:bg-secondary"
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
          <ThemeSwitcher />
        </ul>
      </nav>
    </aside>
  );
}
