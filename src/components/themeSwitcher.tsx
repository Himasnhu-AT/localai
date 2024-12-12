import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const ThemeSwitcher = () => {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
      {theme === "dark" ? (
        <li>
          <div className="flex items-center space-x-2 text-muted-foreground hover:text-primary p-2 rounded-md hover:bg-secondary">
            <Sun className="w-5 h-5" />
            <span>Light Mode</span>
          </div>
        </li>
      ) : (
        <li>
          <div className="flex items-center space-x-2 text-muted-foreground hover:text-primary p-2 rounded-md hover:bg-secondary">
            <Moon className="w-5 h-5" />
            <span>Dark Mode</span>
          </div>
        </li>
      )}
      {/* Toggle Theme */}
    </button>
  );
};

export default ThemeSwitcher;
