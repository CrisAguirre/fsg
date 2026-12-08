import GhostFibers from "../ui/GhostFibers.jsx";
import { useTheme } from "../../context/useTheme";
import "./AppBackground.css";

/** Fondo animado persistente detrás de todas las rutas de la app. */
export default function AppBackground() {
  const { isDark } = useTheme();
  return (
    <GhostFibers
      className="app-background"
      aria-hidden="true"
      lightMode={!isDark}
      glowColor={isDark ? "#d2d2d2" : "#1f1f1f"}
      lineColor={isDark ? "#ffffff" : "#000000"}
      secondaryColor={isDark ? "#7a7a7a" : "#555555"}
      density={1.2}
      speed={0.28}
    />
  );
}
