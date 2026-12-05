import { Deslize } from "./Deslize";
import { Fragment, type ReactNode } from "react";
import {
  analisarMissa,
  celebracoesDoOrdo,
  anuncioDe,
  ladoDeCa,
  ladosDoDia,
  type Anuncio,
  patrocinioDoGrau,
  soAsPermitidas,
  naQuaresma,
  soONomeDaMissa,
  type Celebracao,
  type DiaDoOrdo,
} from "../calendar/ordo";
import { NOME_DA_PENITENCIA } from "../calendar/penitencia";
import { NOME_DO_TEMPO } from "../calendar/tipos";
import { NomeDaFesta } from "./NomeDaFesta";
import { NotasDoOrdo } from "./NotasDoOrdo";
import { Seta } from "./Seta";
import { TabelaDaMissa } from "./TabelaDaMissa";
import { postagemDoDia } from "../calendar/vinculo";
import { publicadas } from "../data/postagens";
import { folhetoDoAnexo } from "../calendar/proprioDoDia";
import { comoIso } from "../calendar/dias";
import { Elo } from "../routes/Elo";

function EloDoProprio({
  anexo,
  children,
}: {
  anexo: { nome: string; url: string };
  children: ReactNode;
}) {
  const folheto = folhetoDoAnexo(anexo.url);
  if (folheto) {
    return (
      <Elo para={`/folhetos/${folheto}`} className="elo-texto">
        {children}
      </Elo>
    );
  }
  return (
    <a
      className="elo-texto elo-texto--externo"
      href={anexo.url}
      target="_blank"
      rel="noreferrer noopener external"
    >
      {children}
    </a>
  );
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
  "agosto", "setembro", "outubro", "novembro", "dezembro"];

const NOME_DA_COR: Record<string, string> = {
  branco: "Branco", vermelho: "Vermelho", verde: "Verde",
  roxo: "Roxo", preto: "Preto", rosa: "Rosa",
};

function Ficha({ grau, rito, cor, tempo }: Pick<DiaDoOrdo, "grau" | "rito" | "cor"> & {
  tempo?: DiaDoOrdo["tempo"];
}) {
  return (
    <dl className="dia__detalhes">
      {tempo && (
        <div>
          <dt>Tempo</dt>
          <dd>{NOME_DO_TEMPO[tempo]}</dd>
        </div>
      )}
      <div>
        <dt>Cor</dt>
        <dd>
          <span className={`dia__amostra dia__amostra--${cor}`} aria-hidden="true" />
          <span className={`cor cor--${cor}`}>{NOME_DA_COR[cor]}</span>
        </dd>
      </div>
      {grau && (
        <div>
          <dt>Grau</dt>
          <dd>{grau}</dd>
        </div>
      )}
      {rito && (
        <div>
          <dt>Rito</dt>
          <dd>{rito}</dd>
        </div>
      )}
    </dl>
  );
}

function BlocoDaCelebracao({
  celebracao,
  primeira,
  quaresma,
  soONome,
  anunciada,
  semProprio,
}: {
  celebracao: Celebracao;
  primeira: boolean;
  quaresma: boolean;
  soONome: boolean;
  /** O nome e a ficha já estão no alto do painel. */
  anunciada?: boolean;
  /** O próprio já está dito na aba do painel. */
  semProprio?: string;
}) {
  const naMissa = analisarMissa(celebracao.missa);
  const permitidas = celebracao.permitidas.map(soAsPermitidas);
  const rotulo = celebracao.rotulo?.replace(/\s*:\s*$/, "").trim();

  const corpo = (
    <>
      {!anunciada && celebracao.posto && (primeira || !!rotulo) && (
        <p className="ordo__celebracao-posto">{celebracao.posto}</p>
      )}

      {celebracao.proprio && celebracao.proprio !== semProprio && (
        <p className="ordo__celebracao-proprio">{celebracao.proprio}</p>
      )}

      {celebracao.titulo && <p className="ordo__celebracao-rotulo">{celebracao.titulo}</p>}

      {!anunciada && celebracao.ficha && (
        <>
          {primeira && !celebracao.junta && (
            <p className="ordo__celebracao-posto">{celebracao.ficha.nome}</p>
          )}
          {celebracao.ficha.subtitulo && (
            <p className="ordo__patrocinio">{celebracao.ficha.subtitulo}</p>
          )}
          <Ficha {...celebracao.ficha} />
          {celebracao.ficha.cores && <p className="ordo__cores">{celebracao.ficha.cores}.</p>}
        </>
      )}

      {naMissa && (
        <TabelaDaMissa
          naMissa={naMissa}
          quaresma={quaresma}
          soONome={soONome}
          titulo={anunciada || (primeira && !celebracao.ficha) ? "Na Missa deste dia" : "Na Missa"}
        />
      )}

      {!naMissa && celebracao.missa && <p className="ordo__missa">{celebracao.missa}</p>}

      {permitidas.length > 0 && (
        <p className="ordo__permitidas">
          <span className="ordo__permitidas-rotulo">Missas permitidas</span>
          {permitidas.join("; ")}
        </p>
      )}

      <NotasDoOrdo notas={celebracao.notas} />
    </>
  );

  if (primeira) return <section className="ordo__celebracao">{corpo}</section>;

  return (
    <details className="ordo__celebracao ordo__celebracao--outra">
      <summary className="ordo__celebracao-resumo">
        <span className="ordo__celebracao-rotulo">{rotulo ?? celebracao.ficha?.nome ?? celebracao.posto ?? "Outra Missa"}</span>
      </summary>
      {corpo}
    </details>
  );
}

export function DetalheDoOrdo({ dia }: { dia: DiaDoOrdo }) {
  const celebracoes = celebracoesDoOrdo(dia);
  const { daqui, universal } = ladosDoDia(celebracoes);
  const { patrocinio, grau: rito } = patrocinioDoGrau(dia.rito);
  const paraVinculo = {
    nome: dia.nome,
    data: dia.data,
    comemoracoes: analisarMissa(celebracoes[0]?.missa)?.comemoracoes,
  };
  const postagem = postagemDoDia(publicadas(), paraVinculo);

  const emLista = (missas: Celebracao[], jaDito: { anunciada?: boolean; proprio?: string } = {}) =>
    missas.map((c, i) => (
      <Fragment key={i}>
        {c.alternativa && !missas[i - 1]?.alternativa && (
          <p className="ordo__escolha">
            {c.ficha ? "É possível também celebrar:" : "Pode-se celebrar, à escolha:"}
          </p>
        )}
        <BlocoDaCelebracao
          celebracao={c}
          primeira={i === 0 || !!c.junta}
          quaresma={naQuaresma(dia.tempo)}
          soONome={soONomeDaMissa(dia.data)}
          anunciada={i === 0 && jaDito.anunciada}
          semProprio={i === 0 ? jaDito.proprio : undefined}
        />
      </Fragment>
    ));

  /*
   * O anúncio da festa: o nome, o tempo, a cor, o grau e o rito. Quando há
   * Missa da Igreja universal, cada lado tem o seu, e passar para o lado troca
   * tudo junto.
   */
  const anunciar = (quem: Anuncio & { patrocinio?: string }, vinculo: typeof paraVinculo) => (
    <>
      <NomeDaFesta dia={vinculo} />
      {quem.patrocinio && <p className="ordo__patrocinio">{quem.patrocinio}</p>}
      {quem.subtitulo && !celebracoes.some((c) => c.junta) && (
        <p className="ordo__patrocinio">{quem.subtitulo}</p>
      )}
      <Ficha tempo={dia.tempo} cor={quem.cor} grau={quem.grau} rito={quem.rito} />

      {quem.cores && <p className="ordo__cores">{quem.cores[0].toUpperCase() + quem.cores.slice(1)}.</p>}
      {dia.guarda && <p className="ordo__guarda">Dia santo de guarda.</p>}
      {dia.penitencia && (
        <p className="dia__penitencia">
          <strong>{NOME_DA_PENITENCIA[dia.penitencia]}.</strong> Como o Ordo o marca.
        </p>
      )}
    </>
  );

  const daqueleDia = anunciar({ ...dia, rito, patrocinio }, paraVinculo);
  const deFora = universal.length > 0 ? anuncioDe(universal[0]) : undefined;
  const aqui = ladoDeCa(dia.proprio ?? daqui[0]?.proprio);

  return (
    <div className="calendario__detalhe">
      <p className="calendario__detalhe-data">
        {dia.data.getUTCDate()} de {MESES[dia.data.getUTCMonth()]} de{" "}
        {dia.data.getUTCFullYear()}
      </p>

      {universal.length > 0 ? (
        <Deslize
          key={comoIso(dia.data)}
          paineis={[
            {
              rotulo: aqui,
              corpo: (
                <>
                  {daqueleDia}
                  {emLista(daqui, { proprio: aqui })}
                </>
              ),
            },
            {
              rotulo: universal[0].rotulo!.replace(/\s*:\s*$/, "").trim(),
              corpo: (
                <>
                  {deFora &&
                    anunciar(deFora, {
                      nome: deFora.nome,
                      data: dia.data,
                      comemoracoes: analisarMissa(universal[0].missa)?.comemoracoes,
                    })}
                  {emLista(universal, { anunciada: !!deFora })}
                </>
              ),
            },
          ]}
        />
      ) : (
        <>
          {daqueleDia}
          {emLista(daqui)}
        </>
      )}

      {dia.anexos && dia.anexos.length > 0 && (
        <p className="ordo__proprio">
          {dia.anexos.length === 1 ? (
            <EloDoProprio anexo={dia.anexos[0]}>
              {folhetoDoAnexo(dia.anexos[0].url)
                ? "Ler o próprio da Missa"
                : "Confira o próprio da Missa"}
            </EloDoProprio>
          ) : (
            <>
              <span className="ordo__proprio-rotulo">Próprio da Missa:</span>
              {dia.anexos.map((a) => (
                <EloDoProprio anexo={a} key={a.url}>
                  {a.nome}
                </EloDoProprio>
              ))}
            </>
          )}
        </p>
      )}

      <Elo
        para={`/missa/dia?dia=${comoIso(dia.data)}`}
        className="dia__modo-missa"
      >
        Acompanhar a Missa
        <Seta className="cartao__seta" />
      </Elo>

      {postagem && (
        <Elo para={`/postagens/${postagem.id}`} className="dia__postagem">
          <span className="dia__postagem-rotulo">Sobre esta festa</span>
          <span className="dia__postagem-titulo">{postagem.titulo}</span>
          <Seta className="cartao__seta" />
        </Elo>
      )}
    </div>
  );
}
