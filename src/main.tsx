import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Casca } from "./components/Casca";
import { Roteador } from "./routes/Roteador";
import "./styles/tema.css";
import "./styles/base.css";

const raiz = document.getElementById("raiz");
if (!raiz) throw new Error("Elemento #raiz não encontrado em index.html");

createRoot(raiz).render(
  <StrictMode>
    <Roteador>{(pagina) => <Casca>{pagina}</Casca>}</Roteador>
  </StrictMode>,
);
