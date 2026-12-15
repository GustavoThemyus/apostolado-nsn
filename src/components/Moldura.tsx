import { useContext, useLayoutEffect, type ReactNode } from "react";
import { site } from "../data/site";
import { usarRota } from "../routes/usarRota";
import { ContextoDaCasca } from "./Casca";
import { Lateral } from "./Lateral";
import { Rodape } from "./Rodape";
import { Trilha } from "./Trilha";

/**
 * Tudo o que acompanha uma página: os retratos da lateral, o caminho de
 * navegação e o rodapé. Chega e sai com ela. A barra e o menu, que não saem da
 * tela, recebem daqui só o que dependem da página.
 */
export function Moldura({
  titulo,
  sumario,
  comProgresso = false,
  children,
}: {
  titulo: string;
  sumario?: { aberto: boolean; alternar: () => void };
  comProgresso?: boolean;
  children: ReactNode;
}) {
  const definir = useContext(ContextoDaCasca);
  const { caminho, rota } = usarRota();

  useLayoutEffect(() => {
    definir?.({ caminho, comProgresso, sumario });
  });

  return (
    <>
      {rota?.padrao !== "/" && <Lateral />}
      <Trilha rota={rota} atual={titulo} />
      {children}
      <Rodape
        paragrafos={site.rodape}
        marca={site.marca}
        lema={site.lema}
        email={site.email}
        credito={site.credito}
      />
    </>
  );
}
