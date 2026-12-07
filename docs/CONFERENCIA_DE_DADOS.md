# Conferência dos dados — Carreta Digital

_Gerado automaticamente por `scripts/atualizar_dados.py` em 07/12/2026 15:25. Este arquivo é público: contém apenas contagens, sem dados pessoais._

## 1. Totais gerais

| Indicador | Valor | Como é contado |
|---|---:|---|
| Registros (certificados) na base | 25.496 | 1 linha da aba = 1 conclusão de curso |
| Estudantes únicos (estimativa) | 23.538 | CPF + primeiro nome; sem CPF válido, nome + data de nascimento |
| Estados + DF | 10 | UF da coluna ESTADO |
| Municípios (DF contado como Brasília) | 24 | o DF não tem municípios; todas as RAs = Brasília |
| Regiões Administrativas do DF | 9 | bairros do mesmo RA somados (ex.: Asa Norte e Asa Sul = Plano Piloto) |
| Localidades como estão na coluna MUNICÍPIO | 34 | contagem antiga, misturando municípios e bairros/RAs do DF |
| Escolas/locais de atendimento | 153 | nome da escola + município/RA |
| Nomes de escola distintos | 144 | só o nome (há nomes repetidos em municípios diferentes) |
| Cursos | 8 |  |
| Registros sem data de conclusão | 0 | ficam fora dos filtros de período |
| Linhas vazias ignoradas | 0 |  |

> **Por que a quantidade de municípios muda?** Na base, a coluna MUNICÍPIO do DF traz bairros e Regiões Administrativas (Asa Norte, Asa Sul, Setor Militar Urbano, Ceilândia…). Somar isso como município dava **34 "municípios"**. O novo dashboard conta o DF como **Brasília** (**24 municípios**) e mostra as **9 Regiões Administrativas** em um campo próprio.

## 2. Por ano de execução

| Recorte | Certificados | Estudantes únicos | Primeira conclusão | Última conclusão |
|---|---:|---:|---|---|
| 1º ano | 8.927 | 8.343 | 27/09/2024 | 18/07/2025 |
| 2º ano | 10.084 | 9.663 | 24/10/2025 | 12/06/2026 |
| 3º ano | 6.485 | 5.567 | 19/06/2026 | 13/11/2026 |

### Acumulado até cada data (para comparar com relatórios e com o dashboard antigo)

| Até | Certificados | Estudantes únicos | Escolas/locais | Municípios | UFs |
|---|---:|---:|---:|---:|---:|
| 31/12/2024 | 1.969 | 1.848 | 10 | 2 | 2 |
| 18/07/2025 | 8.927 | 8.343 | 36 | 5 | 5 |
| 31/12/2025 | 10.326 | 9.735 | 49 | 7 | 6 |
| 12/06/2026 | 19.011 | 18.002 | 122 | 18 | 9 |
| 13/11/2026 | 25.496 | 23.538 | 153 | 24 | 10 |

## 3. Por estado

| Região | Estado | Certificados |
|---|---|---:|
| Centro-Oeste | Distrito Federal | 2.786 |
| Centro-Oeste | Mato Grosso do Sul | 4.514 |
| Nordeste | Maranhão | 5.559 |
| Nordeste | Paraíba | 353 |
| Nordeste | Pernambuco | 4.030 |
| Nordeste | Piauí | 65 |
| Norte | Roraima | 2.956 |
| Sudeste | Rio de Janeiro | 1.474 |
| Sul | Rio Grande do Sul | 3.292 |
| Sul | Santa Catarina | 467 |

**Total: 25.496**

## 4. Por município / Região Administrativa

| UF | Município | Região Administrativa (DF) | Como está na planilha (bairro) | Certificados | Período |
|---|---|---|---|---:|---|
| DF | Brasília | RA IX Ceilândia | — | 335 | 14/03/2025 a 02/05/2025 |
| DF | Brasília | RA XI Cruzeiro | Cruzeiro Novo | 97 | 04/10/2024 a 01/11/2024 |
| DF | Brasília | RA XXVIII Itapoã | — | 68 | 28/08/2026 a 28/08/2026 |
| DF | Brasília | RA XVIII Lago Norte | — | 112 | 27/09/2024 a 27/09/2024 |
| DF | Brasília | RA VIII Núcleo Bandeirante | — | 530 | 01/11/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Asa Norte | 411 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Asa Sul | 209 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Setor Militar Urbano | 192 | 16/01/2026 a 06/02/2026 |
| DF | Brasília | RA XV Recanto das Emas | — | 163 | 23/05/2025 a 30/05/2025 |
| DF | Brasília | RA XXV SCIA/Estrutural | Vila Estrutural | 177 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA V Sobradinho | — | 492 | 04/04/2025 a 16/05/2025 |
| MA | Codó | — | — | 1.149 | 24/10/2025 a 13/02/2026 |
| MA | Santa Inês | — | — | 554 | 20/03/2026 a 17/04/2026 |
| MA | São José de Ribamar | — | — | 592 | 19/06/2026 a 28/08/2026 |
| MA | São Luís | — | — | 3.253 | 21/02/2025 a 02/10/2026 |
| MA | Timbiras | — | — | 11 | 06/02/2026 a 06/02/2026 |
| MS | Amambai | — | — | 397 | 16/01/2026 a 13/03/2026 |
| MS | Aquidauana | — | — | 794 | 20/03/2026 a 01/05/2026 |
| MS | Campo Grande | — | — | 2.311 | 01/11/2024 a 06/02/2026 |
| MS | Três Lagoas | — | — | 1.012 | 08/05/2026 a 17/07/2026 |
| PB | Barra de Santana | — | — | 258 | 25/09/2026 a 23/10/2026 |
| PB | Campina Grande | — | — | 95 | 21/08/2026 a 18/09/2026 |
| PE | Petrolina | — | — | 1.237 | 15/05/2026 a 09/10/2026 |
| PE | Recife | — | — | 2.793 | 05/12/2025 a 09/10/2026 |
| PI | Teresina | — | — | 65 | 06/03/2026 a 07/03/2026 |
| RJ | Niterói | — | — | 15 | 14/08/2026 a 14/08/2026 |
| RJ | Nova Iguaçu | — | — | 464 | 23/10/2026 a 13/11/2026 |
| RJ | Paracambi | — | — | 554 | 08/05/2026 a 09/10/2026 |
| RJ | Queimados | — | — | 441 | 29/05/2026 a 17/07/2026 |
| RR | Boa Vista | — | — | 2.956 | 06/03/2026 a 06/11/2026 |
| RS | Canoas | — | — | 1.967 | 14/03/2025 a 13/02/2026 |
| RS | Pelotas | — | — | 265 | 19/06/2026 a 03/07/2026 |
| RS | Rio Grande | — | — | 1.060 | 06/03/2026 a 12/06/2026 |
| SC | Florianópolis | — | — | 467 | 17/01/2025 a 14/03/2025 |

## 5. Por curso

| Curso | Certificados |
|---|---:|
| Montagem e Configuração de Computadores de Alto Desempenho (PC GAMER) | 8.562 |
| Robótica | 6.618 |
| Manutenção de Celulares | 5.544 |
| Desenvolvimento de Jogos | 3.638 |
| Programação | 941 |
| Impressão 3D | 129 |
| Informática Básica | 63 |
| Canva | 1 |

## 6. Pontos de atenção encontrados

- **Possíveis duplicados:** 54 grupos com o mesmo nome, curso, escola e data de conclusão (54 linhas a mais). Linhas da planilha: 2076/2077, 2109/2110, 2883/4551, 7733/7771, 8258/8292, 8327/8357, 8330/8363, 11258/11341, 20376/20399, 20448/20457, 20472/20480, 20697/20700, 20736/20793, 20828/20829, 21566/21578, 22500/22519, 22508/22514, 22638/22639, 23418/23426, 23421/23423, 23424/23425, 23429/23431, 23521/23523, 23727/23743, 23728/23744, 23729/23745, 23730/23746, 23731/23747, 23732/23748, 23733/23749, 23734/23750, 23735/23751, 23736/23752, 23737/23753, 23738/23754, 23739/23755, 23740/23756, 23741/23757, 23742/23758, 24027/24047, 24082/24094, 24114/24139, 24120/24121, 24122/24123, 24126/24127, 24128/24129, 24132/24147, 24134/24135, 24137/24138, 24140/24141, 24142/24143, 24148/24149, 24156/24157, 24671/24672. Eles **estão contados** no dashboard; ao apagar as linhas repetidas na planilha, o número se ajusta na próxima atualização.
- **Região diferente do estado:** 0 linhas. O dashboard usa a região oficial do IBGE da UF.
- **Mesmo nome de escola em municípios diferentes** (contadas separadamente): BANDEIRA TRIBUZZI (Santa Inês/MA, São José de Ribamar/MA); BARBOSA DE GODÓIS (São José de Ribamar/MA, São Luís/MA); COMUNIDADE (Paracambi/RJ, Santa Inês/MA); EMEF FRANCISCO CARUCCIO (Pelotas/RS, Rio Grande/RS); EMEF GONÇALVES DIAS (Canoas/RS, São Luís/MA); EMEF OLAVO BILAC (Rio Grande/RS, São José de Ribamar/MA); GOVERNO DO BRASIL NA RUA (Campo Grande/MS, Teresina/PI); MATOS CARVALHO (São José de Ribamar/MA, São Luís/MA); MUNDOCA ALVIM (Codó/MA, Timbiras/MA)
- **Campos não informados** ("Incompleto" ou vazio): Sexo: 258; Raça/cor: 710; Idade: 1.304; Série: 826; PcD: 5.238.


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
