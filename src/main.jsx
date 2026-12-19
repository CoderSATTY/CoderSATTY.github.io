import "./index.css";
import { createRoot } from "react-dom/client";
import App from "./App";

// On reload, clear the old section before App follows any incoming hash.
if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
  const restoration = history.scrollRestoration;
  history.scrollRestoration = "manual";
  if (location.hash) {
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  window.addEventListener(
    "pageshow",
    () => {
      requestAnimationFrame(() => {
        history.scrollRestoration = restoration;
      });
    },
    { once: true },
  );
}

createRoot(document.getElementById("root")).render(<App />);
