import { useContext, useLayoutEffect, type ReactNode } from "react";
import { usarRota } from "../routes/usarRota";
import { ContextoDaCasca } from "./Casca";

/**
 * O que a página diz sobre si à casca do site. Não desenha nada: a barra, o
 * menu e o rodapé já estão na tela e não saem dela quando a página troca.
 */
export function Moldura({
  titulo,
  local,
  sumario,
  comProgresso = false,
  children,
}: {
  titulo: string;
  local?: string;
  sumario?: { aberto: boolean; alternar: () => void };
  comProgresso?: boolean;
  children: ReactNode;
}) {
  const definir = useContext(ContextoDaCasca);
  const { caminho } = usarRota();

  useLayoutEffect(() => {
    definir?.({ caminho, titulo, local, comProgresso, sumario });
  });

  return <>{children}</>;
}
