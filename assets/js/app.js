/* Carreta Digital — Painel de resultados
 * Lê data/dados.json (gerado por scripts/atualizar_dados.py, só contagens)
 * e monta filtros, indicadores, mapa e gráficos (Apache ECharts).
 */
(() => {
  'use strict';

  // ------------------------------------------------------------------ paleta
  // Categórica validada (contraste ≥ 3:1 e separação para daltonismo):
  const COR_ANO = ['#5738e8', '#00a0a0', '#d9650b', '#d63384', '#7a8a00'];
  const C = {
    roxo: '#5738e8', roxoEscuro: '#322575', lavanda: '#8b8cd6',
    tinta: '#1d191e', tinta2: '#5c5870', grade: '#ece9f5', eixo: '#c9c5da',
    pnr: '#a7a3ba', ni: '#d6d3e2', semDado: '#f1eff8', bordaUf: '#d0cbe3',
  };
  const RAMPA = ['#e4dffc', '#c3b8f7', '#9e8cf1', '#7a62ec', '#5738e8', '#3f27b4', '#322575'];
  const RAMPA_ORDINAL = ['#b4a7f5', '#9683f0', '#7a62ec', '#5738e8', '#4630c4', '#322575'];
  const NI = 'Não informado';
  const PNR = 'Prefiro não responder';
  const FONTE = 'Montserrat, system-ui, -apple-system, "Segoe UI", sans-serif';

  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const MESES_L = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const CURSO_CURTO = {
    'Montagem e Configuração de Computadores de Alto Desempenho (PC GAMER)': 'PC Gamer (montagem e configuração)',
  };

  const fmt = (n) => Number(n).toLocaleString('pt-BR');
  const pct = (a, b) => {
    if (!b) return '—';
    const v = 100 * a / b;
    return a > 0 && v < 0.1 ? '<0,1%' : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
  };
  const rotMes = (m) => { const [y, mm] = m.split('-'); return `${MESES[+mm - 1]}/${y.slice(2)}`; };
  const rotMesLongo = (m) => { const [y, mm] = m.split('-'); return `${MESES_L[+mm - 1]} de ${y}`; };
  const dataBR = (iso) => iso.split('-').reverse().join('/');
  const curto = (c) => CURSO_CURTO[c] || c;
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const toque = window.matchMedia('(pointer: coarse)').matches;
  const estreito = () => window.innerWidth < 760;

  let D = null;              // dados
  const st = {               // estado dos filtros
    ini: 0, fim: 0, rec: '', regiao: '', uf: '', mun: '', ra: '', curso: '',
    df: 'brasilia', evol: 'mensal', aba: 'geral',
  };
  const ABAS = ['geral', 'mapa', 'territorio', 'cursos', 'certificados', 'perfil', 'sobre'];
  let ctx = null;            // resultado da última filtragem
  const graficos = {};
  const tabelas = {};
  let animando = null;

  // ------------------------------------------------------------------ início
  Promise.all([
    fetch('data/dados.json', { cache: 'no-cache' }).then((r) => r.json()),
    fetch('assets/geo/br-uf.json').then((r) => r.json()),
  ]).then(([dados, geo]) => {
    D = dados;
    echarts.registerMap('BR', geo);
    prepararDados();
    lerURL();
    montarFiltros();
    montarGraficos();
    ligarEventos();
    mostrarAba(st.aba);
    atualizar();
  }).catch((e) => {
    console.error(e);
    $('#atualizado').textContent = 'Não foi possível carregar os dados';
  });

  function prepararDados() {
    D.locais.forEach((l, i) => { l.i = i; l.munKey = `${l.uf}|${l.municipio}`; });
    st.fim = D.meses.length - 1;
    // data ISO de cada célula (início e fim)
    D.celulas.forEach((c) => {
      const m = D.meses[c[0]];
      c.dIni = `${m}-${String(c[5]).padStart(2, '0')}`;
      c.dFim = `${m}-${String(c[6]).padStart(2, '0')}`;
    });
    const at = new Date(D.meta.atualizado_em);
    $('#atualizado').textContent = `Atualizado em ${at.toLocaleDateString('pt-BR')}`;
  }

  // ------------------------------------------------------------------ URL
  function lerURL() {
    const p = new URLSearchParams(location.search);
    const mi = D.meses.indexOf(p.get('de')); if (mi >= 0) st.ini = mi;
    const mf = D.meses.indexOf(p.get('ate')); if (mf >= 0) st.fim = mf;
    const ano = D.recortes.indexOf(p.get('ano')); if (ano >= 0) st.rec = String(ano);
    ['regiao', 'uf', 'mun', 'ra'].forEach((k) => { if (p.get(k)) st[k] = p.get(k); });
    const cu = D.cursos.indexOf(p.get('curso')); if (cu >= 0) st.curso = String(cu);
    st.df = p.get('df') === 'ra' ? 'ra' : 'brasilia';
    st.aba = ABAS.includes(p.get('aba')) ? p.get('aba') : 'geral';
  }
  function paramsURL() {
    const p = new URLSearchParams();
    if (st.ini !== 0) p.set('de', D.meses[st.ini]);
    if (st.fim !== D.meses.length - 1) p.set('ate', D.meses[st.fim]);
    if (st.rec !== '') p.set('ano', D.recortes[+st.rec]);
    ['regiao', 'uf', 'mun', 'ra'].forEach((k) => { if (st[k]) p.set(k, st[k]); });
    if (st.curso !== '') p.set('curso', D.cursos[+st.curso]);
    if (st.df === 'ra') p.set('df', 'ra');
    if (st.aba !== 'geral') p.set('aba', st.aba);
    return p.toString();
  }
  function gravarURL(novaEntrada) {
    const q = paramsURL();
    const url = q ? `?${q}` : location.pathname;
    if (novaEntrada) history.pushState(null, '', url);
    else history.replaceState(null, '', url);
  }

  // ------------------------------------------------------------------ filtros
  function opcoes(sel, lista, valor, todos) {
    sel.innerHTML = `<option value="">${todos}</option>` +
      lista.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(valor) ? ' selected' : ''}>${esc(t)}</option>`).join('');
    sel.classList.toggle('ativo', valor !== '' && valor != null);
  }

  function montarFiltros() {
    const presets = [['tudo', 'Tudo']]
      .concat(D.recortes.filter((r) => r !== NI).map((r) => [`rec:${D.recortes.indexOf(r)}`, r]))
      .concat([['12m', 'Últimos 12 meses']]);
    $('#presets').innerHTML = presets.map(([k, t]) => `<button class="chip" data-preset="${k}" aria-pressed="false">${esc(t)}</button>`).join('');
    atualizarOpcoes();
  }

  function atualizarOpcoes() {
    const meses = D.meses.map((m, i) => [i, rotMes(m)]);
    $('#fMesIni').innerHTML = meses.map(([i, t]) => `<option value="${i}"${i === st.ini ? ' selected' : ''}>${t}</option>`).join('');
    $('#fMesFim').innerHTML = meses.map(([i, t]) => `<option value="${i}"${i === st.fim ? ' selected' : ''}>${t}</option>`).join('');
    const periodoMudou = st.ini !== 0 || st.fim !== D.meses.length - 1;
    $('#fMesIni').classList.toggle('ativo', periodoMudou);
    $('#fMesFim').classList.toggle('ativo', periodoMudou);

    const L = D.locais;
    const regioes = [...new Set(L.map((l) => l.regiao))].sort();
    opcoes($('#fRegiao'), regioes.map((r) => [r, r]), st.regiao, 'Todas');

    const ufs = [...new Map(L.filter((l) => !st.regiao || l.regiao === st.regiao).map((l) => [l.uf, l.estado])).entries()]
      .sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
    opcoes($('#fUf'), ufs, st.uf, 'Todos');

    const muns = [...new Map(L.filter((l) => (!st.regiao || l.regiao === st.regiao) && (!st.uf || l.uf === st.uf))
      .map((l) => [l.munKey, `${l.municipio} (${l.uf})`])).entries()]
      .sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
    opcoes($('#fMunicipio'), muns, st.mun, 'Todos');

    const mostraRa = st.uf === 'DF' || st.mun === 'DF|Brasília' || !!st.ra;
    $('#campoRa').hidden = !mostraRa;
    const ras = [...new Set(L.filter((l) => l.uf === 'DF' && l.ra).map((l) => l.ra))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    opcoes($('#fRa'), ras.map((r) => [r, r]), st.ra, 'Todas');

    opcoes($('#fCurso'), D.cursos.map((c, i) => [i, curto(c)]), st.curso, 'Todos');

    // atalhos
    const ult = D.meses.length - 1;
    $$('#presets .chip').forEach((b) => {
      const k = b.dataset.preset;
      let on = false;
      if (k === 'tudo') on = st.rec === '' && st.ini === 0 && st.fim === ult;
      else if (k === '12m') on = st.rec === '' && st.fim === ult && st.ini === Math.max(0, ult - 11);
      else on = st.rec === k.split(':')[1];
      b.setAttribute('aria-pressed', on);
    });

    // contador e resumo (celular)
    const ativos = [st.rec !== '' || periodoMudou, st.regiao, st.uf, st.mun, st.ra, st.curso !== ''].filter(Boolean).length;
    $('#contFiltros').hidden = !ativos;
    $('#contFiltros').textContent = ativos;
    $('#resumoFiltros').textContent = resumoFiltros();
  }

  function resumoFiltros() {
    const partes = [];
    partes.push(st.rec !== '' ? `${D.recortes[+st.rec]} de execução` : `${rotMes(D.meses[st.ini])} a ${rotMes(D.meses[st.fim])}`);
    if (st.mun) partes.push(st.mun.split('|').reverse().join(' – '));
    else if (st.uf) partes.push(st.uf);
    else if (st.regiao) partes.push(st.regiao);
    if (st.ra) partes.push(`RA ${st.ra}`);
    if (st.curso !== '') partes.push(curto(D.cursos[+st.curso]));
    return partes.join(' · ');
  }

  function aplicarPreset(k) {
    const ult = D.meses.length - 1;
    if (k === 'tudo') { st.rec = ''; st.ini = 0; st.fim = ult; }
    else if (k === '12m') { st.rec = ''; st.fim = ult; st.ini = Math.max(0, ult - 11); }
    else {
      const r = +k.split(':')[1];
      const ms = D.celulas.filter((c) => c[3] === r).map((c) => c[0]);
      st.rec = String(r); st.ini = Math.min(...ms); st.fim = Math.max(...ms);
    }
  }

  function limparFiltros() {
    Object.assign(st, { ini: 0, fim: D.meses.length - 1, rec: '', regiao: '', uf: '', mun: '', ra: '', curso: '' });
  }

  function definir(campo, valor) {
    st[campo] = valor;
    // coerência da hierarquia
    if (campo === 'regiao') { st.uf = ''; st.mun = ''; st.ra = ''; }
    if (campo === 'uf') {
      st.mun = ''; st.ra = '';
      const l = D.locais.find((x) => x.uf === valor); if (l) st.regiao = l.regiao;
    }
    if (campo === 'mun') {
      st.ra = '';
      const l = D.locais.find((x) => x.munKey === valor); if (l) { st.uf = l.uf; st.regiao = l.regiao; }
    }
    if (campo === 'ra' && valor) { st.uf = 'DF'; st.mun = 'DF|Brasília'; st.regiao = 'Centro-Oeste'; }
    atualizar();
  }

  // ------------------------------------------------------------------ filtragem
  function passa(c, ate) {
    if (c[0] < st.ini || c[0] > (ate != null ? ate : st.fim)) return false;
    if (st.rec !== '' && c[3] !== +st.rec) return false;
    if (st.curso !== '' && c[2] !== +st.curso) return false;
    const l = D.locais[c[1]];
    if (st.regiao && l.regiao !== st.regiao) return false;
    if (st.uf && l.uf !== st.uf) return false;
    if (st.mun && l.munKey !== st.mun) return false;
    if (st.ra && l.ra !== st.ra) return false;
    return true;
  }

  function somaPor(chaveFn, cels) {
    const m = new Map();
    cels.forEach((c) => { const k = chaveFn(c); m.set(k, (m.get(k) || 0) + c[4]); });
    return m;
  }

  function demografia(dim, mask) {
    const vals = D.dimensoes[dim];
    const tot = new Array(vals.length).fill(0);
    D.demografia[dim].forEach(([ci, v, n]) => { if (mask[ci]) tot[v] += n; });
    return vals.map((nome, i) => ({ nome, valor: tot[i] }));
  }

  // agrupa células em "pontos" do mapa / itinerário
  function pontoDe(l) {
    if (l.uf === 'DF') {
      if (st.df === 'brasilia') return { k: 'DF|Brasília', nome: 'Brasília', uf: 'DF', lat: l.mun_lat, lon: l.mun_lon, filtro: ['mun', 'DF|Brasília'] };
      return { k: `DF|RA|${l.ra}`, nome: l.ra, sub: `RA${l.ra_codigo ? ' ' + l.ra_codigo.replace('RA ', '') : ''}`, uf: 'DF', lat: l.lat, lon: l.lon, filtro: ['ra', l.ra] };
    }
    return { k: l.munKey, nome: l.municipio, uf: l.uf, lat: l.lat, lon: l.lon, filtro: ['mun', l.munKey] };
  }

  function pontos(cels) {
    const m = new Map();
    cels.forEach((c) => {
      const l = D.locais[c[1]];
      const p0 = pontoDe(l);
      let p = m.get(p0.k);
      if (!p) {
        p = Object.assign(p0, { n: 0, ini: c.dIni, fim: c.dFim, recIni: c[3], latS: 0, lonS: 0, locs: new Set(), escolas: new Set() });
        m.set(p0.k, p);
      }
      p.n += c[4];
      if (c.dIni < p.ini) { p.ini = c.dIni; p.recIni = c[3]; }
      if (c.dFim > p.fim) p.fim = c.dFim;
      if (!p.locs.has(l.i)) { p.locs.add(l.i); p.latS += l.lat; p.lonS += l.lon; }
    });
    return [...m.values()].map((p) => {
      if (p.k.startsWith('DF|RA|')) { p.lat = p.latS / p.locs.size; p.lon = p.lonS / p.locs.size; }
      return p;
    });
  }

  // ------------------------------------------------------------------ gráficos: base
  function iniciar(id) {
    const el = document.getElementById(id);
    const g = echarts.init(el, null, { renderer: 'canvas' });
    graficos[id] = g;
    new ResizeObserver(() => g.resize()).observe(el);
    return g;
  }

  const tooltipBase = {
    backgroundColor: '#fff', borderColor: '#e6e3f2', borderWidth: 1, padding: [8, 12],
    textStyle: { color: C.tinta, fontFamily: FONTE, fontSize: 12 },
    extraCssText: 'box-shadow:0 6px 24px rgba(31,22,80,.15);border-radius:10px;',
    confine: true,
  };

  function corDeCategoria(nome, base) {
    if (nome === NI) return C.ni;
    if (nome === PNR) return C.pnr;
    return base;
  }

  /** Barras horizontais. itens: [{nome, valor, cor?, rot?, dica?, filtro?}] */
  function barrasH(id, itens, { total, onClick, vazio, rotulo, minAltura } = {}) {
    const g = graficos[id];
    const el = document.getElementById(id);
    if (!itens.length || !itens.some((i) => i.valor > 0)) {
      el.style.height = '120px'; g.resize();
      g.clear();
      g.setOption({ title: { text: vazio || 'Sem dados para os filtros selecionados', left: 'center', top: 'middle', textStyle: { fontSize: 13, color: C.tinta2, fontWeight: 500, fontFamily: FONTE } } });
      return;
    }
    const soma = total || itens.reduce((a, b) => a + b.valor, 0);
    const largRot = Math.min(estreito() ? 135 : 230, el.clientWidth * 0.45);
    const altura = `${Math.max(minAltura || 120, itens.length * 30 + 16)}px`;
    if (el.style.height !== altura) { el.style.height = altura; g.resize(); }
    g.setOption({
      animationDuration: 400,
      textStyle: { fontFamily: FONTE },
      grid: { left: 4, right: estreito() ? 92 : 110, top: 4, bottom: 4, containLabel: true },
      tooltip: {
        ...tooltipBase, trigger: 'item',
        formatter: (p) => {
          const it = itens[p.dataIndex];
          return `<strong>${esc(it.dica || it.nome)}</strong><br>${fmt(it.valor)} certificados · ${pct(it.valor, soma)}` +
            (it.filtro || onClick ? '<br><small style="color:#5c5870">Clique para filtrar</small>' : '');
        },
      },
      xAxis: { type: 'value', show: false, max: (v) => v.max * 1.02 },
      yAxis: {
        type: 'category', inverse: true, data: itens.map((i) => i.rot || i.nome),
        axisTick: { show: false }, axisLine: { lineStyle: { color: C.eixo } },
        axisLabel: { color: C.tinta, fontSize: 12, fontWeight: 500, width: largRot, overflow: 'truncate', fontFamily: FONTE },
      },
      series: [{
        type: 'bar', barMaxWidth: 22, barCategoryGap: '28%',
        data: itens.map((i) => ({ value: i.valor, itemStyle: { color: i.cor || C.roxo, borderRadius: [0, 4, 4, 0] } })),
        label: {
          show: true, position: 'right', color: C.tinta, fontSize: 12, fontWeight: 600, fontFamily: FONTE,
          formatter: (p) => (rotulo ? rotulo(itens[p.dataIndex], soma) : `${fmt(p.value)}  ${pct(p.value, soma)}`),
        },
        emphasis: { itemStyle: { color: C.roxoEscuro } },
        cursor: onClick ? 'pointer' : 'default',
      }],
    }, true);
    g.off('click');
    if (onClick) g.on('click', (p) => onClick(itens[p.dataIndex]));
  }

  function tabela(chave, cab, linhas) {
    tabelas[chave] = { cab, linhas };
    const card = document.querySelector(`[data-tabela="${chave}"]`);
    if (card && card.classList.contains('modo-tabela')) desenharTabela(card, chave);
  }

  function desenharTabela(card, chave) {
    let box = card.querySelector('.tabela-rolagem');
    if (!box) { box = $('#tplTabela').content.firstElementChild.cloneNode(true); card.appendChild(box); }
    const t = tabelas[chave];
    if (!t) return;
    const ehNum = (v) => /^[<\d.,%\s—-]+$/.test(String(v));
    const num = t.cab.map((_, i) => i > 0 && t.linhas.length > 0 && t.linhas.every((l) => ehNum(l[i])));
    const cls = (i) => (num[i] ? ' class="num"' : '');
    box.querySelector('thead').innerHTML = `<tr>${t.cab.map((c, i) => `<th scope="col"${cls(i)}>${esc(c)}</th>`).join('')}</tr>`;
    box.querySelector('tbody').innerHTML = t.linhas.map((l) => `<tr>${l.map((v, i) => `<td${cls(i)}>${esc(v)}</td>`).join('')}</tr>`).join('');
  }

  function alternarTabela(chave, btn) {
    const card = document.querySelector(`[data-tabela="${chave}"]`);
    const modo = card.classList.toggle('modo-tabela');
    const graf = card.querySelector('.grafico');
    graf.hidden = modo;
    btn.textContent = modo ? 'Ver gráfico' : 'Ver tabela';
    if (modo) desenharTabela(card, chave);
    else { const box = card.querySelector('.tabela-rolagem'); if (box) box.remove(); graficos[graf.id].resize(); }
  }

  // ------------------------------------------------------------------ montar
  function montarGraficos() {
    ['gMapa', 'gEvol', 'gMun', 'gUf', 'gRa', 'gCurso', 'gRegiao', 'gSexo', 'gFaixa', 'gPcd', 'gRaca', 'gSerie'].forEach(iniciar);

    graficos.gMapa.setOption({
      textStyle: { fontFamily: FONTE },
      tooltip: { ...tooltipBase, trigger: 'item' },
      geo: {
        map: 'BR', nameProperty: 'sigla', roam: !toque, zoom: 1, scaleLimit: { min: 0.8, max: 60 },
        // proporção real: em lat/lon, 1° de longitude no Brasil (~14°S) mede cos(14°) de 1° de latitude
        aspectScale: Math.cos(14 * Math.PI / 180),
        layoutCenter: ['50%', '50%'], layoutSize: '98%',
        itemStyle: { areaColor: C.semDado, borderColor: C.bordaUf, borderWidth: 0.8 },
        emphasis: { itemStyle: { areaColor: '#ddd6fb' }, label: { show: false } },
        select: { disabled: true },
        label: { show: false },
      },
      // estrutura fixa: quadro() só troca valores, tamanhos e cores
      series: [
        { id: 'ufs', type: 'map', geoIndex: 0, data: [] },
        {
          // rotas tracejadas Brasília → 1º local de cada estado novo
          id: 'rotas', type: 'lines', coordinateSystem: 'geo', polyline: true, zlevel: 1, z: 0, silent: true,
          lineStyle: { color: C.roxoEscuro, width: 1.6, type: [6, 5], cap: 'round' }, data: [], animation: false,
        },
        {
          id: 'carreta', type: 'scatter', coordinateSystem: 'geo', zlevel: 1, z: 5, silent: true,
          symbolKeepAspect: true, data: [], animation: false,
        },
        {
          id: 'ondas', type: 'effectScatter', coordinateSystem: 'geo', zlevel: 1, z: 1, silent: true,
          rippleEffect: { scale: 3.2, brushType: 'stroke', number: 2, period: 2.4 },
          itemStyle: { opacity: 0 }, data: [], animation: false,
        },
        {
          id: 'pontos', type: 'scatter', coordinateSystem: 'geo', zlevel: 1, z: 2,
          animationDurationUpdate: 700, animationEasingUpdate: 'cubicInOut',
          label: {
            show: true, position: 'right', fontSize: 11, fontWeight: 700, color: C.tinta, fontFamily: FONTE,
            textBorderColor: '#fff', textBorderWidth: 3, formatter: (p) => p.data.rotulo || '',
          },
          labelLayout: { hideOverlap: true },
          emphasis: { scale: 1.15, itemStyle: { borderColor: C.tinta, borderWidth: 2 } },
          data: [],
        },
      ],
    });
    graficos.gMapa.setOption({
      tooltip: {
        formatter: (p) => {
          if (!M) return '';
          if (p.seriesType === 'map') {
            const a = M.acU[p.name]; const v = a ? valorEm(a, M.pos) : 0;
            return `<strong>${esc(M.nomeUf[p.name] || p.name)}</strong><br>${v ? fmt(Math.round(v)) + ' certificados' : 'Sem atendimento no período'}`;
          }
          const d = p.data; const pt = d && d.ponto;
          if (!pt) return '';
          const n = d.value[2];
          return `<strong>${esc(pt.nome)}${pt.sub ? ` <small>(${esc(pt.sub)})</small>` : ''} – ${pt.uf}</strong><br>` +
            `${fmt(Math.round(n))} certificados${Math.round(n) < pt.n ? ` <span style="color:#5c5870">(de ${fmt(pt.n)} no período)</span>` : ''}<br>` +
            `<span style="color:#5c5870">${dataBR(pt.ini)} a ${dataBR(pt.fim)}</span><br>` +
            `<span style="color:#5c5870">Chegada no ${esc(D.recortes[pt.recIni])} de execução</span>`;
        },
      },
    });
    graficos.gMapa.on('click', (p) => {
      if (animando || !M) return;
      if (p.seriesType === 'map') { if (M.acU[p.name] && M.acU[p.name][M.nM]) definir('uf', p.name); return; }
      if (p.data && p.data.ponto) definir(...p.data.ponto.filtro);
    });
  }

  // ------------------------------------------------------------------ atualizar tudo
  function atualizar() {
    pararAnimacao();
    atualizarOpcoes();
    gravarURL();

    const mask = new Uint8Array(D.celulas.length);
    const cels = [];
    D.celulas.forEach((c, i) => { if (passa(c)) { mask[i] = 1; cels.push(c); } });
    const total = cels.reduce((a, c) => a + c[4], 0);
    ctx = { cels, mask, total };
    desenharAba();
  }

  // ------------------------------------------------------------------ abas
  // Só a aba visível é desenhada: gráficos em painel oculto não têm tamanho.
  function desenharAba() {
    if (!ctx) return;
    const { cels, mask, total } = ctx;
    const painel = document.getElementById(`aba-${st.aba}`);
    $$('.grafico', painel).forEach((el) => graficos[el.id] && graficos[el.id].resize());
    switch (st.aba) {
      case 'geral': indicadores(cels, mask, total); evolucao(cels); regioes(cels, total); break;
      case 'mapa': mapa(); itinerario(cels); break;
      case 'territorio': onde(cels, total); break;
      case 'cursos': cursos(cels, total); escolas(mask); break;
      case 'certificados': certificados(mask); break;
      case 'perfil': perfil(mask, total); break;
      default: break;
    }
  }

  function mostrarAba(aba) {
    st.aba = aba;
    $$('[role="tab"]').forEach((t) => {
      const ativa = t.dataset.aba === aba;
      t.setAttribute('aria-selected', ativa);
      t.tabIndex = ativa ? 0 : -1;
      if (ativa) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    ABAS.forEach((a) => { document.getElementById(`aba-${a}`).hidden = a !== aba; });
    const nome = $(`#tab-${aba}`).textContent;
    document.title = `${nome} | Carreta Digital`;
  }

  function trocarAba(aba, { focarTab = false } = {}) {
    if (aba === st.aba) return;
    pararAnimacao();
    mostrarAba(aba);
    gravarURL(true);
    desenharAba();
    if (focarTab) $(`#tab-${aba}`).focus();
    // leva o topo da aba para logo abaixo da barra fixa, se a página estiver rolada
    const topo = $('#conteudo').getBoundingClientRect().top + window.scrollY - $('#filtros').offsetHeight - 8;
    if (window.scrollY > topo) window.scrollTo({ top: Math.max(0, topo) });
  }

  // ------------------------------------------------------------------ indicadores
  function indicadores(cels, mask, total) {
    const locs = cels.map((c) => D.locais[c[1]]);
    const ufs = new Set(locs.map((l) => l.uf));
    const muns = new Set(locs.map((l) => l.munKey));
    const ras = new Set(locs.filter((l) => l.uf === 'DF').map((l) => l.ra));
    const escs = new Set(D.escolas_celulas.filter(([ci]) => mask[ci]).map(([, e]) => e));
    const cursosN = somaPor((c) => c[2], cels);
    $('#kCert').textContent = fmt(total);
    const datas = cels.flatMap((c) => [c.dIni, c.dFim]).sort();
    $('#kCertSub').textContent = total ? `conclusões de ${dataBR(datas[0])} a ${dataBR(datas[datas.length - 1])}` : 'nenhum certificado no período';
    $('#kUf').textContent = fmt(ufs.size);
    const nEst = ufs.size - (ufs.has('DF') ? 1 : 0);
    $('#kUfSub').textContent = !ufs.has('DF') ? `estado${nEst === 1 ? '' : 's'} atendido${nEst === 1 ? '' : 's'}`
      : nEst ? `${nEst} estado${nEst === 1 ? '' : 's'} + Distrito Federal` : 'Distrito Federal';
    $('#kMun').textContent = fmt(muns.size);
    $('#kRa').textContent = fmt(ras.size);
    $('#kEsc').textContent = fmt(escs.size);
    $('#kCur').textContent = fmt(cursosN.size);
  }

  // ------------------------------------------------------------------ mapa
  // O mapa trabalha com uma "posição" contínua na linha do tempo (pos):
  // pos = j mostra o acumulado até o j-ésimo mês do período; valores
  // fracionários interpolam entre um mês e o seguinte. Assim a animação
  // cresce de forma contínua em vez de saltar de mês em mês.
  const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const UFS = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'];
  let M = null;              // modelo do mapa (recalculado a cada filtro)

  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // estados ficam no trecho claro da rampa: são fundo; os círculos (cores fortes) precisam se destacar
  const RAMPA_UF = ['#e4defc', '#d2c9fa', '#c0b4f7', '#ad9ff4', '#9a87f0'];
  const RAMPA_RGB = RAMPA_UF.map(hexRgb);
  /** Cor contínua da rampa dos estados, t ∈ [0, 1]. */
  function corRampa(t) {
    const x = Math.max(0, Math.min(1, t)) * (RAMPA_RGB.length - 1);
    const i = Math.min(RAMPA_RGB.length - 2, Math.floor(x));
    const f = x - i;
    const a = RAMPA_RGB[i]; const b = RAMPA_RGB[i + 1];
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(',')})`;
  }
  // chegada do ponto: cresce com leve "respiro" (easeOutBack)
  const surgir = (x) => { if (x <= 0) return 0; if (x >= 1) return 1; const c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
  const suave = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);   // easeInOutCubic

  // Trajetória da Carreta: como se todas saíssem de Brasília, a cada estado novo
  // uma linha tracejada é desenhada até o 1º local atendido e a Carreta "viaja" por ela.
  const ORIGEM = [-47.93, -15.78];                 // Brasília
  const VIAGEM = 0.75;                             // fração do mês gasta na viagem
  const IMG_CARRETA = { esq: 'image://assets/img/carreta-esq.webp', dir: 'image://assets/img/carreta-dir.webp' };
  ['esq', 'dir'].forEach((l) => { const im = new Image(); im.src = `assets/img/carreta-${l}.webp`; });   // pré-carrega

  /** Curva suave (Bézier quadrática) de a até b, em pontos [lon, lat]. */
  function curvaRota(a, b, n = 48) {
    const dx = b[0] - a[0]; const dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    const c = [(a[0] + b[0]) / 2 - (dy / d) * d * 0.18, (a[1] + b[1]) / 2 + (dx / d) * d * 0.18];
    return Array.from({ length: n + 1 }, (_, k) => {
      const t = k / n; const u = 1 - t;
      return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
    });
  }
  /** Trecho inicial da curva até a fração f ∈ [0, 1] (termina exatamente no ponto f). */
  function trechoRota(curva, f) {
    const x = f * (curva.length - 1); const k = Math.floor(x); const r = x - k;
    const fim = k >= curva.length - 1 ? curva[curva.length - 1]
      : [curva[k][0] + (curva[k + 1][0] - curva[k][0]) * r, curva[k][1] + (curva[k + 1][1] - curva[k][1]) * r];
    return curva.slice(0, k + 1).concat([fim]);
  }

  function modeloMapa() {
    const nM = st.fim - st.ini + 1;
    const cels = D.celulas.filter((c) => passa(c));
    const pts = pontos(cels).sort((a, b) => b.n - a.n);
    const idx = new Map(pts.map((p, i) => [p.k, i]));
    // acumulados por mês: índice 0 = antes do período, j+1 = até o mês j
    const acP = pts.map(() => new Float64Array(nM + 1));
    const acU = Object.fromEntries(UFS.map((u) => [u, new Float64Array(nM + 1)]));
    const chegada = pts.map(() => Infinity);
    cels.forEach((c) => {
      const j = c[0] - st.ini + 1;
      const i = idx.get(pontoDe(D.locais[c[1]]).k);
      acP[i][j] += c[4];
      if (j < chegada[i]) chegada[i] = j;
      const u = D.locais[c[1]].uf;
      if (acU[u]) acU[u][j] += c[4];
    });
    const acumular = (a) => { for (let j = 1; a && j <= nM; j++) a[j] += a[j - 1]; };
    acP.forEach(acumular); Object.values(acU).forEach(acumular);

    // rotas: 1º local de cada estado (fora o DF, de onde a Carreta "sai")
    const primeiro = new Map();
    pts.forEach((p, i) => {
      if (p.uf === 'DF' || !Number.isFinite(chegada[i])) return;
      const r = primeiro.get(p.uf);
      if (!r || chegada[i] < r.j || (chegada[i] === r.j && p.n > pts[r.i].n)) primeiro.set(p.uf, { uf: p.uf, j: chegada[i], i });
    });
    const rotas = [...primeiro.values()].map((r) => {
      const dest = [pts[r.i].lon, pts[r.i].lat];
      return { ...r, curva: curvaRota(ORIGEM, dest), lado: dest[0] < ORIGEM[0] ? 'esq' : 'dir' };
    });
    const ufNova = new Map(rotas.map((r) => [r.uf, r.j]));        // mês em que a Carreta chega ao estado
    // locais que chegam junto com o estado novo esperam a Carreta terminar a viagem
    const atraso = pts.map((p, i) => (ufNova.get(p.uf) === chegada[i] ? VIAGEM : 0));

    return {
      nM, pts, acP, acU, chegada, rotas, ufNova, atraso,
      mesesNovos: new Set(rotas.map((r) => r.j)),
      maxP: Math.max(1, ...pts.map((p) => p.n)),
      maxUf: Math.max(1, ...UFS.map((u) => acU[u][nM])),
      nomeUf: Object.fromEntries(D.locais.map((l) => [l.uf, l.estado])),
      pos: nM, mesAnunciado: null, rotasVistas: false,
    };
  }

  // valor interpolado de uma série acumulada na posição pos ∈ [0, nM]
  const valorEm = (a, pos) => { const i = Math.floor(pos); const f = pos - i; return i >= a.length - 1 ? a[a.length - 1] : a[i] + (a[i + 1] - a[i]) * f; };
  /** No mês em que o estado é novo, os valores só começam a crescer quando a Carreta chega. */
  function posAposViagem(pos, j) {
    const x = pos - (j - 1);
    if (!(x > 0 && x < 1)) return pos;
    return x < VIAGEM ? j - 1 : j - 1 + (x - VIAGEM) / (1 - VIAGEM);
  }
  const posDoEstado = (uf, pos) => (M.ufNova.has(uf) ? posAposViagem(pos, M.ufNova.get(uf)) : pos);

  function mapa() {
    pararAnimacao();
    M = modeloMapa();
    $('#mapaChegadas').innerHTML = '';
    graficos.gMapa.setOption({ geo: { layoutSize: estreito() ? '90%' : '98%' } });
    quadro(M.nM, { animado: true });

    // legenda
    const anos = [...new Set(M.pts.map((p) => p.recIni))].sort();
    $('#legMapa').innerHTML =
      anos.map((r) => `<span><i style="background:${COR_ANO[r]}"></i>Chegada no ${esc(D.recortes[r])}</span>`).join('') +
      `<span><i class="quad" style="background:linear-gradient(90deg,${RAMPA_UF[0]},${RAMPA_UF[RAMPA_UF.length - 1]});width:44px"></i>Certificados por estado</span>`;

    const lt = $('#linhaTempo');
    lt.min = st.ini; lt.max = st.fim; lt.value = st.fim;
    lt.hidden = st.ini === st.fim;
  }

  /** Desenha o mapa na posição pos (0..nM). animado: deixa o ECharts fazer a transição. */
  function quadro(pos, { animado = false } = {}) {
    if (!M) return;
    M.pos = pos;
    const { pts, acP, acU, chegada, atraso, maxP, maxUf, nM } = M;
    const fim = pos >= nM;
    const mesAtual = Math.max(1, Math.ceil(pos - 1e-6));          // 1..nM
    const largo = !estreito();
    const [t0, t1] = largo ? [7, 30] : [5, 21];                    // tamanho mín. e amplitude dos círculos

    const vis = [];
    const ondas = [];
    let total = 0;
    pts.forEach((p, i) => {
      const n = valorEm(acP[i], atraso[i] ? posAposViagem(pos, chegada[i]) : pos);
      // fração da "chegada" (0→1 logo depois que o local recebe a Carreta)
      const s = surgir((pos - (chegada[i] - 1) - atraso[i]) / (semMovimento.matches ? 0.01 : 0.6));
      if (n <= 0 || s <= 0) return;
      total += n;
      vis.push([p, i, n, s]);
      if (!fim && chegada[i] === mesAtual && !semMovimento.matches) {
        ondas.push({ name: p.nome, value: [p.lon, p.lat], symbolSize: t0 + t1 * Math.sqrt(acP[i][mesAtual] / maxP), itemStyle: { color: COR_ANO[p.recIni] || C.roxo } });
      }
    });
    const locais = vis.length;
    const dados = vis.map(([p, i, n, s]) => ({
      name: p.nome, value: [p.lon, p.lat, n], ponto: p, symbolSize: (t0 + t1 * Math.sqrt(n / maxP)) * s,
      // durante a trajetória os nomes ficam no painel de chegadas, não no mapa
      rotulo: fim && largo && n >= total * 0.06 ? p.nome : '',
      itemStyle: { color: COR_ANO[p.recIni] || C.roxo, borderColor: '#fff', borderWidth: 2, opacity: 0.95 * Math.min(1, s * 1.5), shadowBlur: 6, shadowColor: 'rgba(29,25,30,.35)' },
    }));

    // rotas e Carreta em viagem
    const linhas = [];
    const carretas = [];
    if (!fim || M.rotasVistas) {
      const tam = largo ? [74, 40] : [44, 24];
      M.rotas.forEach((r) => {
        const u = fim ? 1 : Math.max(0, Math.min(1, (pos - (r.j - 1)) / VIAGEM));
        if (u <= 0) return;
        const viajando = u < 1;
        const trecho = trechoRota(r.curva, suave(u));
        linhas.push({ coords: trecho, lineStyle: { opacity: viajando ? 0.9 : 0.32, width: viajando ? 2.2 : 1.5 } });
        if (viajando) carretas.push({ value: trecho[trecho.length - 1], symbol: IMG_CARRETA[r.lado], symbolSize: tam, symbolOffset: [0, -tam[1] * 0.42] });
      });
    }

    const opt = {
      animation: animado,
      geo: {
        regions: UFS.map((uf) => {
          const v = valorEm(acU[uf], posDoEstado(uf, pos));
          return { name: uf, itemStyle: { areaColor: v > 0 ? corRampa(Math.sqrt(v / maxUf)) : C.semDado }, emphasis: { itemStyle: { areaColor: v > 0 ? C.lavanda : '#e4e0f3' } } };
        }),
      },
      series: [
        { id: 'ufs', data: UFS.map((uf) => ({ name: uf, value: Math.round(valorEm(acU[uf], posDoEstado(uf, pos))) })) },
        { id: 'rotas', data: linhas },
        { id: 'carreta', data: carretas },
        { id: 'pontos', data: dados },
      ],
    };
    // as ondas só mudam quando o conjunto muda (recriá-las a cada quadro reiniciaria o efeito)
    const chaveOndas = fim ? '' : `${mesAtual}:${ondas.length}`;
    if (M.chaveOndas !== chaveOndas) {
      M.chaveOndas = chaveOndas;
      opt.series.push({ id: 'ondas', data: ondas });
    }
    graficos.gMapa.setOption(opt);
    chegadas(pos, fim);

    // rótulo do mês: o contador muda a cada quadro, o anúncio só uma vez por mês
    const el = $('#mapaMes');
    if (fim) {
      // sem animação: resumo do período no lugar do mês
      el.innerHTML = `<span class="mapa__resumo">${rotMes(D.meses[st.ini])} a ${rotMes(D.meses[st.fim])}</span>` +
        `<small>${fmt(Math.round(total))} certificados · ${locais} ${locais === 1 ? 'local' : 'locais'}</small>`;
      M.mesAnunciado = null;
    }
    else {
      const mes = rotMesLongo(D.meses[st.ini + mesAtual - 1]);
      el.innerHTML = `${mes}<small>${fmt(Math.round(total))} certificados acumulados · ${locais} ${locais === 1 ? 'local' : 'locais'}</small>`;
      if (M.mesAnunciado !== mesAtual) {
        M.mesAnunciado = mesAtual;
        const acum = pts.reduce((a, _, i) => a + acP[i][mesAtual], 0);
        const novos = pts.filter((_, i) => chegada[i] === mesAtual).map((p) => `${p.nome} (${p.uf})`);
        $('#mapaAnuncio').textContent = `${mes}: ${fmt(Math.round(acum))} certificados acumulados` +
          (novos.length ? `. Chegada da Carreta: ${novos.join(', ')}` : '');
      }
    }
  }

  /** Painel de chegadas: cada nome entra quando o círculo surge e sai ~1,5 mês depois. */
  function chegadas(pos, fim) {
    const ul = $('#mapaChegadas');
    const { pts, chegada, atraso } = M;
    const vis = fim ? [] : pts.map((_, i) => i)
      .filter((i) => pos >= chegada[i] - 0.95 + atraso[i] && pos < chegada[i] + 1.5)
      .sort((a, b) => chegada[a] - chegada[b] || pts[a].n - pts[b].n)
      .slice(estreito() ? -3 : -5);
    const chave = vis.join(',');
    if (chave === M.chaveChegadas) return;
    M.chaveChegadas = chave;

    const ficam = new Set(vis.map((i) => pts[i].k));
    const atuais = new Map();
    [...ul.children].forEach((li) => {
      if (li.classList.contains('sai')) return;
      if (ficam.has(li.dataset.k)) { atuais.set(li.dataset.k, li); return; }
      li.classList.add('sai');
      setTimeout(() => li.remove(), 380);
    });
    const novos = vis.filter((i) => !atuais.has(pts[i].k));
    if (!novos.length) return;
    // FLIP: os nomes que já estavam sobem suavemente para dar lugar aos novos
    const antes = new Map([...ul.children].map((li) => [li, li.getBoundingClientRect().top]));
    novos.forEach((i) => {
      const p = pts[i];
      const li = document.createElement('li');
      li.className = 'chegada entra';
      li.dataset.k = p.k;
      li.innerHTML = `<i style="background:${COR_ANO[p.recIni] || C.roxo}"></i><span>${esc(p.nome)} <small>${p.sub ? esc(p.sub) + ' · ' : ''}${p.uf}</small></span>`;
      ul.appendChild(li);
    });
    if (!semMovimento.matches) {
      antes.forEach((y, li) => {
        const dy = y - li.getBoundingClientRect().top;
        if (dy && li.animate) li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 320, easing: 'ease-out', composite: 'add' });
      });
    }
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.chegada.entra', ul).forEach((li) => li.classList.remove('entra'))));
  }

  function zoomMapa(tipo) {
    const g = graficos.gMapa;
    const geo = g.getOption().geo[0];
    if (tipo === 'br') g.setOption({ geo: { center: null, zoom: 1 } });
    else if (tipo === 'df') g.setOption({ geo: { center: [-47.92, -15.79], zoom: estreito() ? 22 : 18 } });
    else g.setOption({ geo: { zoom: Math.max(0.9, (geo.zoom || 1) * (tipo === '+' ? 1.6 : 1 / 1.6)) } });
  }

  /** Move a posição do mapa de forma contínua até "alvo" (em meses). */
  function percorrer(alvo, msPorMes, { aoTerminar, tocando = false, extra = null } = {}) {
    if (animando) cancelAnimationFrame(animando.raf);
    const de = M.pos;
    const dist = Math.abs(alvo - de);
    if (!dist) { quadro(alvo); if (aoTerminar) aoTerminar(); return; }
    const linear = dist > 1.5;                // trajetória longa: ritmo constante; salto curto: suavizado
    // ritmo variável (só para frente): alguns meses duram mais (ex.: viagem a um estado novo)
    const trechos = [];
    let dur = dist * msPorMes;
    if (extra && alvo > de) {
      dur = 0;
      for (let a = de; a < alvo - 1e-9;) {
        const k = Math.floor(a + 1e-9);
        const b = Math.min(alvo, k + 1);
        const ms = (b - a) * (msPorMes + extra(k + 1));
        trechos.push([a, b, dur, ms]);
        dur += ms; a = b;
      }
    }
    const posNoTempo = (ms) => {
      for (const [a, b, ini, d] of trechos) if (ms <= ini + d) return a + (b - a) * ((ms - ini) / d);
      return alvo;
    };
    const t0 = performance.now();
    const anim = { raf: 0, fim: aoTerminar, tocando };
    animando = anim;
    const passo = (agora) => {
      if (animando !== anim) return;
      const x = Math.min(1, (agora - t0) / dur);
      let pos = trechos.length ? (x >= 1 ? alvo : posNoTempo(x * dur)) : de + (alvo - de) * (linear ? x : suave(x));
      if (semMovimento.matches) pos = x >= 1 ? alvo : Math.floor(pos);   // sem interpolação, mês a mês
      quadro(pos);
      if (tocando) $('#linhaTempo').value = st.ini + Math.max(0, Math.ceil(pos - 1e-6) - 1);
      if (x < 1) anim.raf = requestAnimationFrame(passo);
      else { animando = null; if (anim.fim) anim.fim(); }
    };
    anim.raf = requestAnimationFrame(passo);
  }

  function botaoPlay(tocando) {
    const btn = $('#play');
    if (!btn) return;
    btn.querySelector('span').textContent = tocando ? 'Pausar' : 'Ver a trajetória';
    btn.setAttribute('aria-label', tocando ? 'Pausar a animação' : 'Animar a trajetória mês a mês');
    btn.querySelector('svg').innerHTML = tocando
      ? '<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/>'
      : '<path d="M7 4l13 8-13 8z" fill="currentColor"/>';
  }

  function animar() {
    if (!M) return;
    if (animando && animando.tocando) { pararAnimacao(); return; }   // pausa onde está
    zoomMapa('br');
    // recomeça do início se já estiver no fim; senão continua de onde parou
    if (M.pos >= M.nM - 1e-6) { M.chaveOndas = null; quadro(0); }
    M.rotasVistas = true;
    const msPorMes = semMovimento.matches ? 900 : Math.max(450, Math.min(950, 18000 / M.nM));
    // meses com estado novo duram mais, para dar tempo de ver a Carreta viajar
    const extra = (j) => (!semMovimento.matches && M.mesesNovos.has(j) ? 1100 : 0);
    botaoPlay(true);
    percorrer(M.nM, msPorMes, { tocando: true, extra, aoTerminar: () => botaoPlay(false) });
  }

  function pararAnimacao() {
    if (animando) cancelAnimationFrame(animando.raf);
    animando = null;
    botaoPlay(false);
  }

  // ------------------------------------------------------------------ itinerário
  function itinerario(cels) {
    const pts = pontos(cels).sort((a, b) => (a.ini < b.ini ? -1 : a.ini > b.ini ? 1 : b.n - a.n));
    $('#itiQtd').textContent = pts.length ? `· ${pts.length} locais` : '';
    const escPorPonto = new Map();
    D.escolas_celulas.forEach(([ci, e]) => {
      const c = D.celulas[ci];
      if (!passa(c)) return;
      const k = pontoDe(D.locais[c[1]]).k;
      if (!escPorPonto.has(k)) escPorPonto.set(k, new Set());
      escPorPonto.get(k).add(e);
    });
    $('#itinerario').innerHTML = pts.length ? pts.map((p, i) => {
      const ne = (escPorPonto.get(p.k) || new Set()).size;
      return `<li tabindex="0" data-f="${esc(p.filtro[0])}" data-v="${esc(p.filtro[1])}" title="Filtrar por ${esc(p.nome)}">
        <span class="n" style="background:${COR_ANO[p.recIni] || C.roxo}">${i + 1}</span>
        <span class="nome">${esc(p.nome)} <small>${p.sub ? esc(p.sub) + ' · ' : ''}${p.uf}</small></span>
        <span class="qtd">${fmt(p.n)}</span>
        <span class="per">${dataBR(p.ini)} a ${dataBR(p.fim)} · ${ne} escola${ne === 1 ? '' : 's'}/local${ne === 1 ? '' : 'is'}</span>
      </li>`;
    }).join('') : '<li class="vazio">Nenhum local no período selecionado.</li>';
  }

  // ------------------------------------------------------------------ evolução
  function evolucao(cels) {
    const meses = D.meses.slice(st.ini, st.fim + 1);
    const anos = [...new Set(cels.map((c) => c[3]))].sort();
    const g = graficos.gEvol;
    const porMesAno = new Map();
    cels.forEach((c) => { const k = `${c[0]}|${c[3]}`; porMesAno.set(k, (porMesAno.get(k) || 0) + c[4]); });
    const porMes = meses.map((_, j) => anos.reduce((a, r) => a + (porMesAno.get(`${st.ini + j}|${r}`) || 0), 0));
    const acum = []; porMes.reduce((a, v, i) => (acum[i] = a + v), 0);

    const eixoX = {
      type: 'category', data: meses.map(rotMes),
      axisTick: { show: false }, axisLine: { lineStyle: { color: C.eixo } },
      axisLabel: { color: C.tinta2, fontSize: 11, hideOverlap: true, fontFamily: FONTE },
    };
    const eixoY = {
      type: 'value', splitLine: { lineStyle: { color: C.grade } },
      axisLabel: { color: C.tinta2, fontSize: 11, formatter: (v) => fmt(v), fontFamily: FONTE },
    };
    const base = { animationDuration: 400, grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true }, xAxis: eixoX, yAxis: eixoY, textStyle: { fontFamily: FONTE } };

    if (st.evol === 'mensal') {
      g.setOption({
        ...base,
        tooltip: {
          ...tooltipBase, trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(87,56,232,.06)' } },
          formatter: (ps) => {
            const j = ps[0].dataIndex;
            const linhas = ps.filter((p) => p.value).map((p) => `${p.marker}${esc(p.seriesName)}: <strong>${fmt(p.value)}</strong>`);
            return `<strong>${rotMesLongo(meses[j])}</strong><br>${linhas.join('<br>') || 'Sem conclusões'}` +
              (linhas.length > 1 ? `<br>Total: <strong>${fmt(porMes[j])}</strong>` : '');
          },
        },
        series: anos.map((r) => ({
          name: `${D.recortes[r]} de execução`, type: 'bar', stack: 'total', barMaxWidth: 34,
          data: meses.map((_, j) => porMesAno.get(`${st.ini + j}|${r}`) || 0),
          itemStyle: { color: COR_ANO[r], borderRadius: [4, 4, 0, 0], borderColor: '#fff', borderWidth: 1 },
          emphasis: { focus: 'series' },
        })),
      }, true);
      $('#legEvol').innerHTML = anos.length > 1 ? anos.map((r) => `<span><i class="quad" style="background:${COR_ANO[r]}"></i>${esc(D.recortes[r])} de execução</span>`).join('') : '';
    } else {
      g.setOption({
        ...base,
        tooltip: {
          ...tooltipBase, trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: C.eixo } },
          formatter: (ps) => `<strong>Até ${rotMesLongo(meses[ps[0].dataIndex])}</strong><br>${fmt(ps[0].value)} certificados acumulados`,
        },
        series: [{
          name: 'Acumulado', type: 'line', data: acum, smooth: 0.2, symbol: 'circle', symbolSize: 6, showSymbol: false,
          lineStyle: { width: 2, color: C.roxo }, itemStyle: { color: C.roxo },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(87,56,232,.25)' }, { offset: 1, color: 'rgba(87,56,232,.02)' }]) },
          endLabel: { show: true, formatter: (p) => fmt(p.value), color: C.roxoEscuro, fontWeight: 800, fontFamily: FONTE },
        }],
        grid: { ...base.grid, right: 64 },
      }, true);
      $('#legEvol').innerHTML = '';
    }
    tabela('evol', ['Mês', ...anos.map((r) => D.recortes[r]), 'Total no mês', 'Acumulado'],
      meses.map((m, j) => [rotMesLongo(m), ...anos.map((r) => fmt(porMesAno.get(`${st.ini + j}|${r}`) || 0)), fmt(porMes[j]), fmt(acum[j])]));
  }

  // ------------------------------------------------------------------ onde
  function onde(cels, total) {
    // municípios (ou municípios + RAs)
    const pts = pontos(cels).sort((a, b) => b.n - a.n);
    $('#tMun').textContent = st.df === 'ra' ? 'Municípios e Regiões Administrativas do DF' : 'Municípios';
    $('#descMun').textContent = st.df === 'ra'
      ? 'Distrito Federal detalhado por Região Administrativa. Clique em uma barra para filtrar.'
      : 'Distrito Federal contado como Brasília. Clique em uma barra para filtrar.';
    const itensMun = pts.map((p) => ({
      nome: `${p.nome} (${p.uf})`, rot: `${p.nome} – ${p.uf}`, valor: p.n, filtro: p.filtro,
      dica: p.k.startsWith('DF|RA|') ? `${p.nome} – Região Administrativa do DF` : `${p.nome} – ${p.uf}`,
    }));
    barrasH('gMun', itensMun, { total, onClick: (it) => definir(...it.filtro) });
    tabela('mun', ['Local', 'Certificados', '%', 'Período'], pts.map((p) => [`${p.nome} – ${p.uf}`, fmt(p.n), pct(p.n, total), `${dataBR(p.ini)} a ${dataBR(p.fim)}`]));

    // estados
    const nomeUf = Object.fromEntries(D.locais.map((l) => [l.uf, l.estado]));
    const porUf = [...somaPor((c) => D.locais[c[1]].uf, cels).entries()].sort((a, b) => b[1] - a[1]);
    barrasH('gUf', porUf.map(([uf, v]) => ({ nome: nomeUf[uf], valor: v, uf })), { total, onClick: (it) => definir('uf', it.uf) });
    tabela('uf', ['Estado', 'Certificados', '%'], porUf.map(([uf, v]) => [nomeUf[uf], fmt(v), pct(v, total)]));

    // DF por RA
    const dfCels = cels.filter((c) => D.locais[c[1]].uf === 'DF');
    const totDf = dfCels.reduce((a, c) => a + c[4], 0);
    const codRa = Object.fromEntries(D.locais.filter((l) => l.uf === 'DF').map((l) => [l.ra, l.ra_codigo]));
    const bairros = {};
    D.locais.filter((l) => l.uf === 'DF' && l.bairro).forEach((l) => { (bairros[l.ra] = bairros[l.ra] || []).push(l.bairro); });
    const porRa = [...somaPor((c) => D.locais[c[1]].ra, dfCels).entries()].sort((a, b) => b[1] - a[1]);
    barrasH('gRa', porRa.map(([ra, v]) => ({
      nome: ra, valor: v, ra,
      dica: `${ra}${codRa[ra] ? ` (${codRa[ra]})` : ''}${bairros[ra] ? ` — inclui ${bairros[ra].join(', ')}` : ''}`,
    })), {
      total: totDf, vazio: 'Sem atendimento no DF para os filtros selecionados', onClick: (it) => definir('ra', it.ra),
      rotulo: (it, s) => `${fmt(it.valor)}  ${pct(it.valor, s)}`,
    });
    tabela('ra', ['Região Administrativa', 'Código', 'Certificados', '% do DF', 'Como aparece na base'],
      porRa.map(([ra, v]) => [ra, codRa[ra] || '—', fmt(v), pct(v, totDf), (bairros[ra] || [ra]).join(', ')]));

  }

  function regioes(cels, total) {
    const porReg = [...somaPor((c) => D.locais[c[1]].regiao, cels).entries()].sort((a, b) => b[1] - a[1]);
    barrasH('gRegiao', porReg.map(([r, v]) => ({ nome: r, valor: v })), { total, onClick: (it) => definir('regiao', it.nome) });
    tabela('regiao', ['Região', 'Certificados', '%'], porReg.map(([r, v]) => [r, fmt(v), pct(v, total)]));
  }

  // ------------------------------------------------------------------ cursos
  function cursos(cels, total) {
    const porCurso = [...somaPor((c) => c[2], cels).entries()].sort((a, b) => b[1] - a[1]);
    barrasH('gCurso', porCurso.map(([i, v]) => ({ nome: curto(D.cursos[i]), dica: D.cursos[i], valor: v, i })),
      { total, onClick: (it) => definir('curso', String(it.i)) });
    tabela('curso', ['Curso', 'Certificados', '%'], porCurso.map(([i, v]) => [D.cursos[i], fmt(v), pct(v, total)]));
  }

  // ------------------------------------------------------------------ perfil
  function perfil(mask, total) {
    const simples = (dim, id, chave, { ordinal = false, ordenar = false } = {}) => {
      let itens = demografia(dim, mask).filter((i) => i.valor > 0);
      if (ordenar) itens.sort((a, b) => (a.nome === NI || a.nome === PNR) - (b.nome === NI || b.nome === PNR) || b.valor - a.valor);
      const validos = itens.filter((i) => i.nome !== NI && i.nome !== PNR);
      itens.forEach((it) => {
        let base = C.roxo;
        if (ordinal) {
          const k = validos.indexOf(it);
          base = RAMPA_ORDINAL[Math.round((k / Math.max(1, validos.length - 1)) * (RAMPA_ORDINAL.length - 1))] || C.roxo;
        }
        it.cor = corDeCategoria(it.nome, base);
      });
      const soma = itens.reduce((a, b) => a + b.valor, 0);
      barrasH(id, itens, { total: soma });
      tabela(chave, ['Categoria', 'Certificados', '%'], itens.map((i) => [i.nome, fmt(i.valor), pct(i.valor, soma)]));
    };
    simples('sexo', 'gSexo', 'sexo', { ordenar: true });
    simples('faixa', 'gFaixa', 'faixa', { ordinal: true });
    simples('pcd', 'gPcd', 'pcd');
    simples('raca', 'gRaca', 'raca', { ordenar: true });
    simples('serie', 'gSerie', 'serie');
  }

  // ------------------------------------------------------------------ escolas
  function escolas(mask) {
    const m = new Map();
    D.escolas_celulas.forEach(([ci, e, n]) => { if (mask[ci]) m.set(e, (m.get(e) || 0) + n); });
    const linhas = [...m.entries()].sort((a, b) => b[1] - a[1]).map(([e, n]) => {
      const [li, nome] = D.escolas[e];
      const l = D.locais[li];
      return { nome, mun: l.uf === 'DF' ? `Brasília – ${l.ra}` : l.municipio, uf: l.uf, n };
    });
    escolas.linhas = linhas;
    $('#escQtd').textContent = `· ${fmt(linhas.length)}`;
    desenharEscolas();
  }
  function desenharEscolas() {
    const q = $('#buscaEscola').value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const ls = (escolas.linhas || []).filter((r) => !q || norm(`${r.nome} ${r.mun} ${r.uf}`).includes(q));
    $('#tabEscolas tbody').innerHTML = ls.length
      ? ls.map((r) => `<tr><td>${esc(r.nome)}</td><td>${esc(r.mun)}</td><td>${r.uf}</td><td class="num">${fmt(r.n)}</td></tr>`).join('')
      : '<tr><td colspan="4" class="vazio">Nenhuma escola encontrada.</td></tr>';
  }

  // ------------------------------------------------------------------ certificados
  // Sem data/certificados.json: uma linha por localidade + escola + curso (só contagens).
  // Com o arquivo (gerado só com DADOS_PESSOAIS=sim e repositório privado): lista nominal.
  const POR_PAGINA = 50;
  const tabCert = { linhas: [], pagina: 0, ord: 'local', dir: 1, nominal: null, carga: null, mask: null };
  const semAcento = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const localidade = (l) => (l.uf === 'DF' ? `${l.bairro || l.ra} – Brasília/DF` : `${l.municipio}/${l.uf}`);
  const LINKS_OK = /^https:\/\/(drive|docs)\.google\.com\//;
  const COLS_CERT = {
    agregado: [['local', 'Localidade'], ['escola', 'Escola'], ['curso', 'Curso'], ['ini', 'Conclusões'], ['n', 'Certificados', 'num']],
    nominal: [['local', 'Localidade'], ['escola', 'Escola'], ['nome', 'Nome'], ['curso', 'Curso'], ['data', 'Conclusão'], [null, 'Certificado']],
  };

  /** Carrega a lista nominal uma vez, se ela existir no site. */
  function carregarNominal() {
    if (tabCert.carga) return tabCert.carga;
    if (!(D.meta && D.meta.lista_nominal)) return (tabCert.carga = Promise.resolve());
    tabCert.carga = fetch('data/certificados.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { tabCert.nominal = j && Array.isArray(j.linhas) ? j.linhas : null; })
      .catch(() => { tabCert.nominal = null; });
    return tabCert.carga;
  }

  function certificados(mask) {
    tabCert.mask = mask;
    montarCertificados();
    if (!tabCert.carga) carregarNominal().then(() => { if (tabCert.nominal) montarCertificados(); });
  }

  function montarCertificados() {
    const mask = tabCert.mask;
    const nominal = !!tabCert.nominal;
    const infoLocal = (li) => {
      const l = D.locais[li];
      return { local: localidade(l), ra: l.uf === 'DF' && l.bairro && l.bairro !== l.ra ? `RA ${l.ra}` : '', estado: l.estado };
    };
    if (nominal) {
      tabCert.linhas = tabCert.nominal.filter((c) => passa(c)).map(([mes, li, cu, , e, dia, nome, link]) => {
        const { local, ra, estado } = infoLocal(li);
        const escola = D.escolas[e][1];
        const curso = D.cursos[cu];
        const [y, m] = D.meses[mes].split('-');
        return {
          local, ra, escola, curso, nome, n: 1,
          data: mes * 100 + dia, dataTxt: `${String(dia).padStart(2, '0')}/${m}/${y}`,
          link: LINKS_OK.test(link || '') ? link : '',
          busca: semAcento(`${nome} ${local} ${ra} ${estado} ${escola} ${curso}`),
        };
      });
    } else {
      const m = new Map();
      D.escolas_celulas.forEach(([ci, e, n]) => {
        if (!mask[ci]) return;
        const c = D.celulas[ci];
        const k = `${e}|${c[2]}`;
        const r = m.get(k);
        if (r) { r.n += n; r.ini = Math.min(r.ini, c[0]); r.fim = Math.max(r.fim, c[0]); }
        else m.set(k, { e, curso: c[2], n, ini: c[0], fim: c[0] });
      });
      tabCert.linhas = [...m.values()].map((r) => {
        const [li, escola] = D.escolas[r.e];
        const { local, ra, estado } = infoLocal(li);
        const curso = D.cursos[r.curso];
        return { ...r, local, ra, escola, curso, busca: semAcento(`${local} ${ra} ${estado} ${escola} ${curso}`) };
      });
    }
    // cabeçalho e textos conforme o modo
    const modo = nominal ? 'nominal' : 'agregado';
    const tab = $('#tabCert');
    if (tab.dataset.modo !== modo) {
      tab.dataset.modo = modo;
      tab.classList.toggle('tabela--nominal', nominal);
      $('#tabCert thead').innerHTML = `<tr><th scope="col" class="num col-n">#</th>${COLS_CERT[modo].map(([k, rot, cls]) => (k
        ? `<th scope="col" data-ord="${k}"${cls ? ` class="${cls}"` : ''}><button type="button" class="ordenar">${rot}</button></th>`
        : `<th scope="col">${rot}</th>`)).join('')}</tr>`;
      $('#certTitulo').textContent = nominal ? 'Lista de certificados' : 'Certificados por localidade, escola e curso';
      $('#certDesc').textContent = nominal
        ? 'Um certificado por linha, conforme o período e os filtros selecionados. Contém dados pessoais de estudantes, a maioria menores de idade: uso restrito, não compartilhe.'
        : 'Certificados por localidade, escola e curso, conforme o período e os filtros selecionados. Para proteger os estudantes (a maioria menores de idade), o painel não mostra nomes nem links dos certificados.';
      const busca = $('#buscaCert');
      const estreito = window.matchMedia('(max-width: 760px)').matches;
      busca.placeholder = nominal
        ? (estreito ? 'Buscar nome, escola ou curso' : 'Buscar nome, escola, localidade ou curso')
        : 'Buscar localidade, escola ou curso';
      busca.setAttribute('aria-label', nominal ? 'Buscar nome, escola, localidade ou curso' : busca.placeholder);
      if (!COLS_CERT[modo].some(([k]) => k === tabCert.ord)) { tabCert.ord = 'local'; tabCert.dir = 1; }
    }
    tabCert.pagina = 0;
    desenharCertificados();
  }

  function desenharCertificados() {
    const nominal = $('#tabCert').dataset.modo === 'nominal';
    const q = semAcento($('#buscaCert').value.trim());
    const { ord, dir } = tabCert;
    const cmpTexto = (a, b) => a.localeCompare(b, 'pt-BR');
    const linhas = tabCert.linhas.filter((r) => !q || r.busca.includes(q)).sort((a, b) => {
      let v = 0;
      if (ord === 'n' || ord === 'data') v = a[ord] - b[ord];
      else if (ord === 'ini') v = a.ini - b.ini || a.fim - b.fim;
      else v = cmpTexto(a[ord], b[ord]);
      return dir * v || cmpTexto(a.local, b.local) || cmpTexto(a.escola, b.escola) || cmpTexto(a.nome || a.curso, b.nome || b.curso);
    });
    const total = linhas.length;
    const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
    tabCert.pagina = Math.min(tabCert.pagina, paginas - 1);
    const ini = tabCert.pagina * POR_PAGINA;
    const pagina = linhas.slice(ini, ini + POR_PAGINA);
    const soma = linhas.reduce((a, r) => a + r.n, 0);
    $('#certQtd').textContent = !total ? '' : nominal ? `· ${fmt(total)} certificado${total === 1 ? "" : "s"}` : `· ${fmt(total)} linhas · ${fmt(soma)} certificados`;
    const periodo = (r) => (r.ini === r.fim ? rotMes(D.meses[r.ini]) : `${rotMes(D.meses[r.ini])} a ${rotMes(D.meses[r.fim])}`);
    const local = (r) => `<td class="local">${esc(r.local)}${r.ra ? `<small>${esc(r.ra)}</small>` : ''}</td>`;
    const ncol = COLS_CERT[nominal ? 'nominal' : 'agregado'].length + 1;
    $('#tabCert tbody').innerHTML = !pagina.length ? `<tr><td colspan="${ncol}" class="vazio">Nenhum certificado encontrado.</td></tr>`
      : pagina.map((r, i) => (nominal ? `<tr>
        <td class="num col-n">${fmt(ini + i + 1)}</td>${local(r)}
        <td class="escola">${esc(r.escola)}</td>
        <td class="nome">${esc(r.nome)}</td>
        <td>${esc(r.curso)}</td>
        <td class="per">${r.dataTxt}</td>
        <td class="lnk">${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">Abrir ↗</a>` : '<span class="cartao__desc">—</span>'}</td>
      </tr>` : `<tr>
        <td class="num col-n">${fmt(ini + i + 1)}</td>${local(r)}
        <td class="escola">${esc(r.escola)}</td>
        <td>${esc(r.curso)}</td>
        <td class="per">${periodo(r)}</td>
        <td class="num qtd">${fmt(r.n)}</td>
      </tr>`)).join('');
    $('#certPag').textContent = total ? `${fmt(ini + 1)} – ${fmt(ini + pagina.length)} de ${fmt(total)}` : '';
    $('#certAnt').disabled = tabCert.pagina === 0;
    $('#certProx').disabled = tabCert.pagina >= paginas - 1;
    $$('#tabCert th[data-ord]').forEach((th) => {
      if (th.dataset.ord === ord) th.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
    });
  }

  function ligarCertificados() {
    $('#buscaCert').addEventListener('input', () => { tabCert.pagina = 0; desenharCertificados(); });
    // o cabeçalho é recriado conforme o modo: um único ouvinte na tabela
    $('#tabCert').addEventListener('click', (e) => {
      const b = e.target.closest('.ordenar');
      if (!b) return;
      const o = b.closest('th').dataset.ord;
      // números e datas mais recentes primeiro; textos de A a Z
      if (tabCert.ord === o) tabCert.dir = -tabCert.dir;
      else { tabCert.ord = o; tabCert.dir = o === 'n' || o === 'data' ? -1 : 1; }
      tabCert.pagina = 0;
      desenharCertificados();
    });
    const irPara = (delta) => {
      tabCert.pagina += delta;
      desenharCertificados();
      // volta ao topo da tabela, logo abaixo da barra fixa de abas e filtros
      const barra = $('.filtros').getBoundingClientRect().bottom;
      const topo = $('#tabCert').closest('.cartao').getBoundingClientRect().top;
      if (topo < barra) window.scrollBy({ top: topo - barra - 12 });
    };
    $('#certAnt').addEventListener('click', () => irPara(-1));
    $('#certProx').addEventListener('click', () => irPara(1));
  }

  // ------------------------------------------------------------------ eventos
  /** Setas nas bordas da barra de abas quando nem todas cabem (celular). */
  function setasAbas() {
    const wrap = $('.abas');
    const box = $('.abas__inner');
    const atualizarSetas = () => {
      const max = box.scrollWidth - box.clientWidth;
      wrap.classList.toggle('rolavel', max > 4);
      wrap.classList.toggle('tem-esq', max > 4 && box.scrollLeft > 4);
      wrap.classList.toggle('tem-dir', max > 4 && box.scrollLeft < max - 4);
    };
    box.addEventListener('scroll', atualizarSetas, { passive: true });
    new ResizeObserver(atualizarSetas).observe(box);
    $$('.abas__seta').forEach((b) => b.addEventListener('click', () => {
      box.scrollBy({ left: +b.dataset.rolar * box.clientWidth * 0.6 });
    }));
    atualizarSetas();
    // na primeira visita, as abas "espiam" para o lado, mostrando que dá para deslizar
    let jaViu = false;
    try { jaViu = localStorage.getItem('abasDica') === '1'; localStorage.setItem('abasDica', '1'); } catch (e) { /* sem armazenamento */ }
    if (!jaViu && box.scrollWidth > box.clientWidth + 4 && box.scrollLeft === 0 &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTimeout(() => {
        if (box.scrollLeft !== 0) return;
        box.scrollTo({ left: 64 });
        setTimeout(() => box.scrollTo({ left: 0 }), 700);
      }, 900);
    }
  }

  function ligarEventos() {
    setasAbas();
    ligarCertificados();
    const painel = $('#painelFiltros');
    const abrir = (sim) => {
      painel.classList.toggle('aberto', sim);
      $('#veu').hidden = !sim;
      $('#abrirFiltros').setAttribute('aria-expanded', sim);
      document.body.style.overflow = sim ? 'hidden' : '';
    };
    $('#abrirFiltros').addEventListener('click', () => abrir(true));
    $('#fecharFiltros').addEventListener('click', () => abrir(false));
    $('#veu').addEventListener('click', () => abrir(false));
    $('#aplicarMobile').addEventListener('click', () => { abrir(false); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    $('#presets').addEventListener('click', (e) => {
      const b = e.target.closest('[data-preset]'); if (!b) return;
      aplicarPreset(b.dataset.preset); atualizar();
    });
    $('#fMesIni').addEventListener('change', (e) => { st.ini = +e.target.value; st.rec = ''; if (st.fim < st.ini) st.fim = st.ini; atualizar(); });
    $('#fMesFim').addEventListener('change', (e) => { st.fim = +e.target.value; st.rec = ''; if (st.ini > st.fim) st.ini = st.fim; atualizar(); });
    $('#fRegiao').addEventListener('change', (e) => definir('regiao', e.target.value));
    $('#fUf').addEventListener('change', (e) => definir('uf', e.target.value));
    $('#fMunicipio').addEventListener('change', (e) => definir('mun', e.target.value));
    $('#fRa').addEventListener('change', (e) => definir('ra', e.target.value));
    $('#fCurso').addEventListener('change', (e) => definir('curso', e.target.value));
    $('#limpar').addEventListener('click', () => { limparFiltros(); atualizar(); });

    $$('[data-df]').forEach((b) => b.addEventListener('click', () => {
      st.df = b.dataset.df;
      $$('[data-df]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      atualizar();
    }));
    $$('[data-evol]').forEach((b) => b.addEventListener('click', () => {
      st.evol = b.dataset.evol;
      $$('[data-evol]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      if (ctx) evolucao(ctx.cels);
    }));
    $$('[data-df]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.df === st.df));

    // abas: clique, setas, Home/End (padrão WAI-ARIA de abas)
    const tabs = $$('[role="tab"]');
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => trocarAba(t.dataset.aba));
      t.addEventListener('keydown', (e) => {
        let k = null;
        if (e.key === 'ArrowRight') k = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') k = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') k = 0;
        else if (e.key === 'End') k = tabs.length - 1;
        if (k == null) return;
        e.preventDefault();
        trocarAba(tabs[k].dataset.aba, { focarTab: true });
      });
    });
    $$('[data-ir]').forEach((b) => b.addEventListener('click', () => trocarAba(b.dataset.ir, { focarTab: true })));
    window.addEventListener('popstate', () => {
      pararAnimacao();
      limparFiltros();
      lerURL();
      $$('[data-df]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.df === st.df));
      mostrarAba(st.aba);
      atualizar();
    });

    $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => zoomMapa(b.dataset.zoom)));
    $('#play').addEventListener('click', animar);
    $('#linhaTempo').addEventListener('input', (e) => {
      if (!M) return;
      pararAnimacao();
      const alvo = +e.target.value - st.ini + 1;
      // transição curta e suave até o mês escolhido (saltos longos não passam de ~0,7 s)
      percorrer(alvo, Math.min(220, 700 / Math.max(1, Math.abs(alvo - M.pos))));
    });

    $('#itinerario').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-f]'); if (li) definir(li.dataset.f, li.dataset.v);
    });
    $('#itinerario').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const li = e.target.closest('li[data-f]'); if (li) { e.preventDefault(); definir(li.dataset.f, li.dataset.v); }
    });

    $$('.btn-tabela').forEach((b) => b.addEventListener('click', () => alternarTabela(b.dataset.alvo, b)));
    $('#buscaEscola').addEventListener('input', desenharEscolas);

    // redesenha só quando a largura muda (no celular a barra de endereço muda a altura ao rolar)
    let t; let larg = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === larg) return;
      larg = window.innerWidth;
      clearTimeout(t); t = setTimeout(() => { if (!animando) atualizar(); }, 250);
    });
  }
})();
