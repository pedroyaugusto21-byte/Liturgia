/* ======================================================================
   TEÚRGICA (aba 5) — sub-abas Hinário · Diário · Relatório   (INTERFACE)
   Dados e cálculo ficam em teurgica-dados.js (TeurgicaBase/TeurgicaData) e teurgica-relatorio-calc.js (TeurgicaRelCalc).
   window.Teurgica     = { activate, deactivate, info }
   window.TeurgicaData = { TAGS, PERIODOS, EXCLUSOES, resumirDia, carregarDia, listarPeriodo }   (definido em teurgica-dados.js)
   Dependências opcionais (falha segura): CalendariumStore, LiturgyKit, HINOS_ORFICOS.
   Único timer: o relógio do Diário (1 s) — só roda com a aba Teúrgica ativa,
   a sub-aba Diário visível e o documento visível.
   ====================================================================== */
(function () {
  'use strict';


  /* dados e cálculo do Relatório (teurgica-dados.js, teurgica-relatorio-calc.js) */
  const { safe, esc, TAGS, PERIODOS, EXCLUSOES, PER_INFO, TEXTO_MAX, CHAVE_ABA, dataLocal, diaAtual, horaLocal, horasDecimais, dataValida, dataExtenso, fmtBR, novoId, store, carregarDia, listarPeriodo, listarLogs } = window.TeurgicaBase;
  const { planetasDaSemana, domingoDe, somaDias, anoOk, dataDeStr, ddmm, rotuloSemana, semanaDe, semanaDeData, semanaVizinha, linhaLog, ehPreceLog, precesAtivas, ultimoSalvamento, infoDia, pol, n2, setor, discoLua, mesDe, refDeData, refVizinha, estadoMes } = window.TeurgicaRelCalc;


  /* ====================================================================
     ÍCONES (SVG 24×24, traço fino como o da lira)
     ==================================================================== */
  const SVG_A = '<svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">';
  const LYRE = '<path d="M7 5.2h10"/><path d="M7 5.2Q4.4 9.6 8 15"/><path d="M17 5.2Q19.6 9.6 16 15"/><path d="M8 15a4 2.9 0 0 0 8 0"/><path d="M8.8 6.2v10.54"/><path d="M10.4 6.2v11.46"/><path d="M12 6.2v11.7"/><path d="M13.6 6.2v11.46"/><path d="M15.2 6.2v10.54"/>';
  const ICON_HINARIO = SVG_A +
    '<g transform="translate(0 3.4)">' + LYRE + '</g>' +
    '<g transform="translate(0 .3)"><circle cx="12" cy="4.1" r="1.3"/><path d="M12 1.8L12 0.8 M13.63 2.47L14.33 1.77 M14.3 4.1L15.3 4.1 M13.63 5.73L14.33 6.43 M12 6.4L12 7.4 M10.37 5.73L9.67 6.43 M9.7 4.1L8.7 4.1 M10.37 2.47L9.67 1.77"/></g></svg>';
  const ICON_DIARIO = SVG_A +
    '<path d="M2.5 14C5.5 9.6 8.8 8.6 12 8.6s6.5 1 9.5 5.4c-3 4.4-6.3 5.4-9.5 5.4S5.5 18.4 2.5 14z"/>' +
    '<circle cx="12" cy="14" r="3.2"/><circle cx="12" cy="14" r=".8"/>' +
    '<path d="M12 6.9V3.6 M7.2 8.3L5.6 5.6 M16.8 8.3L18.4 5.6 M3.9 11.3L1.7 9.5 M20.1 11.3L22.3 9.5"/></svg>';
  const ICON_RELATORIO = SVG_A +
    '<path d="M12 3 L15.9 20.11 L4.96 6.39 L20.77 14 L3.23 14 L19.04 6.39 L8.1 20.11 Z"/></svg>';

  /* ====================================================================
     ESTADO E ESQUELETO
     ==================================================================== */
  const view = document.getElementById('teurgicaView');
  const SUBS = [
    { id: 'hinario', nome: 'Hinário', icone: ICON_HINARIO },
    { id: 'diario', nome: 'Diário', icone: ICON_DIARIO },
    { id: 'relatorio', nome: 'Relatório', icone: ICON_RELATORIO },
  ];
  let construido = false, ativa = false, sub = null, timer = null;
  let hinarioPronto = false, diarioPronto = false;
  let relPronto = false, relSujo = false;                /* Relatório (5.3): construído sob demanda; sujo = há dados novos */
  const el = {};            /* referências do DOM */

  function lerSessao() { try { const v = window.sessionStorage.getItem(CHAVE_ABA); return SUBS.some((s) => s.id === v) ? v : null; } catch (e) { return null; } }
  function gravarSessao(v) { try { window.sessionStorage.setItem(CHAVE_ABA, v); } catch (e) { /* ignora */ } }

  function construir() {
    if (construido || !view) return;
    construido = true;
    const wrap = view.querySelector('.teu-wrap') || view;
    const tabs = SUBS.map((s) =>
      '<button type="button" class="teu-tab" role="tab" id="teuTab-' + s.id + '" aria-controls="teuPanel-' + s.id + '" aria-selected="false" tabindex="-1" aria-label="' + s.nome + '" title="' + s.nome + '">' +
      s.icone + '<span class="teu-tab-nome" aria-hidden="true">' + s.nome + '</span></button>').join('');
    const paineis = SUBS.map((s) =>
      '<div class="teu-panel" role="tabpanel" id="teuPanel-' + s.id + '" aria-labelledby="teuTab-' + s.id + '" hidden></div>').join('');
    wrap.insertAdjacentHTML('beforeend',
      '<p class="teu-lede">Hinário órfico, diário do dia e relatório da prática.</p>' +
      '<div class="teu-tabs" role="tablist" aria-label="Seções da Teúrgica">' + tabs + '</div>' + paineis);
    el.tablist = wrap.querySelector('.teu-tabs');
    SUBS.forEach((s) => { el['tab_' + s.id] = document.getElementById('teuTab-' + s.id); el['panel_' + s.id] = document.getElementById('teuPanel-' + s.id); });

    el.tablist.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.teu-tab'); if (b) selecionar(b.id.slice(7), true); });
    el.tablist.addEventListener('keydown', (e) => {
      const i = SUBS.findIndex((s) => s.id === sub);
      let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % SUBS.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + SUBS.length) % SUBS.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = SUBS.length - 1;
      if (j < 0) return;
      e.preventDefault();
      selecionar(SUBS[j].id, true);
    });
    document.addEventListener('visibilitychange', ajustarRelogio);
    safe(() => { if (window.ContaNuvem) window.ContaNuvem.montar(wrap); });   /* cartão de conta (etapa 4); sem ele, a aba é a mesma de antes */
  }

  /* troca de sub-aba (painéis + roving tabindex + aria-selected) */
  function selecionar(id, foco) {
    if (!construido || !SUBS.some((s) => s.id === id)) id = 'hinario';
    sub = id; gravarSessao(id);
    SUBS.forEach((s) => {
      const on = s.id === id, t = el['tab_' + s.id], p = el['panel_' + s.id];
      t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      p.hidden = !on;
    });
    if (foco) safe(() => el['tab_' + id].focus());
    if (id === 'hinario' && !hinarioPronto) { hinarioPronto = true; safe(montarHinario); }
    if (id === 'diario') safe(mostrarDiario);
    if (id === 'relatorio') safe(mostrarRelatorio);
    ajustarRelogio();
  }

  /* ====================================================================
     5.1 HINÁRIO — <details> com texto em renderização preguiçosa
     ==================================================================== */
  function montarHinario() {
    const painel = el.panel_hinario;
    const dados = safe(() => (typeof HINOS_ORFICOS !== 'undefined' ? HINOS_ORFICOS : null), null);
    const lista = Array.isArray(dados) ? dados.filter((h) => h && typeof h === 'object' && typeof h.texto === 'string' && h.texto.length) : [];
    if (!lista.length) { painel.innerHTML = '<p class="teu-vazio">Hinário indisponível</p>'; return; }
    const box = document.createElement('div');
    box.className = 'teu-hinos';
    lista.forEach((h) => {
      const d = document.createElement('details');
      d.className = 'teu-hino';
      const s = document.createElement('summary');
      s.className = 'teu-hino-h';
      const chev = document.createElement('span'); chev.className = 'teu-chev'; chev.setAttribute('aria-hidden', 'true');
      const t = document.createElement('span'); t.className = 'teu-hino-t';
      t.textContent = (typeof h.rotulo === 'string' && h.rotulo ? h.rotulo : 'Hino ' + (h.n !== undefined && h.n !== null ? h.n : '')) + ' — ' + (h.deus || '');
      s.appendChild(chev); s.appendChild(t);
      if (h.incenso) { s.appendChild(document.createTextNode(' ')); const i = document.createElement('span'); i.className = 'teu-hino-i'; i.textContent = 'Incenso: ' + h.incenso; s.appendChild(i); }
      d.appendChild(s);
      d.addEventListener('toggle', () => {                       /* o texto só entra no DOM ao abrir */
        if (d.open && !d.querySelector('.teu-hino-texto')) {
          const p = document.createElement('div'); p.className = 'teu-hino-texto'; p.textContent = h.texto; d.appendChild(p);
        }
      });
      box.appendChild(d);
    });
    painel.appendChild(box);
  }

  /* ====================================================================
     5.2 DIÁRIO
     ==================================================================== */
  const PREC_NOME = { amanhecer: 'ao amanhecer', entardecer: 'ao entardecer', noite: 'à noite' };
  let precesDia = {}, ocupadoPrece = false;
  let marcasDia = [], dataSel = '', seguirHoje = true, sujo = false, ocupado = false, tokenCarga = 0, ultimaDataExt = '';

  function montarDiario() {
    const grupos = PERIODOS.map((p) =>
      '<div class="teu-clima-grupo" role="group" aria-label="' + PER_INFO[p].rotulo + '">' +
        '<button type="button" class="teu-per-sym teu-per-btn" data-prece="' + p + '" aria-pressed="false" aria-label="Prece ou ato votivo ' + PREC_NOME[p] + '">' + PER_INFO[p].sym + '</button>' +
        '<div class="teu-chips">' + TAGS.map((t) => '<button type="button" class="teu-chip" data-per="' + p + '" data-tag="' + t + '" aria-pressed="false">' + t + '</button>').join('') + '</div>' +
      '</div>').join('');
    el.panel_diario.innerHTML =
      '<div class="teu-diario-topo">' +
        '<div class="teu-dial" id="teuDial"></div>' +
        '<div class="teu-stamp">' +
          '<b class="teu-hora" id="teuHora" role="timer" aria-live="off">--:--:--</b>' +
          '<span class="teu-dataext" id="teuDataExt"></span>' +
          '<div class="teu-data-sel"><label for="teuData">Dia registrado</label><input type="date" id="teuData"></div>' +
        '</div>' +
      '</div>' +
      '<div class="teu-diario-corpo">' +
        '<div class="teu-diario-esq">' +
          '<label class="teu-lab" for="teuTexto">Como foi o seu dia?</label>' +
          '<textarea id="teuTexto" maxlength="' + TEXTO_MAX + '" rows="12"></textarea>' +
          '<button type="button" class="teu-phi" id="teuPhi" aria-expanded="false" aria-controls="teuVersos" aria-label="Versos Áureos de Pitágoras" title="Versos Áureos de Pitágoras"><span aria-hidden="true">Φ</span></button>' +
          '<section class="teu-versos" id="teuVersos" aria-labelledby="teuVersosH" hidden><h2 class="teu-versos-h" id="teuVersosH">Versos Áureos de Pitágoras</h2><ol class="teu-versos-lista" id="teuVersosLista"></ol></section>' +
          '<div class="teu-acoes"><button type="button" class="teu-btn teu-btn-ok" id="teuSalvar">Salvar</button>' +
          '<button type="button" class="teu-btn teu-btn-phot" id="teuPhot" aria-pressed="false">Photagogia</button>' +
          '<p class="teu-estado" id="teuEstado" aria-live="polite" aria-atomic="true"></p></div>' +
        '</div>' +
        '<div class="teu-clima" role="group" aria-labelledby="teuClimaTit"><h2 class="teu-clima-h" id="teuClimaTit">Clima</h2>' + grupos + '</div>' +
      '</div>' +
      '<section class="teu-salvos" aria-labelledby="teuSalvosH"><h2 id="teuSalvosH">Salvamentos deste dia</h2><ul id="teuSalvos"></ul></section>' +
      '<div class="teu-copia" role="group" aria-label="Cópia dos dados">' +
        '<button type="button" class="teu-btn teu-btn-disc" id="teuExportar">Exportar cópia</button>' +
        '<button type="button" class="teu-btn teu-btn-disc" id="teuImportar">Importar cópia</button>' +
        '<input type="file" id="teuArquivo" accept="application/json,.json" hidden>' +
        '<p class="teu-estado" id="teuCopiaEstado" aria-live="polite" aria-atomic="true"></p>' +
      '</div>';
    ['teuPhi', 'teuVersos', 'teuVersosLista', 'teuDial', 'teuHora', 'teuDataExt', 'teuData', 'teuTexto', 'teuSalvar', 'teuPhot', 'teuEstado', 'teuSalvos', 'teuExportar', 'teuImportar', 'teuArquivo', 'teuCopiaEstado']
      .forEach((id) => { el[id] = document.getElementById(id); });

    el.teuTexto.addEventListener('input', () => { sujo = true; });
    el.teuPhi.addEventListener('click', alternarVersos);
    el.panel_diario.querySelectorAll('.teu-chip').forEach((b) => b.addEventListener('click', () => alternarChip(b)));
    el.panel_diario.querySelectorAll('.teu-per-btn').forEach((b) => b.addEventListener('click', () => alternarPrece(b.dataset.prece)));
    el.teuSalvar.addEventListener('click', salvar);
    el.teuPhot.addEventListener('click', () => { definirPhot(el.teuPhot.getAttribute('aria-pressed') !== 'true'); sujo = true; });
    el.teuData.addEventListener('change', trocarData);
    el.teuExportar.addEventListener('click', exportar);
    el.teuImportar.addEventListener('click', () => el.teuArquivo.click());
    el.teuArquivo.addEventListener('change', importar);
  }

  /* Photagogia: começa desativada; ativa, marca o dia como "Feito" (gravado junto com o Salvar).
     Dia que termina sem ela ativa aparece como "Não-feito" no relatório, sem nenhuma ação. */
  function definirPhot(on) {
    el.teuPhot.setAttribute('aria-pressed', on ? 'true' : 'false');
    el.teuPhot.textContent = on ? 'Photagogia · Feito' : 'Photagogia';
  }

  /* Φ: mostra/oculta os Versos Áureos (texto entra no DOM só na primeira abertura) */
  function alternarVersos() {
    const abrir = el.teuVersos.hidden;
    if (abrir && !el.teuVersosLista.childNodes.length) {
      const dados = safe(() => (typeof VERSOS_AUREOS !== 'undefined' ? VERSOS_AUREOS : null), null);
      const lista = Array.isArray(dados) ? dados.filter((v) => typeof v === 'string' && v.length) : [];
      if (!lista.length) { const p = document.createElement('p'); p.className = 'teu-vazio'; p.textContent = 'Versos indisponíveis'; el.teuVersosLista.appendChild(p); }
      else lista.forEach((v) => { const li = document.createElement('li'); li.textContent = v; el.teuVersosLista.appendChild(li); });
    }
    el.teuVersos.hidden = !abrir;
    el.teuPhi.setAttribute('aria-expanded', abrir ? 'true' : 'false');
  }

  const confirmar = (msg) => safe(() => window.confirm(msg) === true, false);
  function estado(msg, erro) { el.teuEstado.textContent = msg ? (erro ? '⚠ ' : '') + msg : ''; el.teuEstado.classList.toggle('teu-erro', !!(msg && erro)); }
  function estadoCopia(msg, erro) { el.teuCopiaEstado.textContent = msg ? (erro ? '⚠ ' : '') + msg : ''; el.teuCopiaEstado.classList.toggle('teu-erro', !!(msg && erro)); }

  function alternarChip(b) {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    const oposto = EXCLUSOES[b.dataset.tag];
    if (on && oposto) {                       /* exclusão mútua dentro do MESMO período */
      const o = el.panel_diario.querySelector('.teu-chip[data-per="' + b.dataset.per + '"][data-tag="' + oposto + '"]');
      if (o) o.setAttribute('aria-pressed', 'false');
    }
    sujo = true;
  }
  function lerClima() {
    const c = { amanhecer: [], entardecer: [], noite: [] };
    el.panel_diario.querySelectorAll('.teu-chip[aria-pressed="true"]').forEach((b) => { if (c[b.dataset.per]) c[b.dataset.per].push(b.dataset.tag); });
    return c;
  }
  function aplicarClima(c) {
    el.panel_diario.querySelectorAll('.teu-chip').forEach((b) => {
      const arr = c && Array.isArray(c[b.dataset.per]) ? c[b.dataset.per] : [];
      b.setAttribute('aria-pressed', arr.indexOf(b.dataset.tag) >= 0 ? 'true' : 'false');
    });
  }

  /* lista de horários de salvamento do dia (diario_log), em ordem */
  async function atualizarSalvos() {
    const S = store();
    let itens = [];
    if (S) {
      try { itens = (await S.getAll('diario_log') || []).filter((l) => l && l.data === dataSel && typeof l.hora === 'string').sort((a, b) => (a.salvoEm < b.salvoEm ? -1 : a.salvoEm > b.salvoEm ? 1 : 0)); } catch (e) { itens = []; }
    }
    precesDia = precesAtivas(itens);
    /* linhas douradas do mostrador: uma por salvamento; cada prece/ato votivo marcado traz o símbolo do horário na ponta */
    marcasDia = itens.filter((l) => !ehPreceLog(l)).map((l) => linhaLog(l).horas).filter((h) => h !== null)
      .concat(PERIODOS.filter((p) => precesDia[p]).map((p) => ({ h: precesDia[p].horas, sym: PER_INFO[p].sym })));
    aplicarPreces();
    safe(tick);
    el.teuSalvos.innerHTML = itens.length
      ? itens.map((l) => {
        const L = linhaLog(l);
        if (L.prece) {
          const desf = L.acao === 'prece-desfeita', sym = L.periodo ? PER_INFO[L.periodo].sym : '';
          return '<li><span class="teu-salvo-h">' + esc(l.hora) + '</span> <span class="teu-salvo-a teu-salvo-prece' + (desf ? ' teu-salvo-desfeita' : '') + '"><span class="teu-salvo-sym" aria-hidden="true">' + esc(sym) + '</span> ' + (desf ? 'prece desfeita' : 'prece') + '</span></li>';
        }
        return '<li><span class="teu-salvo-h">' + esc(l.hora) + '</span> <span class="teu-salvo-a">' + esc(l.acao === 'criou' || l.acao === 'atualizou' ? l.acao : '—') + '</span></li>';
      }).join('')
      : '<li class="teu-salvo-vazio">Nenhum salvamento ou prece neste dia.</li>';
  }

  /* Símbolo do horário (🜢 🜬 ✧) = prece/ato votivo: um clique marca (verde, como a Photagogia) e grava no log a hora exata;
     outro clique desfaz. Só vale para o dia de hoje (a hora gravada é a de agora). O estado vem sempre do log (diario_log). */
  function aplicarPreces() {
    const hoje = dataSel === diaAtual();
    el.panel_diario.querySelectorAll('.teu-per-btn').forEach((b) => {
      const p = b.dataset.prece, a = precesDia[p];
      b.setAttribute('aria-pressed', a ? 'true' : 'false');
      b.setAttribute('aria-disabled', hoje ? 'false' : 'true');
      b.title = a ? 'Prece ' + PREC_NOME[p] + ' registrada às ' + a.hora + (hoje ? ' · clique para desfazer' : '')
        : hoje ? 'Marcar prece ou ato votivo ' + PREC_NOME[p] + ' (grava a hora agora)' : 'Só é possível marcar no dia de hoje';
    });
  }
  async function alternarPrece(p) {
    if (PERIODOS.indexOf(p) < 0 || ocupadoPrece) return;
    if (dataSel !== diaAtual()) { estado('A prece só pode ser marcada no dia de hoje.', true); return; }
    const S = store();
    if (!S) { estado('Armazenamento indisponível neste navegador.', true); return; }
    ocupadoPrece = true;
    try {
      const agora = new Date(), desfazer = !!precesDia[p];
      const r = await S.add('diario_log', { data: dataSel, salvoEm: agora.toISOString(), hora: horaLocal(agora), horas: Math.round(horasDecimais(agora) * 1e5) / 1e5, acao: desfazer ? 'prece-desfeita' : 'prece', periodo: p });
      if (r === null) throw new Error('add');
      relSujo = true;
      estado(desfazer ? 'Prece ' + PREC_NOME[p] + ' desfeita.' : 'Prece ' + PREC_NOME[p] + ' registrada às ' + horaLocal(agora), false);
      await atualizarSalvos();
    } catch (e) {
      estado('Não foi possível registrar a prece. Tente novamente.', true);
    } finally { ocupadoPrece = false; }
  }

  async function carregarNoForm(anunciar) {
    const meu = ++tokenCarga, data = dataSel;
    const r = await carregarDia(data);
    if (meu !== tokenCarga) return;
    el.teuTexto.value = r ? r.texto : '';
    aplicarClima(r ? r.clima : null);
    definirPhot(!!(r && r.photagogia));
    sujo = false;
    await atualizarSalvos();
    if (meu !== tokenCarga) return;
    estado(anunciar ? (r ? 'Registro de ' + fmtBR(data) + ' carregado.' : 'Novo registro para ' + fmtBR(data) + '.') : '', false);
  }

  function trocarData() {
    const hoje = diaAtual();
    let v = el.teuData.value;
    if (!dataValida(v)) { el.teuData.value = dataSel; return; }
    if (v > hoje) v = hoje;
    if (v === dataSel) { el.teuData.value = v; return; }
    if (sujo && !confirmar('Descartar as alterações não salvas deste dia?')) { el.teuData.value = dataSel; return; }
    dataSel = v; seguirHoje = v === hoje; el.teuData.value = v;
    carregarNoForm(true);
  }

  async function salvar() {
    if (ocupado) return;
    const texto = el.teuTexto.value.slice(0, TEXTO_MAX).trim();
    const clima = lerClima();
    const phot = el.teuPhot.getAttribute('aria-pressed') === 'true';
    if (!texto && !phot && !PERIODOS.some((p) => clima[p].length)) { estado('Escreva algo, marque o clima ou a Photagogia antes de salvar.', true); el.teuTexto.focus(); return; }
    const S = store();
    if (!S) { estado('Armazenamento indisponível neste navegador.', true); return; }
    ocupado = true;
    try {
      const data = dataSel;
      const existente = await carregarDia(data);
      const agora = new Date(), iso = agora.toISOString();
      const reg = { data, id: (existente && existente.id) || novoId(), texto, clima, photagogia: phot, criadoEm: (existente && existente.criadoEm) || iso, salvoEm: iso };
      if ((await S.put('diario', reg)) === null) throw new Error('put');
      await S.add('diario_log', { data, salvoEm: iso, hora: horaLocal(agora), horas: Math.round(horasDecimais(agora) * 1e5) / 1e5, acao: existente ? 'atualizou' : 'criou' });
      sujo = false;
      relSujo = true;                                   /* o relatório se redesenha na próxima vez que for aberto */
      estado('Salvo às ' + horaLocal(agora), false);
      await atualizarSalvos();
    } catch (e) {
      estado('Não foi possível salvar. Tente novamente.', true);
    } finally { ocupado = false; }
  }

  /* ---------- cópia de segurança ---------- */
  async function exportar() {
    const S = store();
    if (!S) { estadoCopia('Armazenamento indisponível neste navegador.', true); return; }
    try {
      const dados = await S.exportAll();
      const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'calendarium-copia-' + dataLocal() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => safe(() => URL.revokeObjectURL(url)), 4000);
      estadoCopia('Cópia exportada.', false);
    } catch (e) { estadoCopia('Não foi possível exportar a cópia.', true); }
  }
  async function importar() {
    const f = el.teuArquivo.files && el.teuArquivo.files[0];
    el.teuArquivo.value = '';
    if (!f) return;
    const S = store();
    if (!S) { estadoCopia('Armazenamento indisponível neste navegador.', true); return; }
    if (f.size > 5 * 1024 * 1024) { estadoCopia('Arquivo grande demais (máximo 5 MB).', true); return; }
    if (!confirmar('Importar esta cópia? Os dados serão mesclados aos atuais; dias e festas com a mesma chave serão substituídos.')) { estadoCopia('Importação cancelada.', false); return; }
    try {
      const texto = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('leitura')); r.readAsText(f); });
      const r = await S.importAll(texto);
      if (!r || !r.ok) { estadoCopia((r && r.erro) || 'Arquivo não reconhecido.', true); return; }
      const im = r.importados || {};
      relSujo = true;
      estadoCopia('Cópia importada: ' + (im.diario || 0) + ' dia(s), ' + (im.diario_log || 0) + ' salvamento(s), ' + (im.festas || 0) + ' festa(s).' + (im.festas ? ' Recarregue a página para ver as festas.' : ''), false);
      if (!sujo) carregarNoForm(false); else atualizarSalvos();
    } catch (e) { estadoCopia('Não foi possível importar a cópia.', true); }
  }

  /* ---------- mostrador e carimbo (único timer) ---------- */
  function tick() {
    safe(() => {
      const agora = new Date();
      el.teuHora.textContent = horaLocal(agora);
      const hojeD = diaAtual(agora), ext = dataExtenso(new Date(+hojeD.slice(0, 4), +hojeD.slice(5, 7) - 1, +hojeD.slice(8, 10), 12));
      if (ext !== ultimaDataExt) {
        ultimaDataExt = ext; el.teuDataExt.textContent = ext;
        const hoje = hojeD;
        el.teuData.max = hoje;                                   /* virou o dia com a aba aberta */
        if (seguirHoje && dataSel !== hoje && !sujo) { dataSel = hoje; el.teuData.value = hoje; carregarNoForm(false); }
      }
      el.teuDial.innerHTML = safe(() => window.LiturgyKit.dialSVG(horasDecimais(agora), { id: 'teu-dia', marcas: marcasDia, luzDe: dataSel ? new Date(dataSel + 'T12:00:00').getTime() : agora.getTime() }), '') || '<p class="teu-vazio">Mostrador indisponível</p>';
    });
  }
  const deveRodar = () => ativa && sub === 'diario' && !document.hidden;
  function ajustarRelogio() {
    const quer = deveRodar();
    if (quer && !timer) { tick(); timer = setInterval(tick, 1000); }
    else if (!quer && timer) { clearInterval(timer); timer = null; }
  }

  function mostrarDiario() {
    if (!diarioPronto) {
      diarioPronto = true;
      montarDiario();
      dataSel = diaAtual(); seguirHoje = true;
      el.teuData.max = dataSel; el.teuData.value = dataSel;
      carregarNoForm(false);
    } else {
      const hoje = diaAtual();
      el.teuData.max = hoje;
      if (seguirHoje && dataSel !== hoje && !sujo) { dataSel = hoje; el.teuData.value = hoje; carregarNoForm(false); }
    }
  }

  /* ====================================================================
     5.3 RELATÓRIO — Semanal e Mensal
     Sem timers: só redesenha ao navegar, ao trocar de tipo ou quando um diário foi salvo/importado.
     Datas sempre CIVIS e LOCAIS (chave 'AAAA-MM-DD').
     ==================================================================== */
  /* true: hoje, ainda sem diário, já aparece em vermelho (o dia pode ser escrito até o fim); false: hoje fica neutro até salvar */
  const COR_OK = '#7AC97A', COR_NO = '#E05555', COR_OURO = '#f3d08a';
  const mk = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
  let relModo = 'semanal', relSem = null, relMes = null, relToken = 0, relFoco = null, relArmado = null, relToque = 0;
  const relAbertos = new Set();                            /* dias (AAAA-MM-DD) abertos na visão semanal: sobrevive aos redesenhos */
  const rel = {};                                          /* referências do DOM */

  const PHOT_ROTULO = { feito: 'Feito', nao: 'Não-feito', aberto: 'em aberto' };

  /* ---------- visão semanal ---------- */
  function montarDetalhe(det, s, reg, logsDia) {
    if (det.querySelector('.teu-det, .teu-det-sem')) return;
    if (!reg) { const pr = precesAtivas(logsDia), ps = PERIODOS.filter((p) => pr[p]); if (ps.length) det.appendChild(mk('p', 'teu-det-phot teu-det-phot-feito', 'Preces: ' + ps.map((p) => PER_INFO[p].sym + ' ' + pr[p].hora).join(' · '))); det.appendChild(mk('p', 'teu-det-sem', s > diaAtual() ? 'Este dia ainda não chegou.' : 'Sem registro neste dia.' + (s < diaAtual() ? ' Photagogia: Não-feito.' : ''))); return; }
    const box = mk('div', 'teu-det');
    const esq = mk('div', 'teu-det-esq');
    const ult = ultimoSalvamento(reg, logsDia);
    if (ult && ult.horas !== null) {
      const dial = mk('div', 'teu-dial teu-dial-rel');
      const svg = safe(() => window.LiturgyKit.dialSVG(ult.horas, { id: 'teu-rel-' + s, luzDe: new Date(s + 'T12:00:00').getTime(), marcas: logsDia.filter((l) => !ehPreceLog(l)).map((l) => linhaLog(l).horas).filter((h) => h !== null).concat(PERIODOS.filter((p) => precesAtivas(logsDia)[p]).map((p) => ({ h: precesAtivas(logsDia)[p].horas, sym: PER_INFO[p].sym }))) }), '');
      if (svg) dial.innerHTML = svg; else dial.textContent = 'Mostrador indisponível';
      esq.appendChild(dial);
      esq.appendChild(mk('p', 'teu-det-hora', 'Anotado às ' + ult.hora));
    } else esq.appendChild(mk('p', 'teu-det-hora', 'Hora do salvamento não registrada.'));
    box.appendChild(esq);

    const dir = mk('div', 'teu-det-dir');
    dir.appendChild(mk('p', 'teu-det-texto' + (reg.texto ? '' : ' teu-det-sem-texto'), reg.texto ? reg.texto : (PERIODOS.some((p) => reg.clima[p].length) ? 'Sem texto: só o clima foi registrado.' : 'Sem texto nem clima: só a Photagogia foi registrada.')));
    const fs = reg.photagogia ? 'feito' : (s < diaAtual() ? 'nao' : 'aberto');
    dir.appendChild(mk('p', 'teu-det-phot teu-det-phot-' + fs, 'Photagogia: ' + PHOT_ROTULO[fs]));
    const clima = mk('div', 'teu-det-clima');
    PERIODOS.forEach((p) => {
      const gp = mk('div', 'teu-det-per'); gp.setAttribute('role', 'group'); gp.setAttribute('aria-label', PER_INFO[p].rotulo);
      const sy = mk('span', 'teu-per-sym' + (precesAtivas(logsDia)[p] ? ' teu-per-prece' : ''), PER_INFO[p].sym); sy.setAttribute('aria-hidden', 'true'); if (precesAtivas(logsDia)[p]) sy.title = 'Prece ' + PREC_NOME[p] + ' às ' + precesAtivas(logsDia)[p].hora; gp.appendChild(sy);
      const chips = mk('span', 'teu-chips');
      if (reg.clima[p].length) reg.clima[p].forEach((t) => chips.appendChild(mk('span', 'teu-tag', t)));
      else chips.appendChild(mk('span', 'teu-nada', 'não registrado'));
      gp.appendChild(chips); clima.appendChild(gp);
    });
    dir.appendChild(clima);
    dir.appendChild(mk('h3', 'teu-det-h', 'Salvamentos'));
    const ul = mk('ul', 'teu-det-log');
    if (logsDia.length) {
      logsDia.forEach((l) => {
        const L = linhaLog(l), li = mk('li');
        li.appendChild(mk('span', 'teu-salvo-h', L.hora)); li.appendChild(document.createTextNode(' '));
        li.appendChild(mk('span', 'teu-salvo-a' + (L.prece ? ' teu-salvo-prece' + (L.acao === 'prece-desfeita' ? ' teu-salvo-desfeita' : '') : ''), L.prece ? (L.periodo ? PER_INFO[L.periodo].sym + ' ' : '') + (L.acao === 'prece-desfeita' ? 'prece desfeita' : 'prece') : L.acao));
        ul.appendChild(li);
      });
    } else ul.appendChild(mk('li', 'teu-salvo-vazio', 'Nenhum salvamento registrado.'));
    dir.appendChild(ul);
    box.appendChild(dir);
    det.appendChild(box);
  }

  /* Festas sazonais (as 8 festas do ano litúrgico) por dia civil: { 'AAAA-MM-DD': { nome, rotulo, icone } } para os dias pedidos.
     Vêm do mesmo LiturgyKit.anoLiturgico da roda; o ano litúrgico atravessa o ano civil, então olha o ano anterior, o do período e o seguinte. */
  const cacheFestas = new Map();
  function festasPorDia(dias) {
    const K = window.LiturgyKit, out = {};
    if (!K || typeof K.anoLiturgico !== 'function' || !dias.length) return out;
    const set = new Set(dias), y0 = +dias[0].slice(0, 4), y1 = +dias[dias.length - 1].slice(0, 4), h = safe(() => K.hemisferio(), 'sul');
    for (let y = y0 - 1; y <= y1 + 1; y++) {
      const ch = y + '|' + h;
      if (!cacheFestas.has(ch)) { const a = safe(() => K.anoLiturgico(y), null); cacheFestas.set(ch, a && Array.isArray(a.festas) ? a.festas : []); }
      cacheFestas.get(ch).forEach((f) => { if (set.has(f.data) && !out[f.data]) out[f.data] = f; });
    }
    return out;
  }
  const iconeFesta = (f, tam) => {
    const K = window.LiturgyKit, p = K && K.ICON_PATHS && f ? K.ICON_PATHS[f.icone] : '';
    return p ? '<svg class="teu-festa-ico" width="' + tam + '" height="' + tam + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>' : '';
  };

  function montarSemana(corpo, wi, mapa, logsPorDia) {
    const hojeS = diaAtual(), plan = planetasDaSemana(), fest = festasPorDia(wi.dias);
    const Kl = window.LiturgyKit, temLua = !!(Kl && typeof Kl.moonInfo === 'function');
    const ul = mk('ul', 'teu-sem-lista');
    wi.dias.forEach((s) => {
      const reg = mapa[s] || null, inf = infoDia(s, reg, hojeS), logsDia = logsPorDia[s] || [], dsem = dataDeStr(s).getDay();   /* planeta do dia = dia da semana da data civil do dia litúrgico */
      const li = mk('li');
      const det = mk('details', 'teu-dia' + (inf.hoje ? ' teu-hoje' : '')); det.setAttribute('data-data', s);
      const sm = mk('summary', 'teu-dia-h');
      const chev = mk('span', 'teu-chev'); chev.setAttribute('aria-hidden', 'true'); sm.appendChild(chev);
      const pl = mk('span', 'teu-planeta', plan[dsem].sym); pl.setAttribute('aria-hidden', 'true'); sm.appendChild(pl);
      sm.appendChild(mk('span', 'ou-sr', plan[dsem].name + ', '));
      sm.appendChild(mk('span', 'teu-sem-data', ddmm(s) + (inf.hoje ? ' · hoje' : '')));
      const lua = temLua ? safe(() => Kl.moonInfo(dataDeStr(s).setHours(12)), null) : null;   /* o mesmo discoLua do círculo mensal */
      if (lua) {
        const lu = mk('span', 'teu-sem-lua'); lu.title = lua.phaseName;
        lu.innerHTML = '<svg width="24" height="24" viewBox="-28 -28 56 56" aria-hidden="true" focusable="false">' + discoLua(0, 0, 26, lua.elong) + '</svg>';
        sm.appendChild(lu); sm.appendChild(mk('span', 'ou-sr', 'Lua: ' + lua.phaseName + ', '));
      }
      const fe = fest[s];
      if (fe) {
        const fs = mk('span', 'teu-marca teu-marca-festa'); fs.title = 'Festa sazonal: ' + fe.nome + (fe.rotulo ? ' — ' + fe.rotulo : '');
        fs.innerHTML = iconeFesta(fe, 18); fs.appendChild(document.createTextNode(' ' + fe.nome));
        sm.appendChild(mk('span', 'ou-sr', 'Festa sazonal: ')); sm.appendChild(fs);
      }
      sm.appendChild(mk('span', 'teu-sem-res', inf.texto));
      if (inf.tem) sm.appendChild(mk('span', 'teu-marca teu-marca-ok', '✓ diário'));
      else if (!inf.futuro) sm.appendChild(mk('span', 'teu-marca teu-marca-no', 'sem diário'));
      if (inf.phot !== 'futuro') sm.appendChild(mk('span', 'teu-marca teu-marca-phot' + (inf.phot === 'feito' ? ' teu-marca-ok' : inf.phot === 'nao' ? ' teu-marca-no' : ''), 'Photagogia · ' + PHOT_ROTULO[inf.phot]));
      det.appendChild(sm);
      det.addEventListener('toggle', () => {                       /* o conteúdo do dia só entra no DOM ao abrir */
        if (det.open) { relAbertos.add(s); montarDetalhe(det, s, reg, logsDia); } else relAbertos.delete(s);
      });
      if (relAbertos.has(s)) { det.open = true; montarDetalhe(det, s, reg, logsDia); }
      li.appendChild(det); ul.appendChild(li);
    });
    corpo.appendChild(ul);
  }

  /* ---------- visão mensal ---------- */
  function montarMes(corpo, mi, mapa) {
    const n = mi.dias.length, hojeS = diaAtual(), step = 360 / n;
    const K = window.LiturgyKit, temLua = !!(K && typeof K.moonInfo === 'function');
    const R1 = 250, R2 = 440, R_NUM = 305, R_LUA = 386, R_CHK = 268, R_PH = 338, R_FES = 427;
    const fest = festasPorDia(mi.dias);
    const dias = []; let feitos = 0, passados = 0, idxTab = 0;
    for (let d = 1; d <= n; d++) {
      const s = mi.dias[d - 1], inf = infoDia(s, mapa[s] || null, hojeS);
      inf.dia = d;
      inf.lua = temLua ? safe(() => K.moonInfo(dataDeStr(s).setHours(12)), null) : null;
      if (!inf.futuro) { passados++; if (inf.tem) feitos++; }
      if (inf.hoje) idxTab = d - 1;
      dias.push(inf);
    }
    const contagem = passados === 0 ? 'Mês ainda não começou' : feitos + ' de ' + passados + (passados === 1 ? ' dia registrado' : ' dias registrados');
    const titulo = mi.titulo + ' (' + mi.intervalo + ')';

    let g = '<circle cx="500" cy="500" r="' + (R2 + 6) + '" fill="none" stroke="rgba(201,164,92,0.15)" stroke-width="1"/>';
    dias.forEach((inf, i) => {
      const a1 = i * step, a2 = (i + 1) * step, mid = a1 + step / 2, st = estadoMes(inf);
      const fe = fest[inf.s];
      const info = 'Dia ' + inf.dia + (mi.lunar ? ' (' + ddmm(inf.s) + ')' : '') + ' · ' + inf.texto + (fe ? ' · Festa sazonal: ' + fe.nome : '') + (inf.phot === 'futuro' ? '' : ' · Photagogia: ' + PHOT_ROTULO[inf.phot]);
      const rotulo = 'Dia ' + inf.dia + (mi.lunar ? ' (' + ddmm(inf.s) + ')' : '') + (inf.lua ? ', ' + inf.lua.phaseName : '') + (fe ? ', festa sazonal: ' + fe.nome : '') + '. ' + inf.texto + '.' + (inf.tem ? ' Diário feito.' : '') + (inf.phot === 'feito' ? ' Photagogia feita.' : inf.phot === 'nao' ? ' Photagogia não feita.' : '') + (inf.hoje ? ' Hoje.' : '');
      g += '<g class="teu-mes-dia" data-dia="' + inf.dia + '" data-data="' + inf.s + '" data-info="' + esc(info) + '" role="button" tabindex="' + (i === idxTab ? 0 : -1) + '" aria-label="' + esc(rotulo) + '">';
      g += '<path class="teu-seg" d="' + setor(R1, R2, a1, a2) + '" fill="' + (i % 2 ? 'rgba(255,255,255,0.012)' : 'rgba(255,255,255,0.035)') + '" stroke="rgba(201,164,92,0.28)" stroke-width="1"/>';
      if (st === 'ok') g += '<path class="teu-st-ok" d="' + setor(R1 + 5, R2 - 5, a1 + 0.8, a2 - 0.8) + '" fill="none" stroke="' + COR_OK + '" stroke-width="3.5" stroke-linejoin="round"/>';
      else if (st === 'no') g += '<path class="teu-st-no" d="' + setor(R1 + 5, R2 - 5, a1 + 0.8, a2 - 0.8) + '" fill="none" stroke="' + COR_NO + '" stroke-width="3" stroke-dasharray="9 6" stroke-linejoin="round"/>';
      if (inf.lua) { const [lx, ly] = pol(R_LUA, mid); g += discoLua(lx, ly, 26, inf.lua.elong); }
      const fIco = fe ? K && K.ICON_PATHS && K.ICON_PATHS[fe.icone] : '';
      if (fIco) { const [fx, fy] = pol(R_FES, mid); g += '<svg class="teu-mes-festa" x="' + n2(fx - 11) + '" y="' + n2(fy - 11) + '" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + COR_OURO + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><title>' + esc('Festa sazonal: ' + fe.nome) + '</title>' + fIco + '</svg>'; }
      const [nx, ny] = pol(R_NUM, mid);
      g += '<text class="teu-mes-num" x="' + n2(nx) + '" y="' + n2(ny) + '" text-anchor="middle" dominant-baseline="central" font-size="24" font-weight="' + (inf.hoje ? 700 : 400) + '" fill="' + (inf.hoje ? COR_OURO : '#efe6d2') + '" style="font-family:\'Jost\',sans-serif">' + inf.dia + '</text>';
      if (inf.phot === 'feito') { const [px, py] = pol(R_PH, mid); g += '<circle class="teu-ph-ok" cx="' + n2(px) + '" cy="' + n2(py) + '" r="9" fill="' + COR_OK + '"/>'; }
      else if (inf.phot === 'nao') { const [px, py] = pol(R_PH, mid); g += '<text class="teu-ph-no" x="' + n2(px) + '" y="' + n2(py) + '" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="700" fill="' + COR_NO + '">✕</text>'; }
      if (inf.tem) { const [cx, cy] = pol(R_CHK, mid); g += '<text class="teu-mes-chk" x="' + n2(cx) + '" y="' + n2(cy) + '" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="700" fill="' + COR_OK + '">✓</text>'; }
      if (inf.hoje) {
        const [p1x, p1y] = pol(R2 + 8, mid), [p2x, p2y] = pol(R2 + 28, mid - 2), [p3x, p3y] = pol(R2 + 28, mid + 2);
        g += '<path class="teu-mes-hoje" d="M' + n2(p1x) + ' ' + n2(p1y) + 'L' + n2(p2x) + ' ' + n2(p2y) + 'L' + n2(p3x) + ' ' + n2(p3y) + 'Z" fill="' + COR_OURO + '"/>';
      }
      g += '</g>';
    });
    const partes = mi.lunar ? mi.nome.split(' da ') : [mi.nome];
    const linhas = mi.lunar
      ? [['Mês ' + mi.romano, 28, 410, '#8197aa', 'Cinzel'], [partes[0] + (partes[1] ? ' da' : ''), 46, 462, COR_OURO, 'Cormorant Garamond'], [partes[1] || '', 46, 514, COR_OURO, 'Cormorant Garamond'], [mi.intervalo, 24, 566, '#efe6d2', 'Jost'], [contagem, 22, 610, '#8197aa', 'Jost']]
      : [[mi.nome, 54, 452, COR_OURO, 'Cormorant Garamond'], [mi.ref.y, 38, 514, '#efe6d2', 'Cinzel'], [contagem, 22, 574, '#8197aa', 'Jost']];
    g += '<g class="teu-mes-centro" aria-hidden="true">' + linhas.filter((l) => l[0] !== '').map((l, i, a) =>
      '<text' + (l[0] === contagem ? ' class="teu-mes-cont"' : '') + ' x="500" y="' + l[2] + '" text-anchor="middle" font-size="' + l[1] + '" fill="' + l[3] + '" style="font-family:\'' + l[4] + '\',serif;font-weight:500">' + esc(String(l[0])) + '</text>').join('') + '</g>';

    const box = mk('div', 'teu-mes');
    box.appendChild(mk('p', 'ou-sr', titulo + ': ' + contagem + '. Use as setas para percorrer os dias e Enter para abrir o dia na visão semanal.'));
    box.insertAdjacentHTML('beforeend',
      '<svg class="teu-mes-svg" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg" role="group" focusable="false" aria-label="' + esc('Círculo de ' + titulo + ': um segmento por dia, com a fase da lua') + '">' + g + '</svg>' +
      '<ul class="teu-leg" aria-label="Legenda">' +
        '<li class="teu-leg-ok"><i aria-hidden="true">✓</i> diário feito (contorno verde)</li>' +
        '<li class="teu-leg-no"><i aria-hidden="true"></i> sem diário (contorno vermelho tracejado)</li>' +
        '<li class="teu-leg-phok"><i aria-hidden="true"></i> Photagogia feita</li>' +
        '<li class="teu-leg-phno"><i aria-hidden="true">✕</i> Photagogia não feita (o dia já virou)</li>' +
        '<li class="teu-leg-festa"><i aria-hidden="true">' + (Object.keys(fest).length ? iconeFesta(fest[Object.keys(fest)[0]], 16) : '✦') + '</i> festa sazonal (símbolo na borda do dia)</li>' +
        '<li class="teu-leg-hoje"><i aria-hidden="true">▾</i> hoje (marcador dourado)</li>' +
      '</ul>');
    corpo.appendChild(box);
  }

  /* ---------- controles, renderização e navegação ---------- */
  const INFO_PADRAO_MES = 'Passe o mouse, toque ou use as setas sobre um dia para ver o resumo.';
  function mostrarInfo(t) {
    if (!rel.info) return;
    const v = t == null ? (relModo === 'mensal' ? INFO_PADRAO_MES : '') : t;
    if (rel.info.textContent !== v) rel.info.textContent = v;
  }
  function atualizarControles() {
    const sem = relModo === 'semanal';
    rel.modos.forEach((b) => b.setAttribute('aria-pressed', b.dataset.modo === relModo ? 'true' : 'false'));
    const ant = sem ? 'Semana anterior' : 'Mês anterior', prox = sem ? 'Próxima semana' : 'Próximo mês';
    rel.prev.setAttribute('aria-label', ant); rel.prev.title = ant;
    rel.next.setAttribute('aria-label', prox); rel.next.title = prox;
    rel.hoje.textContent = sem ? 'Esta semana' : 'Este mês';
    rel.info.hidden = sem;
  }

  async function renderRelatorio() {
    const meu = ++relToken; relSujo = false;
    atualizarControles();
    const sem = relModo === 'semanal';
    const mi = sem ? null : mesDe(relMes);
    if (!sem) relMes = mi.ref;
    const wi = sem ? semanaDe(relSem) : null;
    if (sem) relSem = wi.ref;
    const sDe = sem ? wi.ini : mi.ini, sAte = sem ? wi.fim : mi.fim;
    const [regs, logs] = await Promise.all([listarPeriodo(sDe, sAte), sem ? listarLogs(sDe, sAte) : Promise.resolve([])]);
    if (meu !== relToken) return;                              /* uma navegação mais nova já assumiu */
    const mapa = {}; regs.forEach((r) => { mapa[r.data] = r; });
    rel.aviso.hidden = !!store();
    rel.corpo.textContent = '';
    relArmado = null;
    if (sem) {
      rel.tit.textContent = wi.lunar ? wi.titulo + ' · ' + wi.intervalo : wi.titulo;
      const porDia = {}; logs.forEach((l) => { (porDia[l.data] || (porDia[l.data] = [])).push(l); });
      montarSemana(rel.corpo, wi, mapa, porDia);
    } else {
      rel.tit.textContent = mi.lunar ? mi.titulo + ' · ' + mi.intervalo : mi.titulo;
      montarMes(rel.corpo, mi, mapa);
    }
    mostrarInfo(null);
    if (relFoco) {
      const s = relFoco; relFoco = null;
      const sm = rel.corpo.querySelector('details.teu-dia[data-data="' + s + '"] summary');
      if (sm) { safe(() => sm.focus()); safe(() => sm.scrollIntoView({ block: 'nearest' })); }
    }
  }

  function navegar(dir) {
    if (relModo === 'semanal') {
      const nw = semanaDe(semanaVizinha(relSem, dir));
      if (!anoOk(dataDeStr(nw.ini)) || !anoOk(dataDeStr(nw.fim))) return;
      relSem = nw.ref;
    } else {
      const novo = mesDe(refVizinha(relMes, dir));
      if (!anoOk(dataDeStr(novo.ini)) || !anoOk(dataDeStr(novo.fim))) return;
      relMes = novo.ref;
    }
    renderRelatorio();
  }
  function irHoje() {
    const hs = diaAtual();
    relSem = semanaDeData(hs); relMes = refDeData(hs);
    renderRelatorio();
  }
  function trocarModo(modo) {
    if (modo === relModo || (modo !== 'semanal' && modo !== 'mensal')) return;
    if (modo === 'mensal') { const w0 = semanaDe(relSem); relMes = refDeData(w0.dias[Math.floor(w0.dias.length / 2)]); }
    else {
      const mi = mesDe(relMes), hs = diaAtual();
      relSem = semanaDeData(mi.dias.indexOf(hs) >= 0 ? hs : mi.ini);
    }
    relModo = modo;
    renderRelatorio();
  }
  /* do círculo do mês para o detalhe do dia na visão semanal */
  function abrirDia(s) {
    if (!dataValida(s)) return;
    relModo = 'semanal'; relSem = semanaDeData(s); relAbertos.add(s); relFoco = s;
    renderRelatorio();
  }

  function montarRelatorio() {
    const hs = diaAtual();
    relSem = semanaDeData(hs); relMes = refDeData(hs); relModo = 'semanal';
    el.panel_relatorio.innerHTML =
      '<div class="teu-rel">' +
        '<div class="teu-rel-modos" role="group" aria-label="Tipo de relatório">' +
          '<button type="button" class="teu-btn teu-modo" data-modo="semanal" aria-pressed="true">Semanal</button>' +
          '<button type="button" class="teu-btn teu-modo" data-modo="mensal" aria-pressed="false">Mensal</button>' +
        '</div>' +
        '<div class="teu-rel-nav" role="group" aria-label="Período">' +
          '<button type="button" class="teu-btn teu-nav" id="teuRelPrev"><span aria-hidden="true">‹</span></button>' +
          '<h2 class="teu-rel-tit" id="teuRelTit" aria-live="polite" aria-atomic="true"></h2>' +
          '<button type="button" class="teu-btn teu-nav" id="teuRelNext"><span aria-hidden="true">›</span></button>' +
          '<button type="button" class="teu-btn teu-btn-disc" id="teuRelHoje"></button>' +
        '</div>' +
        '<p class="teu-estado teu-erro" id="teuRelAviso" hidden>⚠ Armazenamento indisponível neste navegador: o relatório aparece vazio.</p>' +
        '<div class="teu-rel-corpo" id="teuRelCorpo"></div>' +
        '<p class="teu-rel-info" id="teuRelInfo" aria-live="polite" aria-atomic="true" hidden></p>' +
      '</div>';
    rel.modos = Array.prototype.slice.call(el.panel_relatorio.querySelectorAll('.teu-modo'));
    ['teuRelPrev', 'teuRelNext', 'teuRelHoje', 'teuRelTit', 'teuRelAviso', 'teuRelCorpo', 'teuRelInfo'].forEach((id) => { rel[id.slice(6).toLowerCase()] = document.getElementById(id); });
    /* nomes em rel: prev, next, hoje, tit, aviso, corpo, info */

    rel.modos.forEach((b) => b.addEventListener('click', () => trocarModo(b.dataset.modo)));
    rel.prev.addEventListener('click', () => navegar(-1));
    rel.next.addEventListener('click', () => navegar(1));
    rel.hoje.addEventListener('click', irHoje);

    /* círculo do mês: hover / toque / foco mostram o resumo; clique ou Enter abrem o dia */
    const alvo = (e) => (e.target && e.target.closest ? e.target.closest('.teu-mes-dia') : null);
    rel.corpo.addEventListener('mouseover', (e) => { const t = alvo(e); if (t && Date.now() - relToque > 800) relArmado = null; if (t) mostrarInfo(t.getAttribute('data-info')); });
    rel.corpo.addEventListener('mouseleave', () => { if (!relArmado) mostrarInfo(null); });   /* no toque o resumo fica até o próximo toque */
    rel.corpo.addEventListener('focusin', (e) => { const t = alvo(e); if (t) mostrarInfo(t.getAttribute('data-info')); });
    rel.corpo.addEventListener('focusout', (e) => { if (!relArmado && alvo(e) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.teu-mes-dia'))) mostrarInfo(null); });
    rel.corpo.addEventListener('touchstart', (e) => { relToque = Date.now(); const t = alvo(e); if (t) mostrarInfo(t.getAttribute('data-info')); }, { passive: true });
    rel.corpo.addEventListener('click', (e) => {
      const t = alvo(e); if (!t) return;
      const s = t.getAttribute('data-data');
      const toque = e.pointerType === 'touch' || (Date.now() - relToque < 800);
      if (toque && relArmado !== s) {                          /* no toque: o 1º toque mostra o resumo, o 2º abre o dia */
        relArmado = s; mostrarInfo(t.getAttribute('data-info') + ' — toque de novo para abrir'); return;
      }
      relArmado = null; abrirDia(s);
    });
    rel.corpo.addEventListener('keydown', (e) => {
      const t = alvo(e); if (!t) return;
      const dias = Array.prototype.slice.call(rel.corpo.querySelectorAll('.teu-mes-dia')), i = dias.indexOf(t), n = dias.length;
      let j;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = n - 1;
      else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); abrirDia(t.getAttribute('data-data')); return; }
      else return;
      e.preventDefault();
      dias.forEach((d) => d.setAttribute('tabindex', '-1'));
      dias[j].setAttribute('tabindex', '0'); safe(() => dias[j].focus());
    });
  }

  function mostrarRelatorio() {
    if (!relPronto) { relPronto = true; montarRelatorio(); renderRelatorio(); }
    else if (relSujo) renderRelatorio();
  }

  /* ====================================================================
     API
     ==================================================================== */
  function activate() {
    try {
      if (!view) return;
      ativa = true; construir();
      selecionar(sub || lerSessao() || 'hinario', false);
    } catch (e) { /* falha segura */ }
  }
  function deactivate() {
    try { ativa = false; ajustarRelogio(); } catch (e) { /* falha segura */ }
  }
  /* Dados chegaram da nuvem (outro aparelho) ou foram apagados ao sair da conta: atualiza o que está na tela
     sem sobrescrever o que a pessoa está escrevendo agora. */
  window.addEventListener('calendarium:nuvem-dados', (ev) => {
    try {
      const d = (ev && ev.detail) || {};
      relSujo = true;
      if (d.festas || d.tudo) safe(() => { if (window.Festas && typeof window.Festas.recarregar === 'function') window.Festas.recarregar(); });
      if (diarioPronto) {
        const atinge = d.tudo || d.logs || (Array.isArray(d.diario) && d.diario.indexOf(dataSel) >= 0);
        if (atinge) {
          const imp = d.origem === 'importacao';   /* vindo do "Importar backup" (importar.js) */
          if (!sujo) carregarNoForm(false).then(() => { if (d.diario && d.diario.indexOf(dataSel) >= 0) estado(imp ? 'Este dia foi atualizado a partir do backup importado.' : 'Este dia foi atualizado a partir da sua conta.', false); });
          else { atualizarSalvos(); if (d.tudo || (d.diario && d.diario.indexOf(dataSel) >= 0)) estado(imp ? 'O backup importado tem uma versão deste dia. O que você digitou foi mantido; se salvar, ele substitui a do backup.' : 'Há uma versão deste dia na sua conta. O que você digitou foi mantido; se salvar, ele substitui a da conta.', true); }
        }
      }
      if (ativa && sub === 'relatorio' && relPronto) renderRelatorio();
    } catch (e) { /* falha segura */ }
  });

  /* temAlteracoesNaoSalvas: true se o Diário tem texto/clima/Photagogia alterados e ainda não salvos
     (usado por atualizacao.js para avisar antes de recarregar a página). Só lê; não muda nada. */
  window.Teurgica = { activate, deactivate, info: () => ({ ativa, sub, relogio: !!timer }), temAlteracoesNaoSalvas: () => sujo === true };
})();
