# Conferência dos dados — Carreta Digital

_Gerado automaticamente por `scripts/atualizar_dados.py` em 16/12/2026 19:04. Este arquivo é público: contém apenas contagens, sem dados pessoais._

## 1. Totais gerais

| Indicador | Valor | Como é contado |
|---|---:|---|
| Registros (certificados) na base | 25.100 | 1 linha da aba = 1 conclusão de curso |
| Estudantes únicos (estimativa) | 23.494 | CPF + primeiro nome; sem CPF válido, nome + data de nascimento |
| Estados + DF | 10 | UF da coluna ESTADO |
| Municípios (DF contado como Brasília) | 24 | o DF não tem municípios; todas as RAs = Brasília |
| Regiões Administrativas do DF | 9 | bairros do mesmo RA somados (ex.: Asa Norte e Asa Sul = Plano Piloto) |
| Localidades como estão na coluna MUNICÍPIO | 34 | contagem antiga, misturando municípios e bairros/RAs do DF |
| Escolas/locais de atendimento | 149 | nome da escola + município/RA |
| Nomes de escola distintos | 145 | só o nome (há nomes repetidos em municípios diferentes) |
| Cursos | 8 |  |
| Registros sem data de conclusão | 0 | ficam fora dos filtros de período |
| Linhas vazias ignoradas | 0 |  |

> **Por que a quantidade de municípios muda?** Na base, a coluna MUNICÍPIO do DF traz bairros e Regiões Administrativas (Asa Norte, Asa Sul, Setor Militar Urbano, Ceilândia…). Somar isso como município dava **34 "municípios"**. O novo dashboard conta o DF como **Brasília** (**24 municípios**) e mostra as **9 Regiões Administrativas** em um campo próprio.

## 2. Por ano de execução

| Recorte | Certificados | Estudantes únicos | Primeira conclusão | Última conclusão |
|---|---:|---:|---|---|
| 1º ano | 8.800 | 8.314 | 27/09/2024 | 18/07/2025 |
| 2º ano | 10.069 | 9.652 | 24/10/2025 | 12/06/2026 |
| 3º ano | 6.231 | 5.562 | 19/06/2026 | 13/11/2026 |

### Acumulado até cada data (para comparar com relatórios e com o dashboard antigo)

| Até | Certificados | Estudantes únicos | Escolas/locais | Municípios | UFs |
|---|---:|---:|---:|---:|---:|
| 31/12/2024 | 1.959 | 1.847 | 10 | 2 | 2 |
| 18/07/2025 | 8.800 | 8.314 | 36 | 5 | 5 |
| 31/12/2025 | 10.199 | 9.706 | 49 | 7 | 6 |
| 12/06/2026 | 18.869 | 17.962 | 121 | 19 | 9 |
| 13/11/2026 | 25.100 | 23.494 | 149 | 24 | 10 |

## 3. Por estado

| Região | Estado | Certificados |
|---|---|---:|
| Centro-Oeste | Distrito Federal | 2.775 |
| Centro-Oeste | Mato Grosso do Sul | 4.396 |
| Nordeste | Maranhão | 5.519 |
| Nordeste | Paraíba | 351 |
| Nordeste | Pernambuco | 3.988 |
| Nordeste | Piauí | 65 |
| Norte | Roraima | 2.886 |
| Sudeste | Rio de Janeiro | 1.369 |
| Sul | Rio Grande do Sul | 3.289 |
| Sul | Santa Catarina | 462 |

**Total: 25.100**

## 4. Por município / Região Administrativa

| UF | Município | Região Administrativa (DF) | Como está na planilha (bairro) | Certificados | Período |
|---|---|---|---|---:|---|
| DF | Brasília | RA IX Ceilândia | — | 335 | 14/03/2025 a 02/05/2025 |
| DF | Brasília | RA XI Cruzeiro | Cruzeiro Novo | 97 | 04/10/2024 a 01/11/2024 |
| DF | Brasília | RA XXVIII Itapoã | — | 66 | 28/08/2026 a 28/08/2026 |
| DF | Brasília | RA XVIII Lago Norte | — | 112 | 27/09/2024 a 27/09/2024 |
| DF | Brasília | RA VIII Núcleo Bandeirante | — | 530 | 01/11/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Asa Norte | 405 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Asa Sul | 207 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Setor Militar Urbano | 192 | 16/01/2026 a 06/02/2026 |
| DF | Brasília | RA XV Recanto das Emas | — | 162 | 23/05/2025 a 30/05/2025 |
| DF | Brasília | RA XXV SCIA/Estrutural | Vila Estrutural | 177 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA V Sobradinho | — | 492 | 04/04/2025 a 16/05/2025 |
| MA | Codó | — | — | 1.092 | 24/10/2025 a 13/02/2026 |
| MA | Santa Inês | — | — | 553 | 20/03/2026 a 17/04/2026 |
| MA | São José de Ribamar | — | — | 492 | 19/06/2026 a 28/08/2026 |
| MA | São Luís | — | — | 3.317 | 21/02/2025 a 02/10/2026 |
| MA | Timbiras | — | — | 65 | 06/02/2026 a 13/02/2026 |
| MS | Amambai | — | — | 389 | 16/01/2026 a 13/03/2026 |
| MS | Aquidauana | — | — | 794 | 20/03/2026 a 01/05/2026 |
| MS | Campo Grande | — | — | 2.201 | 01/11/2024 a 06/02/2026 |
| MS | Três Lagoas | — | — | 1.012 | 08/05/2026 a 17/07/2026 |
| PB | Barra de Santana | — | — | 256 | 25/09/2026 a 23/10/2026 |
| PB | Campina Grande | — | — | 95 | 21/08/2026 a 18/09/2026 |
| PE | Petrolina | — | — | 1.228 | 15/05/2026 a 09/10/2026 |
| PE | Recife | — | — | 2.760 | 05/12/2025 a 09/10/2026 |
| PI | Teresina | — | — | 65 | 06/03/2026 a 07/03/2026 |
| RJ | Niterói | — | — | 11 | 14/08/2026 a 14/08/2026 |
| RJ | Nova Iguaçu | — | — | 414 | 23/10/2026 a 13/11/2026 |
| RJ | Paracambi | — | — | 537 | 08/05/2026 a 09/10/2026 |
| RJ | Queimados | — | — | 407 | 29/05/2026 a 17/07/2026 |
| RR | Boa Vista | — | — | 2.886 | 06/03/2026 a 06/11/2026 |
| RS | Canoas | — | — | 1.964 | 14/03/2025 a 13/02/2026 |
| RS | Pelotas | — | — | 381 | 05/06/2026 a 03/07/2026 |
| RS | Rio Grande | — | — | 944 | 06/03/2026 a 29/05/2026 |
| SC | Florianópolis | — | — | 462 | 17/01/2025 a 14/03/2025 |

## 5. Por curso

| Curso | Certificados |
|---|---:|
| Montagem e Configuração de Computadores de Alto Desempenho (PC GAMER) | 8.469 |
| Robótica | 6.523 |
| Manutenção de Celulares | 5.493 |
| Desenvolvimento de Jogos | 3.521 |
| Programação | 903 |
| Impressão 3D | 127 |
| Informática Básica | 63 |
| Canva | 1 |

## 6. Pontos de atenção encontrados

- **Possíveis duplicados:** 0 grupos com o mesmo nome, curso, escola e data de conclusão (0 linhas a mais). Linhas da planilha: nenhuma. Eles **estão contados** no dashboard; ao apagar as linhas repetidas na planilha, o número se ajusta na próxima atualização.
- **Região diferente do estado:** 0 linhas. O dashboard usa a região oficial do IBGE da UF.
- **Mesmo nome de escola em municípios diferentes** (contadas separadamente): BANDEIRA TRIBUZZI (Santa Inês/MA, São José de Ribamar/MA); COMUNIDADE (Paracambi/RJ, Santa Inês/MA); EMEF OLAVO BILAC (Rio Grande/RS, São José de Ribamar/MA); GOVERNO DO BRASIL NA RUA (Campo Grande/MS, Teresina/PI)
- **Campos não informados** ("Incompleto" ou vazio): Sexo: 257; Raça/cor: 705; Idade: 1.305; Série: 821; PcD: 5.216.


## 7. Regiões Administrativas do DF usadas

A tabela `scripts/referencias/regioes_administrativas_df.csv` liga o que está na planilha à RA oficial. Se aparecer um bairro novo do DF, basta incluir uma linha nela.

| Na planilha | Região Administrativa |
|---|---|
| Asa Norte | RA I Plano Piloto |
| Asa Sul | RA I Plano Piloto |
| Ceilândia | RA IX Ceilândia |
| Cruzeiro Novo | RA XI Cruzeiro |
| Itapoã | RA XXVIII Itapoã |
| Lago Norte | RA XVIII Lago Norte |
| Núcleo Bandeirante | RA VIII Núcleo Bandeirante |
| Recanto das Emas | RA XV Recanto das Emas |
| Setor Militar Urbano | RA I Plano Piloto |
| Sobradinho | RA V Sobradinho |
| Vila Estrutural | RA XXV SCIA/Estrutural |
