# Conferência dos dados — Carreta Digital

_Gerado automaticamente por `scripts/atualizar_dados.py` em 07/12/2026 22:38. Este arquivo é público: contém apenas contagens, sem dados pessoais._

## 1. Totais gerais

| Indicador | Valor | Como é contado |
|---|---:|---|
| Registros (certificados) na base | 25.440 | 1 linha da aba = 1 conclusão de curso |
| Estudantes únicos (estimativa) | 23.536 | CPF + primeiro nome; sem CPF válido, nome + data de nascimento |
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
| 1º ano | 8.915 | 8.341 | 27/09/2024 | 18/07/2025 |
| 2º ano | 10.084 | 9.663 | 24/10/2025 | 12/06/2026 |
| 3º ano | 6.441 | 5.567 | 19/06/2026 | 13/11/2026 |

### Acumulado até cada data (para comparar com relatórios e com o dashboard antigo)

| Até | Certificados | Estudantes únicos | Escolas/locais | Municípios | UFs |
|---|---:|---:|---:|---:|---:|
| 31/12/2024 | 1.964 | 1.847 | 10 | 2 | 2 |
| 18/07/2025 | 8.915 | 8.341 | 36 | 5 | 5 |
| 31/12/2025 | 10.314 | 9.733 | 49 | 7 | 6 |
| 12/06/2026 | 18.999 | 18.000 | 121 | 19 | 9 |
| 13/11/2026 | 25.440 | 23.536 | 149 | 24 | 10 |

## 3. Por estado

| Região | Estado | Certificados |
|---|---|---:|
| Centro-Oeste | Distrito Federal | 2.779 |
| Centro-Oeste | Mato Grosso do Sul | 4.510 |
| Nordeste | Maranhão | 5.543 |
| Nordeste | Paraíba | 352 |
| Nordeste | Pernambuco | 4.029 |
| Nordeste | Piauí | 65 |
| Norte | Roraima | 2.954 |
| Sudeste | Rio de Janeiro | 1.452 |
| Sul | Rio Grande do Sul | 3.292 |
| Sul | Santa Catarina | 464 |

**Total: 25.440**

## 4. Por município / Região Administrativa

| UF | Município | Região Administrativa (DF) | Como está na planilha (bairro) | Certificados | Período |
|---|---|---|---|---:|---|
| DF | Brasília | RA IX Ceilândia | — | 335 | 14/03/2025 a 02/05/2025 |
| DF | Brasília | RA XI Cruzeiro | Cruzeiro Novo | 97 | 04/10/2024 a 01/11/2024 |
| DF | Brasília | RA XXVIII Itapoã | — | 66 | 28/08/2026 a 28/08/2026 |
| DF | Brasília | RA XVIII Lago Norte | — | 112 | 27/09/2024 a 27/09/2024 |
| DF | Brasília | RA VIII Núcleo Bandeirante | — | 530 | 01/11/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Asa Norte | 408 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Asa Sul | 207 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA I Plano Piloto | Setor Militar Urbano | 192 | 16/01/2026 a 06/02/2026 |
| DF | Brasília | RA XV Recanto das Emas | — | 163 | 23/05/2025 a 30/05/2025 |
| DF | Brasília | RA XXV SCIA/Estrutural | Vila Estrutural | 177 | 27/09/2024 a 20/12/2024 |
| DF | Brasília | RA V Sobradinho | — | 492 | 04/04/2025 a 16/05/2025 |
| MA | Codó | — | — | 1.095 | 24/10/2025 a 13/02/2026 |
| MA | Santa Inês | — | — | 554 | 20/03/2026 a 17/04/2026 |
| MA | São José de Ribamar | — | — | 492 | 19/06/2026 a 28/08/2026 |
| MA | São Luís | — | — | 3.337 | 21/02/2025 a 02/10/2026 |
| MA | Timbiras | — | — | 65 | 06/02/2026 a 13/02/2026 |
| MS | Amambai | — | — | 397 | 16/01/2026 a 13/03/2026 |
| MS | Aquidauana | — | — | 794 | 20/03/2026 a 01/05/2026 |
| MS | Campo Grande | — | — | 2.307 | 01/11/2024 a 06/02/2026 |
| MS | Três Lagoas | — | — | 1.012 | 08/05/2026 a 17/07/2026 |
| PB | Barra de Santana | — | — | 257 | 25/09/2026 a 23/10/2026 |
| PB | Campina Grande | — | — | 95 | 21/08/2026 a 18/09/2026 |
| PE | Petrolina | — | — | 1.237 | 15/05/2026 a 09/10/2026 |
| PE | Recife | — | — | 2.792 | 05/12/2025 a 09/10/2026 |
| PI | Teresina | — | — | 65 | 06/03/2026 a 07/03/2026 |
| RJ | Niterói | — | — | 11 | 14/08/2026 a 14/08/2026 |
| RJ | Nova Iguaçu | — | — | 464 | 23/10/2026 a 13/11/2026 |
| RJ | Paracambi | — | — | 538 | 08/05/2026 a 09/10/2026 |
| RJ | Queimados | — | — | 439 | 29/05/2026 a 17/07/2026 |
| RR | Boa Vista | — | — | 2.954 | 06/03/2026 a 06/11/2026 |
| RS | Canoas | — | — | 1.967 | 14/03/2025 a 13/02/2026 |
| RS | Pelotas | — | — | 381 | 05/06/2026 a 03/07/2026 |
| RS | Rio Grande | — | — | 944 | 06/03/2026 a 29/05/2026 |
| SC | Florianópolis | — | — | 464 | 17/01/2025 a 14/03/2025 |

## 5. Por curso

| Curso | Certificados |
|---|---:|
| Montagem e Configuração de Computadores de Alto Desempenho (PC GAMER) | 8.542 |
| Robótica | 6.611 |
| Manutenção de Celulares | 5.538 |
| Desenvolvimento de Jogos | 3.634 |
| Programação | 922 |
| Impressão 3D | 129 |
| Informática Básica | 63 |
| Canva | 1 |

## 6. Pontos de atenção encontrados

- **Possíveis duplicados:** 3 grupos com o mesmo nome, curso, escola e data de conclusão (3 linhas a mais). Linhas da planilha: 11246/11329, 20458/20466, 24615/24616. Eles **estão contados** no dashboard; ao apagar as linhas repetidas na planilha, o número se ajusta na próxima atualização.
- **Região diferente do estado:** 0 linhas. O dashboard usa a região oficial do IBGE da UF.
- **Mesmo nome de escola em municípios diferentes** (contadas separadamente): BANDEIRA TRIBUZZI (Santa Inês/MA, São José de Ribamar/MA); COMUNIDADE (Paracambi/RJ, Santa Inês/MA); EMEF OLAVO BILAC (Rio Grande/RS, São José de Ribamar/MA); GOVERNO DO BRASIL NA RUA (Campo Grande/MS, Teresina/PI)
- **Campos não informados** ("Incompleto" ou vazio): Sexo: 258; Raça/cor: 708; Idade: 1.300; Série: 824; PcD: 5.230.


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
