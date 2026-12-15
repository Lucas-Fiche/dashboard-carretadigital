#!/usr/bin/env python3
"""
Gera os dados do dashboard da Carreta Digital a partir da base do projeto.

A base (Google Sheets, aba "TABELA - BASE DE DADOS") tem dados pessoais
(nome, CPF, telefone, e-mail...). Este script NUNCA grava esses campos:
ele agrega os registros e escreve apenas contagens em data/dados.json.
Também gera docs/CONFERENCIA_DE_DADOS.md com a conferência dos números.

Fontes aceitas:
  1. Arquivo exportado da planilha (.xlsx ou .csv):
       python scripts/atualizar_dados.py --arquivo base.xlsx
  2. Google Sheets API com conta de serviço (usado no GitHub Actions):
       export GOOGLE_SERVICE_ACCOUNT_JSON='{...}'
       python scripts/atualizar_dados.py --planilha <ID_DA_PLANILHA>
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
REF = Path(__file__).resolve().parent / "referencias"
ABA_PADRAO = "TABELA - BASE DE DADOS"
PLANILHA_PADRAO = "1XZkJVMtfeXUvylE04VHO-KCsz8C9l5apj_sthZb4Uzo"

# Colunas usadas. Campos pessoais (NOME, CPF, TELEFONE, E-MAIL, DATA DE
# NASCIMENTO, links) só são lidos em memória para a conferência de duplicados.
COLUNAS = {
    "recorte": "RECORTE_PROJETO",
    "data": "DATA DE CONCLUSÃO DO CURSO",
    "regiao": "REGIÃO",
    "estado": "ESTADO",
    "municipio": "MUNICÍPIO",
    "localidade": "LOCALIDADE",
    "escola": "ESCOLA",
    "curso": "CURSO",
    "idade": "IDADE",
    "raca": "COR DA PELE / RAÇA / ETNIA",
    "sexo": "SEXO",
    "serie": "SÉRIE ESCOLAR",
    "pcd": "PESSOA COM DEFICIÊNCIA (PCD)",
    # só para conferência (nunca exportados)
    "_nome": "NOME",
    "_cpf": "CPF",
    "_nasc": "DATA DE NASCIMENTO",
}
# Colunas opcionais, usadas só na lista nominal (data/certificados.json), que
# é gerada apenas com DADOS_PESSOAIS=sim e repositório privado (veja o README).
OPCIONAIS = {
    "_link": "LINK DRIVE",
    "_link_corrigido": "CERTIFICADOS CORRIGIDOS",
}
LINKS_ACEITOS = ("https://drive.google.com/", "https://docs.google.com/")

NAO_INFORMADO = "Não informado"
VAZIOS = {"", "incompleto", "nao informado", "não informado", "nan", "none", "-", "#n/a", "verificar"}


# --------------------------------------------------------------------------- utilidades
def sem_acento(txt: str) -> str:
    txt = unicodedata.normalize("NFKD", str(txt))
    return "".join(c for c in txt if not unicodedata.combining(c))


def chave(txt) -> str:
    return re.sub(r"[^a-z0-9]+", " ", sem_acento(txt).lower()).strip()


def limpo(v) -> str:
    if v is None:
        return ""
    s = re.sub(r"\s+", " ", str(v)).strip()
    return "" if chave(s) in {chave(x) for x in VAZIOS} or s.lower() in VAZIOS else s


EPOCA_PLANILHA = dt.date(1899, 12, 30)


def para_data(v) -> dt.date | None:
    if v is None or v == "":
        return None
    if isinstance(v, dt.datetime):
        return v.date()
    if isinstance(v, dt.date):
        return v
    if isinstance(v, (int, float)):
        if 20000 < v < 80000:  # número de série do Sheets/Excel
            return EPOCA_PLANILHA + dt.timedelta(days=int(v))
        return None
    s = str(v).strip()
    for fmt in ("%d/%m/%Y", "%d/%m/%Y %H:%M:%S", "%Y-%m-%d", "%Y-%m-%d %H:%M:%S", "%d/%m/%y", "%d-%m-%Y"):
        try:
            return dt.datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    try:
        return dt.datetime.fromisoformat(s).date()
    except ValueError:
        return None


# --------------------------------------------------------------------------- leitura
def ler_arquivo(caminho: Path, aba: str) -> list[dict]:
    if caminho.suffix.lower() in (".xlsx", ".xlsm"):
        import openpyxl

        wb = openpyxl.load_workbook(caminho, read_only=True, data_only=True)
        if aba not in wb.sheetnames:
            sys.exit(f"Aba '{aba}' não encontrada. Abas: {wb.sheetnames}")
        linhas = wb[aba].iter_rows(values_only=True)
        cab = [limpo(c) for c in next(linhas)]
        return [dict(zip(cab, l)) for l in linhas]
    with open(caminho, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def ler_google_sheets(planilha: str, aba: str) -> list[dict]:
    """Lê a aba via Sheets API com a conta de serviço em GOOGLE_SERVICE_ACCOUNT_JSON."""
    from google.oauth2 import service_account
    from google.auth.transport.requests import AuthorizedSession

    info = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON")
    if not info:
        sys.exit("Defina GOOGLE_SERVICE_ACCOUNT_JSON com a chave da conta de serviço.")
    cred = service_account.Credentials.from_service_account_info(
        json.loads(info), scopes=["https://www.googleapis.com/auth/spreadsheets.readonly"]
    )
    sess = AuthorizedSession(cred)
    from urllib.parse import quote

    url = (
        f"https://sheets.googleapis.com/v4/spreadsheets/{planilha}/values/{quote(aba)}"
        "?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER"
    )
    r = sess.get(url, timeout=120)
    r.raise_for_status()
    valores = r.json().get("values", [])
    if not valores:
        sys.exit("A aba está vazia.")
    cab = [limpo(c) for c in valores[0]]
    return [dict(zip(cab, l + [None] * (len(cab) - len(l)))) for l in valores[1:]]


# --------------------------------------------------------------------------- referências
def carregar_referencias():
    estados = {}
    with open(REF / "estados_ibge.csv", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            estados[chave(r["nome"])] = r
    municipios = {}
    with open(REF / "municipios_ibge.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            municipios[(r["codigo_uf"], chave(r["nome"]))] = r
    ras = {}
    with open(REF / "regioes_administrativas_df.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            ras[chave(r["localidade_na_planilha"])] = r
    return estados, municipios, ras


# --------------------------------------------------------------------------- normalizações
def norm_recorte(v: str, data: dt.date | None) -> str:
    k = chave(v)
    if k.startswith("primeir"):
        return "1º ano"
    if k.startswith("segund"):
        return "2º ano"
    if k.startswith("terceir"):
        return "3º ano"
    if k.startswith("quart"):
        return "4º ano"
    return NAO_INFORMADO


def norm_sexo(v: str) -> str:
    k = chave(v)
    if k.startswith("fem"):
        return "Feminino"
    if k.startswith("masc"):
        return "Masculino"
    if "prefiro" in k:
        return "Prefiro não responder"
    return NAO_INFORMADO


def norm_raca(v: str) -> str:
    k = chave(v)
    for alvo, nome in (("pard", "Parda"), ("branc", "Branca"), ("pret", "Preta"),
                       ("indig", "Indígena"), ("amarel", "Amarela")):
        if alvo in k:
            return nome
    if "prefiro" in k:
        return "Prefiro não responder"
    return NAO_INFORMADO


def norm_pcd(v: str) -> str:
    k = chave(v)
    if not k:
        return NAO_INFORMADO
    if k in ("nao", "n"):
        return "Não"
    if "prefiro" in k:
        return "Prefiro não responder"
    if k in ("sim", "s") or k.startswith("sim"):
        return "Sim"
    return "Sim"  # descrição de deficiência informada


FAIXAS = ["Até 10 anos", "11 a 14 anos", "15 a 17 anos", "18 a 24 anos", "25 a 39 anos", "40 anos ou mais", NAO_INFORMADO]


def norm_faixa(v) -> str:
    try:
        i = int(float(str(v).strip()))
    except (TypeError, ValueError):
        return NAO_INFORMADO
    if i < 5 or i > 100:
        return NAO_INFORMADO
    if i <= 10:
        return FAIXAS[0]
    if i <= 14:
        return FAIXAS[1]
    if i <= 17:
        return FAIXAS[2]
    if i <= 24:
        return FAIXAS[3]
    if i <= 39:
        return FAIXAS[4]
    return FAIXAS[5]


SERIES = [
    "Educação Infantil",
    "1º ano EF", "2º ano EF", "3º ano EF", "4º ano EF", "5º ano EF",
    "6º ano EF", "7º ano EF", "8º ano EF", "9º ano EF",
    "Ensino Fundamental (série não informada)",
    "1º ano EM", "2º ano EM", "3º ano EM",
    "Ensino Médio (série não informada)",
    "Ensino Médio completo",
    "Curso técnico/profissionalizante",
    "Ensino Superior",
    "Pós-graduação",
    "Não frequenta escola",
    NAO_INFORMADO,
]


def norm_serie(v: str) -> str:
    k = chave(v)
    if not k:
        return NAO_INFORMADO
    if "nao frequento" in k or "nao frequenta" in k:
        return "Não frequenta escola"
    if "infantil" in k:
        return "Educação Infantil"
    if "pos" in k.split() or "pos graduacao" in k:
        return "Pós-graduação"
    if "superior" in k:
        return "Ensino Superior"
    if "tecnic" in k or "profissionaliz" in k:
        return "Curso técnico/profissionalizante"
    m = re.match(r"(\d)\s*o?\s*ano", k)
    if "fundamental" in k:
        return f"{m.group(1)}º ano EF" if m else "Ensino Fundamental (série não informada)"
    if "medio" in k:
        if "complet" in k:
            return "Ensino Médio completo"
        return f"{m.group(1)}º ano EM" if m else "Ensino Médio (série não informada)"
    return NAO_INFORMADO


def nome_curso(v: str) -> str:
    s = limpo(v)
    return s or NAO_INFORMADO


# --------------------------------------------------------------------------- processamento
def processar(registros: list[dict]):
    estados_ref, municipios_ref, ras_ref = carregar_referencias()
    avisos: list[str] = []

    # Confere se as colunas existem
    if registros:
        faltando = [c for c in COLUNAS.values() if c not in registros[0]]
        if faltando:
            sys.exit(f"Colunas não encontradas na aba: {faltando}")

    linhas = []
    ignoradas_vazias = 0
    for i, r in enumerate(registros, start=2):  # linha 1 = cabeçalho
        g = {k: r.get(c) for k, c in COLUNAS.items()}
        g.update({k: r.get(c) for k, c in OPCIONAIS.items()})
        if not any(limpo(g[k]) for k in ("estado", "municipio", "escola", "curso", "_nome")):
            ignoradas_vazias += 1
            continue
        g["_linha"] = i
        linhas.append(g)

    # ---- locais
    locais: dict[tuple, dict] = {}
    sem_coord: set = set()

    def local_de(g) -> dict:
        estado_txt = limpo(g["estado"]).split(",")[0].strip()
        mun_txt = limpo(g["municipio"]) or limpo(g["localidade"]).split(",")[0].strip()
        k = (chave(estado_txt), chave(mun_txt))
        if k in locais:
            return locais[k]
        est = estados_ref.get(chave(estado_txt))
        uf = est["uf"] if est else (estado_txt or "??")
        regiao_ibge = est["regiao"] if est else limpo(g["regiao"])
        loc = {
            "uf": uf,
            "estado": est["nome"] if est else estado_txt,
            "regiao": regiao_ibge,
            "municipio": mun_txt,
            "ra": None,
            "ra_codigo": None,
            "bairro": None,
            "lat": None, "lon": None,
            "mun_lat": None, "mun_lon": None,
            "ibge": None,
        }
        if uf == "DF":
            # DF não tem municípios: tudo é Brasília; o detalhe vira Região Administrativa
            ra = ras_ref.get(chave(mun_txt))
            loc["municipio"] = "Brasília"
            loc["ibge"] = "5300108"
            loc["mun_lat"], loc["mun_lon"] = -15.7939, -47.8828
            if ra:
                loc["ra"] = ra["ra_nome"]
                loc["ra_codigo"] = ra["ra_codigo"]
                loc["lat"], loc["lon"] = float(ra["latitude"]), float(ra["longitude"])
                if chave(ra["ra_nome"]) != chave(mun_txt):
                    loc["bairro"] = mun_txt
            else:
                loc["ra"] = mun_txt
                loc["lat"], loc["lon"] = loc["mun_lat"], loc["mun_lon"]
                avisos.append(f"Localidade do DF sem Região Administrativa cadastrada: '{mun_txt}' "
                              f"(inclua em scripts/referencias/regioes_administrativas_df.csv)")
        else:
            m = municipios_ref.get((est["codigo_uf"] if est else "", chave(mun_txt)))
            if m:
                loc["municipio"] = m["nome"]
                loc["ibge"] = m["codigo_ibge"]
                loc["lat"] = loc["mun_lat"] = float(m["latitude"])
                loc["lon"] = loc["mun_lon"] = float(m["longitude"])
            else:
                sem_coord.add(f"{mun_txt}/{uf}")
                if est:
                    loc["lat"] = loc["mun_lat"] = float(est["latitude"])
                    loc["lon"] = loc["mun_lon"] = float(est["longitude"])
        locais[k] = loc
        return loc

    for g in linhas:
        g["local"] = local_de(g)
        g["dt"] = para_data(g["data"])
        g["rec"] = norm_recorte(limpo(g["recorte"]), g["dt"])
        g["curso_n"] = nome_curso(g["curso"])
        g["escola_n"] = limpo(g["escola"]).upper() or NAO_INFORMADO
        g["sexo_n"] = norm_sexo(limpo(g["sexo"]))
        g["raca_n"] = norm_raca(limpo(g["raca"]))
        g["pcd_n"] = norm_pcd(limpo(g["pcd"]))
        g["faixa_n"] = norm_faixa(g["idade"])
        g["serie_n"] = norm_serie(limpo(g["serie"]))
        # região conferida contra o estado
        reg_planilha = limpo(g["regiao"])
        if reg_planilha and chave(reg_planilha) != chave(g["local"]["regiao"]):
            g["regiao_divergente"] = reg_planilha

    for s in sorted(sem_coord):
        avisos.append(f"Município sem coordenada na tabela do IBGE: {s} (conferir grafia)")

    return linhas, locais, avisos, ignoradas_vazias


def ordem_por_freq(valores, fixa=None):
    c = Counter(valores)
    if fixa:
        return [v for v in fixa if v in c] + sorted(v for v in c if v not in fixa)
    return [v for v, _ in c.most_common()]


def montar_json(linhas, locais):
    com_data = [g for g in linhas if g["dt"]]
    meses = sorted({g["dt"].strftime("%Y-%m") for g in com_data})
    i_mes = {m: i for i, m in enumerate(meses)}

    lista_locais = sorted(locais.values(), key=lambda l: (l["uf"], l["municipio"], l["ra"] or ""))
    i_local = {id(l): i for i, l in enumerate(lista_locais)}

    recortes = ordem_por_freq([g["rec"] for g in com_data], ["1º ano", "2º ano", "3º ano", "4º ano", NAO_INFORMADO])
    cursos = ordem_por_freq([g["curso_n"] for g in com_data])
    i_rec = {v: i for i, v in enumerate(recortes)}
    i_cur = {v: i for i, v in enumerate(cursos)}

    dims = {
        "sexo": ordem_por_freq([g["sexo_n"] for g in com_data], ["Feminino", "Masculino", "Prefiro não responder", NAO_INFORMADO]),
        "raca": ordem_por_freq([g["raca_n"] for g in com_data], ["Parda", "Branca", "Preta", "Indígena", "Amarela", "Prefiro não responder", NAO_INFORMADO]),
        "faixa": ordem_por_freq([g["faixa_n"] for g in com_data], FAIXAS),
        "serie": ordem_por_freq([g["serie_n"] for g in com_data], SERIES),
        "pcd": ordem_por_freq([g["pcd_n"] for g in com_data], ["Sim", "Não", "Prefiro não responder", NAO_INFORMADO]),
    }
    i_dim = {d: {v: i for i, v in enumerate(vs)} for d, vs in dims.items()}

    escolas_keys = sorted({(i_local[id(g["local"])], g["escola_n"]) for g in com_data})
    i_esc = {k: i for i, k in enumerate(escolas_keys)}

    # células = (mês, local, curso, recorte)
    cel_idx: dict[tuple, int] = {}
    cel: list[list] = []
    demo = {d: Counter() for d in dims}
    esc = Counter()
    for g in com_data:
        k = (i_mes[g["dt"].strftime("%Y-%m")], i_local[id(g["local"])], i_cur[g["curso_n"]], i_rec[g["rec"]])
        if k not in cel_idx:
            cel_idx[k] = len(cel)
            cel.append([*k, 0, g["dt"], g["dt"]])
        c = cel[cel_idx[k]]
        c[4] += 1
        c[5] = min(c[5], g["dt"])
        c[6] = max(c[6], g["dt"])
        ci = cel_idx[k]
        for d, campo in (("sexo", "sexo_n"), ("raca", "raca_n"), ("faixa", "faixa_n"), ("serie", "serie_n"), ("pcd", "pcd_n")):
            demo[d][(ci, i_dim[d][g[campo]])] += 1
        esc[(ci, i_esc[(k[1], g["escola_n"])])] += 1

    for c in cel:
        c[5] = c[5].day
        c[6] = c[6].day

    return {
        "meses": meses,
        "recortes": recortes,
        "cursos": cursos,
        "locais": [
            {k: v for k, v in l.items() if v is not None}
            for l in lista_locais
        ],
        "escolas": [[li, nome] for li, nome in escolas_keys],
        "dimensoes": dims,
        "celulas": cel,  # [mes, local, curso, recorte, n, dia_inicio, dia_fim]
        "demografia": {d: [[a, b, n] for (a, b), n in sorted(cnt.items())] for d, cnt in demo.items()},
        "escolas_celulas": [[a, b, n] for (a, b), n in sorted(esc.items())],
        # índices internos, usados pela lista nominal (removidos antes de salvar)
        "_indices": (i_mes, i_local, i_cur, i_rec, i_esc),
    }


# --------------------------------------------------------------------------- lista nominal
def link_certificado(g) -> str:
    """Link do certificado: o corrigido, se houver; senão o original. Só links do Google Drive."""
    for campo in ("_link_corrigido", "_link"):
        v = limpo(g.get(campo))
        if v.startswith(LINKS_ACEITOS):
            return v
    return ""


def montar_certificados(linhas, indices) -> dict:
    """Uma linha por certificado: [mes, local, curso, recorte, escola, dia, nome, link]."""
    i_mes, i_local, i_cur, i_rec, i_esc = indices
    out = []
    for g in linhas:
        if not g["dt"]:
            continue
        li = i_local[id(g["local"])]
        out.append([
            i_mes[g["dt"].strftime("%Y-%m")], li, i_cur[g["curso_n"]], i_rec[g["rec"]],
            i_esc[(li, g["escola_n"])], g["dt"].day,
            re.sub(r"\s+", " ", limpo(g["_nome"])).strip(), link_certificado(g),
        ])
    out.sort(key=lambda r: (r[1], r[4], r[6]))
    return {
        "aviso": "Contém dados pessoais de estudantes (LGPD). Uso restrito ao MCom.",
        "colunas": ["mes", "local", "curso", "recorte", "escola", "dia", "nome", "link"],
        "linhas": out,
    }


# --------------------------------------------------------------------------- conferência
def chave_pessoa(g) -> str:
    # CPF + primeiro nome: há irmãos cadastrados com o CPF do responsável
    cpf = re.sub(r"\D", "", str(g["_cpf"] or ""))
    primeiro = (chave(g["_nome"]).split() or [""])[0]
    if len(cpf) == 11 and len(set(cpf)) > 1:
        return f"cpf:{cpf}|{primeiro}"
    nasc = para_data(g["_nasc"])
    return "nome:" + chave(g["_nome"]) + "|" + (nasc.isoformat() if nasc else "")


def fmt(n) -> str:
    return f"{n:,}".replace(",", ".")


def tabela(cab, linhas, numericas=()) -> str:
    out = ["| " + " | ".join(cab) + " |", "|" + "|".join("---:" if i in numericas else "---" for i in range(len(cab))) + "|"]
    out += ["| " + " | ".join(str(x) for x in l) + " |" for l in linhas]
    return "\n".join(out)


def gerar_conferencia(linhas, locais, avisos, ignoradas, atualizado) -> str:
    total = len(linhas)
    com_data = [g for g in linhas if g["dt"]]
    sem_data = [g for g in linhas if not g["dt"]]
    pessoas = {chave_pessoa(g) for g in linhas}

    # duplicados: mesmo nome, curso, escola e data de conclusão
    grupos = defaultdict(list)
    for g in linhas:
        grupos[(chave(g["_nome"]), g["curso_n"], g["escola_n"], g["dt"])].append(g["_linha"])
    dups = [v for v in grupos.values() if len(v) > 1]
    linhas_excedentes = sum(len(v) - 1 for v in dups)

    mun_reais = {(l["uf"], l["municipio"]) for l in locais.values()}
    ras = {l["ra"] for l in locais.values() if l["uf"] == "DF"}
    loc_brutos = {(l["uf"], l["bairro"] or l["ra"] or l["municipio"]) for l in locais.values()}
    escolas_nome = {g["escola_n"] for g in linhas}
    escolas_local = {(g["local"]["uf"], g["local"]["municipio"], g["local"].get("ra"), g["escola_n"]) for g in linhas}
    esc_multi = defaultdict(set)
    for g in linhas:
        esc_multi[g["escola_n"]].add(f'{g["local"]["ra"] or g["local"]["municipio"]}/{g["local"]["uf"]}')
    esc_multi = {k: v for k, v in esc_multi.items() if len(v) > 1}

    p = []
    p.append("# Conferência dos dados — Carreta Digital\n")
    p.append(f"_Gerado automaticamente por `scripts/atualizar_dados.py` em {atualizado}. "
             "Este arquivo é público: contém apenas contagens, sem dados pessoais._\n")
    p.append("## 1. Totais gerais\n")
    p.append(tabela(["Indicador", "Valor", "Como é contado"], [
        ["Registros (certificados) na base", fmt(total), "1 linha da aba = 1 conclusão de curso"],
        ["Estudantes únicos (estimativa)", fmt(len(pessoas)), "CPF + primeiro nome; sem CPF válido, nome + data de nascimento"],
        ["Estados + DF", len({l['uf'] for l in locais.values()}), "UF da coluna ESTADO"],
        ["Municípios (DF contado como Brasília)", len(mun_reais), "o DF não tem municípios; todas as RAs = Brasília"],
        ["Regiões Administrativas do DF", len(ras), "bairros do mesmo RA somados (ex.: Asa Norte e Asa Sul = Plano Piloto)"],
        ["Localidades como estão na coluna MUNICÍPIO", len(loc_brutos), "contagem antiga, misturando municípios e bairros/RAs do DF"],
        ["Escolas/locais de atendimento", len(escolas_local), "nome da escola + município/RA"],
        ["Nomes de escola distintos", len(escolas_nome), "só o nome (há nomes repetidos em municípios diferentes)"],
        ["Cursos", len({g['curso_n'] for g in linhas}), ""],
        ["Registros sem data de conclusão", len(sem_data), "ficam fora dos filtros de período"],
        ["Linhas vazias ignoradas", ignoradas, ""],
    ], (1,)))
    p.append("\n> **Por que a quantidade de municípios muda?** Na base, a coluna MUNICÍPIO do DF traz bairros "
             "e Regiões Administrativas (Asa Norte, Asa Sul, Setor Militar Urbano, Ceilândia…). Somar isso como "
             f"município dava **{len(loc_brutos)} \"municípios\"**. O novo dashboard conta o DF como **Brasília** "
             f"(**{len(mun_reais)} municípios**) e mostra as **{len(ras)} Regiões Administrativas** em um campo próprio.\n")

    p.append("## 2. Por ano de execução\n")
    por_rec = defaultdict(list)
    for g in linhas:
        por_rec[g["rec"]].append(g)
    p.append(tabela(["Recorte", "Certificados", "Estudantes únicos", "Primeira conclusão", "Última conclusão"], [
        [r, fmt(len(v)), fmt(len({chave_pessoa(g) for g in v})),
         min((g["dt"] for g in v if g["dt"]), default=dt.date(1900, 1, 1)).strftime("%d/%m/%Y"),
         max((g["dt"] for g in v if g["dt"]), default=dt.date(1900, 1, 1)).strftime("%d/%m/%Y")]
        for r, v in sorted(por_rec.items())
    ], (1, 2)))

    p.append("\n### Acumulado até cada data (para comparar com relatórios e com o dashboard antigo)\n")
    fins = {max(g["dt"] for g in v if g["dt"]) for v in por_rec.values() if any(g["dt"] for g in v)}
    ultima = max(fins) if fins else dt.date.today()
    marcos = sorted({dt.date(y, 12, 31) for y in range(2024, ultima.year + 1) if dt.date(y, 12, 31) < ultima} | fins)
    acum = []
    for m in marcos:
        v = [g for g in linhas if g["dt"] and g["dt"] <= m]
        if not v:
            continue
        acum.append([m.strftime("%d/%m/%Y"), fmt(len(v)), fmt(len({chave_pessoa(g) for g in v})),
                     len({(g["local"]["uf"], g["local"]["municipio"], g["local"].get("ra"), g["escola_n"]) for g in v}),
                     len({(g["local"]["uf"], g["local"]["municipio"]) for g in v}),
                     len({g["local"]["uf"] for g in v})])
    p.append(tabela(["Até", "Certificados", "Estudantes únicos", "Escolas/locais", "Municípios", "UFs"], acum, (1, 2, 3, 4, 5)))

    p.append("\n## 3. Por estado\n")
    por_uf = Counter((g["local"]["regiao"], g["local"]["estado"]) for g in linhas)
    p.append(tabela(["Região", "Estado", "Certificados"], [[r, e, fmt(n)] for (r, e), n in sorted(por_uf.items())], (2,)))
    p.append(f"\n**Total: {fmt(sum(por_uf.values()))}**\n")

    p.append("## 4. Por município / Região Administrativa\n")
    por_loc = defaultdict(list)
    for g in linhas:
        por_loc[id(g["local"])].append(g)
    rows = []
    for l in sorted(locais.values(), key=lambda l: (l["uf"], l["municipio"], l["ra"] or "", l["bairro"] or "")):
        v = por_loc[id(l)]
        ds = [g["dt"] for g in v if g["dt"]]
        rows.append([l["uf"], l["municipio"], (l["ra_codigo"] + " " + l["ra"]) if l.get("ra_codigo") else (l["ra"] or "—"),
                     l["bairro"] or "—", fmt(len(v)),
                     f'{min(ds):%d/%m/%Y} a {max(ds):%d/%m/%Y}' if ds else "—"])
    p.append(tabela(["UF", "Município", "Região Administrativa (DF)", "Como está na planilha (bairro)", "Certificados", "Período"], rows, (4,)))

    p.append("\n## 5. Por curso\n")
    p.append(tabela(["Curso", "Certificados"], [[c, fmt(n)] for c, n in Counter(g["curso_n"] for g in linhas).most_common()], (1,)))

    p.append("\n## 6. Pontos de atenção encontrados\n")
    itens = []
    itens.append(f"- **Possíveis duplicados:** {fmt(len(dups))} grupos com o mesmo nome, curso, escola e data de conclusão "
                 f"({fmt(linhas_excedentes)} linhas a mais). Linhas da planilha: "
                 + (", ".join("/".join(map(str, v)) for v in dups[:60]) + ("…" if len(dups) > 60 else "") if dups else "nenhuma")
                 + ". Eles **estão contados** no dashboard; ao apagar as linhas repetidas na planilha, o número se ajusta na próxima atualização.")
    div = Counter((g["regiao_divergente"], g["local"]["uf"]) for g in linhas if g.get("regiao_divergente"))
    itens.append(f"- **Região diferente do estado:** {sum(div.values())} linhas"
                 + (" — " + "; ".join(f"{r} em {uf} ({n})" for (r, uf), n in div.items()) if div else "")
                 + ". O dashboard usa a região oficial do IBGE da UF.")
    if esc_multi:
        itens.append("- **Mesmo nome de escola em municípios diferentes** (contadas separadamente): "
                     + "; ".join(f"{e} ({', '.join(sorted(v))})" for e, v in sorted(esc_multi.items())))
    rec_fora = Counter(g["rec"] for g in linhas if g["rec"] == NAO_INFORMADO)
    if rec_fora:
        itens.append(f"- **Sem recorte do projeto:** {sum(rec_fora.values())} linhas.")
    nd = {d: sum(1 for g in linhas if g[c] == NAO_INFORMADO) for d, c in
          (("Sexo", "sexo_n"), ("Raça/cor", "raca_n"), ("Idade", "faixa_n"), ("Série", "serie_n"), ("PcD", "pcd_n"))}
    itens.append("- **Campos não informados** (\"Incompleto\" ou vazio): " + "; ".join(f"{d}: {fmt(n)}" for d, n in nd.items()) + ".")
    for a in avisos:
        itens.append(f"- {a}")
    p.append("\n".join(itens))

    p.append("\n\n## 7. Regiões Administrativas do DF usadas\n")
    p.append("A tabela `scripts/referencias/regioes_administrativas_df.csv` liga o que está na planilha à RA oficial. "
             "Se aparecer um bairro novo do DF, basta incluir uma linha nela.\n")
    p.append(tabela(["Na planilha", "Região Administrativa"], sorted({(l["bairro"] or l["ra"], f'{l.get("ra_codigo") or ""} {l["ra"]}'.strip())
                                                                  for l in locais.values() if l["uf"] == "DF"})))
    return "\n".join(p) + "\n"


# --------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--arquivo", type=Path, help="planilha exportada (.xlsx ou .csv da aba)")
    ap.add_argument("--planilha", default=os.environ.get("PLANILHA_ID") or PLANILHA_PADRAO, help="ID da planilha no Google Sheets")
    ap.add_argument("--aba", default=os.environ.get("PLANILHA_ABA") or ABA_PADRAO)
    ap.add_argument("--saida", type=Path, default=RAIZ / "data" / "dados.json")
    ap.add_argument("--conferencia", type=Path, default=RAIZ / "docs" / "CONFERENCIA_DE_DADOS.md")
    ap.add_argument("--certificados", type=Path, default=RAIZ / "data" / "certificados.json",
                    help="lista nominal (só é gerada com --dados-pessoais)")
    ap.add_argument("--dados-pessoais", action="store_true",
                    default=os.environ.get("DADOS_PESSOAIS", "").strip().lower() == "sim",
                    help="gera a lista nominal de certificados (nome + link). Só use com acesso restrito ao painel.")
    a = ap.parse_args()

    if a.arquivo:
        registros = ler_arquivo(a.arquivo, a.aba)
        fonte = "arquivo exportado da planilha"
    else:
        registros = ler_google_sheets(a.planilha, a.aba)
        fonte = "Google Sheets (API)"

    linhas, locais, avisos, ignoradas = processar(registros)
    if not linhas:
        sys.exit("Nenhum registro encontrado.")

    agora = dt.datetime.now(dt.timezone(dt.timedelta(hours=-3)))
    dados = montar_json(linhas, locais)
    indices = dados.pop("_indices")
    datas = [g["dt"] for g in linhas if g["dt"]]
    dados["meta"] = {
        "atualizado_em": agora.strftime("%Y-%m-%dT%H:%M:%S-03:00"),
        "fonte": f"Base de dados Carreta Digital — aba \"{a.aba}\" ({fonte})",
        "total_registros": len(linhas),
        "registros_sem_data": sum(1 for g in linhas if not g["dt"]),
        "estudantes_unicos": len({chave_pessoa(g) for g in linhas}),
        "primeira_conclusao": min(datas).isoformat(),
        "ultima_conclusao": max(datas).isoformat(),
        "lista_nominal": bool(a.dados_pessoais),   # o site só busca certificados.json quando True
    }

    a.saida.parent.mkdir(parents=True, exist_ok=True)
    a.saida.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    a.conferencia.parent.mkdir(parents=True, exist_ok=True)
    a.conferencia.write_text(gerar_conferencia(linhas, locais, avisos, ignoradas, agora.strftime("%d/%m/%Y %H:%M")), encoding="utf-8")

    print(f"{len(linhas)} registros → {a.saida} ({a.saida.stat().st_size/1024:.0f} KB)")

    if a.dados_pessoais:
        cert = montar_certificados(linhas, indices)
        a.certificados.parent.mkdir(parents=True, exist_ok=True)
        a.certificados.write_text(json.dumps(cert, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"ATENÇÃO: lista nominal com dados pessoais → {a.certificados} "
              f"({len(cert['linhas'])} certificados, {a.certificados.stat().st_size/1024:.0f} KB)")
    elif a.certificados.exists():
        a.certificados.unlink()   # desligou a opção: a lista nominal sai do painel
        print(f"Lista nominal removida ({a.certificados}): DADOS_PESSOAIS não está ativo.")
    for av in avisos:
        print("AVISO:", av)


if __name__ == "__main__":
    main()
