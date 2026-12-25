import json, os, re, sys, datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importar import (ICS, PASTA, CORES, ESCRITA, SEPARADOR, cabeca_e_resto, desdobrar,
                      campo, eh_formato_novo, eh_lembrete, AGENDA, POSTO_NO_TITULO,
                      EMPRESTADOS)

with open(ICS, encoding="utf-8") as f:
    bruto = desdobrar(f.read())

origem = {}
for evento in re.findall(r"BEGIN:VEVENT(.*?)END:VEVENT", bruto, re.S):
    d = re.search(r"DTSTART[^:]*:(\d{8})", evento)
    if not d or eh_lembrete(evento):
        continue
    data = f"{d.group(1)[:4]}-{d.group(1)[4:6]}-{d.group(1)[6:]}"
    origem[data] = {"titulo": campo(evento, "SUMMARY"),
                    "descricao": campo(evento, "DESCRIPTION")}

publicado = {}
emprestado = EMPRESTADOS.get(AGENDA)
if (ano := re.search(r"-(\d{4})$", AGENDA)):
    origem = {d: v for d, v in origem.items()
              if d.startswith(ano.group(1)) or (emprestado and d.startswith(emprestado))}

anos = sorted(a for a in os.listdir(PASTA) if a.endswith(".json"))
anos = [a for a in anos if any(d.startswith(a[:4]) for d in origem)]
for arquivo in anos:
    with open(os.path.join(PASTA, arquivo), encoding="utf-8") as f:
        dele = json.load(f)["dias"]
    # do ano que só empresta um mês, é esse mês que se confere
    if ano and not arquivo.startswith(ano.group(1)):
        dele = {d: v for d, v in dele.items() if d.startswith(emprestado)}
    publicado.update(dele)

# o mês que veio de outra agenda se confere com ela, e não com esta
if AGENDA == "ordo":
    alheios = tuple(EMPRESTADOS.values())
    origem = {d: v for d, v in origem.items() if not d.startswith(alheios)}
    publicado = {d: v for d, v in publicado.items() if not d.startswith(alheios)}

problemas = []

sobrando = set(publicado) - set(origem)
faltando = set(origem) - set(publicado)
if sobrando:
    problemas.append(f"dias publicados que não estão no Ordo: {sorted(sobrando)[:5]}")
if faltando:
    problemas.append(f"dias do Ordo que não foram publicados: {sorted(faltando)[:5]}")


def conferir_formato_novo(data, dia, titulo, corpo):
    def juntar(t):
        return re.sub(r"\s+", " ", t).strip()

    if titulo.strip() != dia["nome"]:
        problemas.append(f"{data}: nome difere do título do Ordo")
    missas = [dia, *dia.get("outras", [])]
    abertas = len(SEPARADOR.findall(corpo))
    separadas = [m for m in missas[1:] if not m.get("junta")]
    if abertas != len(separadas):
        problemas.append(f"{data}: o Ordo abre {abertas} Missas extras, "
                         f"publicadas {len(separadas)}")
    limpo = SEPARADOR.sub("", corpo)
    # a linha "nome, rito – cor" diz três campos de uma vez
    for linha in limpo.split("\n"):
        if (posto := POSTO_NO_TITULO.fullmatch(linha.strip())):
            nome, rito, cor = posto.groups()
            chave = next((c for c, raiz in ESCRITA.items() if cor.lower().startswith(raiz)), cor)
            limpo = limpo.replace(linha, f"{nome}\nRito: {rito}\nCor: {chave}")
    sobra = juntar(limpo)
    publicadas = []
    for i, m in enumerate(missas):
        publicadas += m.get("partes", [])
        publicadas += [f"{r}: {m[c]}" for r, c in (("Grau", "grau"), ("Rito", "rito"))
                       if m.get(c)]
        if (sub := m.get("subtitulo")):
            # ou vem rotulado, ou é a linha do nome da Missa que lá se diz
            publicadas.append(f"Subtítulo: {sub}" if f"Subtítulo: {sub}" in corpo else sub)
        publicadas.append(f"Cor: {m.get('cores', m['cor'])}")
        if "proprio" in m:
            publicadas.extend(m["proprio"].split(" · "))
        if i and m["nome"] != dia["nome"]:
            publicadas.append(m["nome"])
    for trecho in sorted(map(juntar, publicadas), key=len, reverse=True):
        achado = re.search(re.escape(trecho), sobra, re.I)
        if not achado:
            problemas.append(f"{data}: não está no Ordo: {trecho[:50]!r}")
            continue
        sobra = sobra[:achado.start()] + " " + sobra[achado.end():]
    sobra = re.sub(r"[➢❖]?\s*(Dia santo de guarda|Dia de (jejum e )?abstinência|"
                   r"Hoje é dispensada a Abstinência de carne)", "", sobra, flags=re.I)
    sobra = re.sub(r"(Rito|Grau): não tem\.?", "", sobra, flags=re.I)
    # o que sobra do nome repetido e da pontuação dos cabeçalhos
    sobra = re.sub(re.escape(juntar(dia["nome"])), "", sobra)
    sobra = re.sub(r"(?<!\w)[:;](?!\w)", "", sobra)
    if sobra.strip():
        problemas.append(f"{data}: ficou de fora: {juntar(sobra)[:80]!r}")

for data, dia in sorted(publicado.items()):
    fonte = origem.get(data)
    if not fonte:
        continue
    titulo = fonte["titulo"]
    corpo = fonte["descricao"].replace("\r", "")

    if eh_formato_novo(corpo):
        conferir_formato_novo(data, dia, titulo, corpo)
        continue

    if CORES.get(titulo[0]) != dia["cor"]:
        problemas.append(f"{data}: cor {dia['cor']!r} não é a do círculo {titulo[0]!r}")
    if titulo[1:].strip() != dia["nome"]:
        problemas.append(f"{data}: nome difere do título do Ordo")

    cabeca, resto = cabeca_e_resto(fonte["descricao"])
    if not cabeca.startswith(dia["grau"]):
        problemas.append(f"{data}: grau {dia['grau']!r} não abre a cabeça {cabeca[:50]!r}")
    if ESCRITA[dia["cor"]] not in cabeca.lower():
        problemas.append(f"{data}: a cor escrita não confirma o círculo — {cabeca[:60]!r}")

    doOrdo = [p.strip() for p in re.split(r"\n\s*\n", resto) if p.strip()]
    if doOrdo != dia.get("partes", []):
        problemas.append(f"{data}: as partes não batem ({len(doOrdo)} no Ordo, "
                         f"{len(dia.get('partes', []))} publicadas)")

noIcs = sum(len(d.get("anexos") or []) for d in publicado.values())
# na agenda antiga, os anexos do mês emprestado não entram na conta de nenhum lado
naOrigem = sum(
    len(re.findall(r"\r?\nATTACH", evento))
    for evento in re.findall(r"BEGIN:VEVENT(.*?)END:VEVENT", bruto, re.S)
    if not (AGENDA == "ordo" and (d := re.search(r"DTSTART[^:]*:(\d{4})(\d{2})", evento))
            and f"{d.group(1)}-{d.group(2)}" in EMPRESTADOS.values()))
# o mês emprestado guarda os anexos da outra agenda
if emprestado:
    noIcs -= sum(len(v.get("anexos") or []) for d, v in publicado.items()
                 if d.startswith(emprestado))
if naOrigem < noIcs:
    problemas.append(
        f"o Ordo publicado tem {noIcs} anexos e o .ics traz {naOrigem}: "
        "reanexar os PDF no calendário novo, ou manter o JSON como está")

for arquivo in anos:
    if emprestado and arquivo.startswith(emprestado[:4]):
        continue
    ano = int(arquivo.removesuffix(".json"))
    dia = datetime.date(ano, 1, 1)
    while dia.year == ano and dia.isoformat() <= max(origem):
        if dia.isoformat() not in publicado and not (
                AGENDA == "ordo" and dia.isoformat().startswith(tuple(EMPRESTADOS.values()))):
            problemas.append(f"{dia.isoformat()}: dia sem celebração no Ordo")
        dia += datetime.timedelta(days=1)

print(f"dias no Ordo: {len(origem)} | publicados: {len(publicado)}")
print(f"PROBLEMAS: {len(problemas)}")
for p in problemas[:20]:
    print("   ", p)
sys.exit(1 if problemas else 0)
