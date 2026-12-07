/* Compartilhar a Carta Natal (8.1.0) — gera uma imagem PNG do Mapa Astral que está na tela.
   Tudo acontece no aparelho: o SVG do mapa (com as imagens do anel e as fontes embutidas) vira uma figura,
   é desenhado num canvas com um rodapé de texto e entregue ao menu "Compartilhar" do sistema
   (navigator.share com arquivo) ou, se o navegador não suportar, baixado como arquivo. Nada é enviado a servidor.
   API: window.CompartilharMapa { gerar(), blob() }.  Depende de: Ouranos.astralAtual() (ouranos.js). Script clássico. */
(function () {
  'use strict';
  var FUNDO = '#0a0e14', OURO = '#c9a050', TEXTO = '#e6eefb', SUAVE = '#9fb0c8';
  var LARGURA = 2400;
  var cacheFontes = null, cacheImagens = {};
  var ui = {};

  function dataURI(blob) {
    return new Promise(function (ok, erro) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = function () { erro(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function baixar(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); });
  }

  /* @font-face das famílias que o SVG usa (Inter e as duas de símbolos), lidas de fonts.css e embutidas em base64:
     uma figura SVG não enxerga as fontes da página. Devolve '' se não der (o desenho segue com fontes do sistema). */
  function cssFontes() {
    if (cacheFontes !== null) return Promise.resolve(cacheFontes);
    return baixar('fonts.css').then(function (b) { return b.text(); }).then(function (css) {
      var blocos = css.match(/@font-face\s*\{[^}]*\}/g) || [];
      var uteis = blocos.filter(function (b) { return /font-family:\s*'(Inter|Noto Sans Symbols|Noto Sans Symbols 2)'/.test(b) && /font-weight:\s*(400|600)\b/.test(b); });
      return Promise.all(uteis.map(function (b) {
        var u = /url\('([^']+)'\)/.exec(b)[1];
        return baixar(u).then(dataURI).then(function (d) {
          var base = b.replace(/url\('[^']+'\)/, "url('" + d + "')");
          /* o SVG pede Inter em negrito (700): reaproveita o desenho de 600 em vez de deixar o navegador engrossar */
          return /font-family:\s*'Inter'/.test(b) && /font-weight:\s*600/.test(b) ? base + base.replace(/font-weight:\s*600/, 'font-weight:700') : base;
        });
      }));
    }).then(function (l) { cacheFontes = l.join('\n'); return cacheFontes; })
      .catch(function () { cacheFontes = ''; return ''; });
  }

  function embutirImagens(svg) {
    var urls = {}, m, re = /href="((?:simbolos|diagramas)\/[^"]+)"/g;
    while ((m = re.exec(svg))) urls[m[1]] = 1;
    var lista = Object.keys(urls);
    return Promise.all(lista.map(function (u) {
      if (cacheImagens[u]) return cacheImagens[u];
      return (cacheImagens[u] = baixar(u).then(dataURI).catch(function () { return null; }));
    })).then(function (ds) {
      var perdidas = 0;
      lista.forEach(function (u, i) {
        if (ds[i]) svg = svg.split('href="' + u + '"').join('href="' + ds[i] + '"'); else perdidas++;
      });
      return { svg: svg, perdidas: perdidas };
    });
  }

  function carregarImagem(blob) {
    return new Promise(function (ok, erro) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('imagem')); };
      img.src = url;
    });
  }

  function pronto(ctx) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['600 60px Cinzel', '400 44px "Cormorant Garamond"', '500 44px "Cormorant Garamond"'].map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  }

  function quebraLinhas(ctx, texto, maxL) {
    var palavras = texto.split(' '), linhas = [], atual = '';
    palavras.forEach(function (p) {
      var t = atual ? atual + ' ' + p : p;
      if (ctx.measureText(t).width > maxL && atual) { linhas.push(atual); atual = p; } else atual = t;
    });
    if (atual) linhas.push(atual);
    return linhas;
  }

  /* Devolve { blob, nome, avisos[] } */
  function blob() {
    var dados = (window.Ouranos || (typeof Ouranos !== 'undefined' ? Ouranos : null));
    dados = dados && dados.astralAtual ? dados.astralAtual() : null;
    var el = document.querySelector('#ou-astral-svg svg');
    if (!dados || !el) return Promise.reject(new Error('sem-mapa'));
    var avisos = [];
    /* com zoom (astral-zoom.js) o <svg> vivo mostra só um recorte: a imagem sempre leva o mapa inteiro (viewBox original em data-vb) */
    var vbOrig = el.getAttribute('data-vb');
    if (vbOrig) { el = el.cloneNode(true); el.setAttribute('viewBox', vbOrig); el.removeAttribute('data-vb'); }
    var vb = (el.getAttribute('viewBox') || '0 0 1000 1000').split(/\s+/).map(Number);
    var altSvg = Math.round(LARGURA * vb[3] / vb[2]);
    var texto = new XMLSerializer().serializeToString(el);
    return Promise.all([cssFontes(), embutirImagens(texto)]).then(function (r) {
      var css = r[0], emb = r[1];
      if (!css) avisos.push('As fontes do app não puderam ser embutidas; os símbolos usam as fontes do aparelho.');
      if (emb.perdidas) avisos.push(emb.perdidas + ' símbolo(s) de constelação não puderam ser embutidos.');
      var svg = emb.svg.replace(/^<svg /, '<svg width="' + LARGURA + '" height="' + altSvg + '" ');
      if (css) svg = svg.replace(/<defs>/, '<defs><style>' + css + '</style>');
      return carregarImagem(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })).then(function (img) {
        return pronto().then(function () { return img; });
      });
    }).then(function (img) {
      var RODAPE = 470, H = altSvg + RODAPE;
      var c = document.createElement('canvas'); c.width = LARGURA; c.height = H;
      var ctx = c.getContext('2d');
      ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, LARGURA, H);
      ctx.drawImage(img, 0, 0, LARGURA, altSvg);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = OURO; ctx.globalAlpha = .45; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(LARGURA / 2 - 260, altSvg + 22); ctx.lineTo(LARGURA / 2 + 260, altSvg + 22); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = OURO; ctx.font = '600 58px Cinzel, "Cormorant Garamond", serif';
      ctx.fillText('CALENDARIUM · MAPA ASTRAL', LARGURA / 2, altSvg + 100);
      ctx.fillStyle = TEXTO; ctx.font = '500 46px "Cormorant Garamond", Georgia, serif';
      var local = dados.lugar + (dados.fuso ? ' · fuso ' + dados.fuso : '');
      var cab = dados.data + ' · ' + dados.hora + ' · ' + local;
      var linhas = quebraLinhas(ctx, cab, LARGURA - 300), y = altSvg + 172;
      linhas.forEach(function (l) { ctx.fillText(l, LARGURA / 2, y); y += 56; });
      ctx.fillStyle = SUAVE; ctx.font = '400 38px "Cormorant Garamond", Georgia, serif';
      var colunas = 4, larg = (LARGURA - 240) / colunas;
      dados.astros.forEach(function (a, i) {
        var col = i % colunas, lin = Math.floor(i / colunas);
        var n = dados.astros.length - lin * colunas, nCol = Math.min(colunas, n);
        var x0 = LARGURA / 2 - (nCol * larg) / 2 + larg / 2 + col * larg;
        var py = y + 34 + lin * 96;
        ctx.fillStyle = OURO; ctx.font = '600 34px Cinzel, "Cormorant Garamond", serif'; ctx.fillText(a.nome.toUpperCase(), x0, py);
        ctx.fillStyle = TEXTO; ctx.font = '400 38px "Cormorant Garamond", Georgia, serif'; ctx.fillText(a.pos + (a.retro ? ' (retr.)' : ''), x0, py + 40);
      });
      return new Promise(function (ok, erro) {
        c.toBlob(function (b) { b ? ok(b) : erro(new Error('png')); }, 'image/png');
      }).then(function (b) {
        var nome = 'mapa-astral-' + dados.data.split('/').reverse().join('-') + '-' + dados.hora.replace(':', '') + '.png';
        return { blob: b, nome: nome, avisos: avisos, largura: LARGURA, altura: H };
      });
    });
  }

  function dizer(msg) { if (ui.estado) ui.estado.textContent = msg || ''; }

  function entregar(r) {
    var arq;
    try { arq = new File([r.blob], r.nome, { type: 'image/png' }); } catch (e) { arq = null; }
    if (arq && navigator.canShare && navigator.canShare({ files: [arq] }) && navigator.share) {
      return navigator.share({ files: [arq], title: 'Mapa Astral — Calendarium' }).then(function () { return 'compartilhado'; })
        .catch(function (e) { if (e && e.name === 'AbortError') return 'cancelado'; return baixarArquivo(r); });
    }
    return Promise.resolve(baixarArquivo(r));
  }
  function imprimir() {
    ui.imprimir.disabled = true;
    dizer('Preparando a impressão…');
    return blob().then(function (r) {
      return new Promise(function (ok, erro) {
        var leitor = new FileReader();
        leitor.onload = function () {
          var w = window.open('', '_blank', 'noopener,noreferrer,width=1100,height=900');
          if (!w) { erro(new Error('popup')); return; }
          var doc = w.document;
          doc.open();
          doc.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Mapa Astral — Calendarium</title><style>html,body{margin:0;background:#0a0e14;color:#e6eefb;font-family:Inter,system-ui,sans-serif}body{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:18mm;box-sizing:border-box}main{width:min(100%,210mm);text-align:center}img{display:block;width:100%;height:auto;margin:0 auto}p{font-size:12px;opacity:.65;margin:.8rem 0 0}@media print{body{padding:0;background:#0a0e14}main{width:100%}p{display:none}}</style></head><body><main><img id="mapa" alt="Mapa Astral do Calendarium"><p>Os símbolos e diagramas das constelações foram incorporados à imagem antes da impressão.</p></main></body></html>');
          doc.close();
          var img = doc.getElementById('mapa');
          img.onload = function () { w.focus(); w.print(); ok(); };
          img.onerror = function () { try { w.close(); } catch (e) {} erro(new Error('imagem')); };
          img.src = leitor.result;
        };
        leitor.onerror = function () { erro(leitor.error || new Error('leitura')); };
        leitor.readAsDataURL(r.blob);
      });
    }).then(function () { dizer('Janela de impressão aberta.'); })
      .catch(function (e) { dizer(e && e.message === 'sem-mapa' ? 'Abra o modo Mapa Astral para imprimir a carta.' : e && e.message === 'popup' ? 'A janela de impressão foi bloqueada pelo navegador.' : 'Não foi possível preparar a impressão.'); })
      .then(function () { ui.imprimir.disabled = false; });
  }

  function baixarArquivo(r) {
    var url = URL.createObjectURL(r.blob), a = document.createElement('a');
    a.href = url; a.download = r.nome; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    return 'baixado';
  }

  function gerar() {
    ui.gerar.disabled = true; ui.cancelar.disabled = true;
    dizer('Gerando a imagem…');
    return blob().then(entregar).then(function (modo) {
      dizer(modo === 'compartilhado' ? 'Imagem entregue ao menu de compartilhar do aparelho.' :
        modo === 'cancelado' ? 'Compartilhamento cancelado. Nada foi enviado.' :
        'Imagem salva no aparelho (arquivo PNG na pasta de downloads).');
      fechar(true);
    }).catch(function (e) {
      dizer(e && e.message === 'sem-mapa' ? 'Abra o modo Mapa Astral para gerar a imagem.' : 'Não foi possível gerar a imagem neste navegador.');
    }).then(function () { ui.gerar.disabled = false; ui.cancelar.disabled = false; });
  }

  function abrir() {
    ui.aviso.hidden = false; ui.abrir.setAttribute('aria-expanded', 'true'); dizer('');
    ui.gerar.focus();
  }
  function fechar(semFoco) {
    ui.aviso.hidden = true; ui.abrir.setAttribute('aria-expanded', 'false');
    if (!semFoco) ui.abrir.focus();
  }

  function montar() {
    var painel = document.getElementById('ou-astral-panel'), btnLoc = document.getElementById('ou-loc-btn');
    if (!painel || !btnLoc || document.getElementById('ou-share-box')) return;
    var caixa = document.createElement('div');
    caixa.className = 'ou-share-box'; caixa.id = 'ou-share-box';
    caixa.innerHTML =
      '<div class="ou-row"><button type="button" class="ou-btn" id="ou-share-btn" aria-expanded="false" aria-controls="ou-share-aviso"><span aria-hidden="true">📤</span> Compartilhar Carta Natal (imagem)</button><button type="button" class="ou-btn" id="ou-print-btn"><span aria-hidden="true">🖨</span> Imprimir Carta Natal</button></div>' +
      '<div class="ou-share-aviso" id="ou-share-aviso" role="group" aria-labelledby="ou-share-tit" hidden>' +
        '<p id="ou-share-tit"><b>Antes de gerar:</b> a imagem mostrará a <b>data, a hora e o local</b> deste mapa, além das posições dos astros. ' +
        'Ela é criada aqui, no seu aparelho; nada é enviado a nenhum servidor. Quem receber a imagem verá esses dados.</p>' +
        '<div class="ou-row"><button type="button" class="ou-btn" id="ou-share-ok">Gerar e compartilhar</button>' +
        '<button type="button" class="ou-btn" id="ou-share-cancel">Cancelar</button></div>' +
      '</div>' +
      '<p class="ou-share-estado" id="ou-share-estado" role="status" aria-live="polite"></p>';
    var linha = btnLoc.parentNode;
    linha.parentNode.insertBefore(caixa, linha.nextSibling);
    ui = { abrir: caixa.querySelector('#ou-share-btn'), imprimir: caixa.querySelector('#ou-print-btn'), aviso: caixa.querySelector('#ou-share-aviso'), gerar: caixa.querySelector('#ou-share-ok'), cancelar: caixa.querySelector('#ou-share-cancel'), estado: caixa.querySelector('#ou-share-estado') };
    ui.imprimir.addEventListener('click', imprimir);
    ui.abrir.addEventListener('click', function () { ui.aviso.hidden ? abrir() : fechar(); });
    ui.cancelar.addEventListener('click', function () { fechar(); });
    ui.gerar.addEventListener('click', gerar);
    caixa.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ui.aviso.hidden) { e.stopPropagation(); fechar(); } });
  }

  window.CompartilharMapa = { gerar: gerar, blob: blob, imprimir: imprimir };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
