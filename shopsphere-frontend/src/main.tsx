import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./lib/i18n";

import { store } from "./app/store";
import { setupInterceptors } from "./lib/axios";

setupInterceptors(store);

createRoot(document.getElementById("root")!).render(<App />);
