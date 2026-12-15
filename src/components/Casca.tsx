import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Lateral } from "./Lateral";
import { site } from "../data/site";
import { usarProgressoDeLeitura } from "../hooks/usarProgressoDeLeitura";
import { usarTema } from "../hooks/usarTema";
import { Elo } from "../routes/Elo";
import { SECOES_DO_MENU, rotaPorPadrao } from "../routes/rotas";
import { usarRota } from "../routes/usarRota";
import { BarraSuperior } from "./BarraSuperior";
import { MenuPrincipal } from "./MenuPrincipal";
import { Rodape } from "./Rodape";
import { SeletorDeTema } from "./SeletorDeTema";
import { Trilha } from "./Trilha";

/** O que cada página diz à casca: o resto do cabeçalho não muda de uma página para outra. */
export interface ConfigDaCasca {
  caminho: string;
  titulo: string;
  local?: string;
  comProgresso: boolean;
  sumario?: { aberto: boolean; alternar: () => void };
}

export const ContextoDaCasca = createContext<((config: ConfigDaCasca) => void) | null>(null);

/**
 * A parte do site que não troca de página: a barra, o menu, os retratos da
 * lateral e o rodapé. Fica montada, e só o miolo muda quando se navega.
 */
export function Casca({ children }: { children: ReactNode }) {
  const { caminho } = usarRota();
  /* o painel tem a moldura dele, sem a barra do site */
  return caminho.startsWith("/admin") ? <>{children}</> : <CascaDoSite>{children}</CascaDoSite>;
}

function CascaDoSite({ children }: { children: ReactNode }) {
  const [menuAberto, definirMenuAberto] = useState(false);
  const { tema, alternar } = usarTema();
  const { rota, caminho } = usarRota();
  const [config, definirConfig] = useState<Omit<ConfigDaCasca, "sumario"> & {
    sumario?: { aberto: boolean };
  }>();
  const alternarSumario = useRef<() => void>();
  const progresso = usarProgressoDeLeitura(config?.comProgresso ?? false);

  const definir = useCallback((nova: ConfigDaCasca) => {
    alternarSumario.current = nova.sumario?.alternar;
    const { sumario, ...resto } = nova;
    definirConfig((atual) =>
      atual &&
      atual.caminho === resto.caminho &&
      atual.titulo === resto.titulo &&
      atual.local === resto.local &&
      atual.comProgresso === resto.comProgresso &&
      atual.sumario?.aberto === sumario?.aberto &&
      !!atual.sumario === !!sumario
        ? atual
        : { ...resto, sumario: sumario && { aberto: sumario.aberto } },
    );
  }, []);

  /* o menu aberto não atravessa uma troca de página */
  useEffect(() => definirMenuAberto(false), [caminho]);

  /* a configuração de uma página que já saiu não vale para a seguinte */
  const daPaginaAtual = config?.caminho === caminho ? config : undefined;
  const titulo = daPaginaAtual?.titulo ?? rota?.titulo ?? "";
  const sumario = daPaginaAtual?.sumario;

  const aoAlternarSumario = useMemo(() => () => alternarSumario.current?.(), []);

  return (
    <ContextoDaCasca.Provider value={definir}>
      <a className="pular-para-conteudo" href="#conteudo">
        Pular para o conteúdo
      </a>

      <BarraSuperior
        marca={site.marcaCurta}
        local={daPaginaAtual?.local ?? titulo}
        progresso={daPaginaAtual?.comProgresso ? progresso : undefined}
        menu={
          <button
            type="button"
            className="barra__botao barra__botao--menu"
            onClick={() => definirMenuAberto(true)}
            aria-haspopup="dialog"
            aria-expanded={menuAberto}
          >
            <svg
              className="barra__barras"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            Menu
          </button>
        }
      >
        <nav className="barra__site" aria-label="Seções do site">
          {SECOES_DO_MENU.map((padrao) => (
            <Elo
              key={padrao}
              para={padrao}
              className="barra__botao barra__botao--secao"
            >
              {rotaPorPadrao(padrao)?.curto ?? rotaPorPadrao(padrao)?.titulo}
            </Elo>
          ))}
        </nav>
        <SeletorDeTema tema={tema} aoAlternar={alternar} />
        {sumario && (
          <button
            type="button"
            className="barra__botao barra__botao--secao barra__botao--sumario"
            onClick={aoAlternarSumario}
            aria-expanded={sumario.aberto}
            aria-haspopup="dialog"
          >
            Sumário
          </button>
        )}
      </BarraSuperior>

      <main className="moldura conteudo" id="conteudo">
        {rota?.padrao !== "/" && <Lateral />}
        <Trilha rota={rota} atual={daPaginaAtual?.titulo} />
        {children}
        <Rodape
          paragrafos={site.rodape}
          marca={site.marca}
          lema={site.lema}
          email={site.email}
          credito={site.credito}
        />
      </main>

      <MenuPrincipal
        aberto={menuAberto}
        aoFechar={() => definirMenuAberto(false)}
      />
    </ContextoDaCasca.Provider>
  );
}
