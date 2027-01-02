const URL_PLANILHA = "https://script.google.com/macros/s/AKfycbyMFPK7YfVPJghfVlR0NLDnZjJqZuZOHHlX2A4GYW58djeyKp7euTHJDlfz0RMkV8dKWg/exec"; 

let contas = [];
const dataHoje = new Date();
let mesAtualIndex = dataHoje.getMonth(); 
let anoAtual = dataHoje.getFullYear();
const meses = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
let tempConta = {}, itemSelecionado = null;
let contasFiltradasNoModal = [];
let ultimoDetalheAberto = null;
const TIPOS_DESPESA = ['moradia', 'cartao', 'outros'];
const LABELS_RENDA = {
  'Renda_Vale_Aline': 'Vale Aline (Dia 15)',
  'Renda_Vale_Leo': 'Vale Léo (Dia 15)',
  'Renda_Pag_Aline': 'Pagamento Aline (Dia 30)',
  'Renda_Pag_Leo': 'Pagamento Léo (Dia 30)',
  'Renda_Pensao': 'Pensão Aline'
};
let chartAlineInst = null, chartLeoInst = null;

let abaAtual = 0;
const idsAbas = ['tab-home', 'tab-meses', 'tab-transacoes', 'tab-resumos'];

const swipeArea = document.getElementById('swipe-area');
const topBar = document.getElementById('topBar');
const ptrIndicator = document.getElementById('pullToRefreshIndicator');
const ptrIcon = document.getElementById('ptrIcon');
const ptrText = document.getElementById('ptrText');
let ultimaRolagemY = 0;
let topBarOculta = false;

let rendaAlineMes = 0, rendaLeoMes = 0, tetoAlineMes = 0, tetoLeoMes = 0, gastosAlineMes = 0, gastosLeoMes = 0;
let saldosFixosDict = { 'Pão': 0, 'Ração': 0, 'Gasolina': 0 };
let saldosOutrosDict = {};
let saldoOutroSelecionado = null;
let emojiSaldoSelecionado = '💵';
const emojisSaldoOpcoes = ['💵', '🛒', '💊', '🍔', '🏠', '🔧', '👕', '🎁', '📱', '📌'];

const STORAGE_FILA_KEY = 'financas_fila_sync_v1';
const STORAGE_CONTAS_KEY = 'financas_cache_contas_v1';
let filaSync = [];
let syncEmAndamento = false;
let syncTotalLote = 0;
let syncConcluidosLote = 0;
let syncHideTimer = null;
let dadosCarregados = false;
let buscaEmAndamento = false;
let ultimaSyncLeitura = 0;

const inputClass = "w-full p-3.5 border rounded-xl bg-gray-50 dark:bg-gray-800 dark:text-white dark:border-gray-700 outline-none";

// ================= PWA: INSTALAR APP =================
let deferredPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function verificarAppInstalado() {
  const emModoApp = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const btnInstalar = document.getElementById('btnInstalarApp');
  if (emModoApp && btnInstalar) {
    btnInstalar.classList.add('escondido');
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btnInstalar = document.getElementById('btnInstalarApp');
  if (btnInstalar) btnInstalar.classList.remove('escondido');
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  const btnInstalar = document.getElementById('btnInstalarApp');
  if (btnInstalar) btnInstalar.classList.add('escondido');
});

async function instalarApp() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      const btnInstalar = document.getElementById('btnInstalarApp');
      if (btnInstalar) btnInstalar.classList.add('escondido');
    }
    deferredPrompt = null;
  } else {
    const ehIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const texto = document.getElementById('textoInstalarInfo');
    if (ehIOS) {
      texto.innerHTML = 'No Safari, toque no botão <strong>Compartilhar</strong> (ícone de quadrado com seta para cima) e depois selecione <strong>"Adicionar à Tela de Início"</strong>.';
    } else {
      texto.innerHTML = 'Abra o menu do navegador (<strong>⋮</strong> no canto superior direito) e toque em <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.';
    }
    document.getElementById('modalInstalarInfo').classList.remove('escondido');
  }
}

function fecharModalInstalarInfo() {
  document.getElementById('modalInstalarInfo').classList.add('escondido');
}

// ================= NAVEGAÇÃO, SWIPE E PULL-TO-REFRESH =================
function mudarAba(index) {
  abaAtual = index;
  idsAbas.forEach((id, i) => {
     const aba = document.getElementById(id);
     const btn = document.getElementById('nav-btn-' + i);
     if(i === index) {
        aba.classList.remove('escondido');
        btn.classList.add('text-blue-600', 'dark:text-blue-400');
        btn.classList.remove('text-gray-400', 'hover:text-blue-500');
     } else {
        aba.classList.add('escondido');
        btn.classList.remove('text-blue-600', 'dark:text-blue-400');
        btn.classList.add('text-gray-400', 'hover:text-blue-500');
     }
  });
  topBar.style.marginTop = "0px";
  topBarOculta = false;
  ultimaRolagemY = 0;
  swipeArea.scrollTop = 0;
  atualizarTela(); 
}

let touchstartX = 0, touchstartY = 0, touchendX = 0, touchendY = 0;
let puxandoParaAtualizar = false;
let distanciaPuxada = 0;
let atualizandoViaPull = false;

swipeArea.addEventListener('touchstart', e => { 
    touchstartX = e.changedTouches[0].screenX; 
    touchstartY = e.changedTouches[0].screenY;
    puxandoParaAtualizar = (swipeArea.scrollTop <= 0 && !atualizandoViaPull);
    distanciaPuxada = 0;
}, {passive: true});

swipeArea.addEventListener('touchmove', e => {
    if (!puxandoParaAtualizar || atualizandoViaPull) return;
    let currentX = e.changedTouches[0].screenX;
    let currentY = e.changedTouches[0].screenY;
    let diffY = currentY - touchstartY;
    let diffX = Math.abs(currentX - touchstartX);

    if (swipeArea.scrollTop <= 0 && diffY > 10 && diffY > diffX) {
        distanciaPuxada = Math.min(diffY * 0.5, 70);
        ptrIndicator.style.height = `${Math.min(distanciaPuxada, 44)}px`;
        ptrIndicator.style.opacity = `${Math.min(distanciaPuxada / 44, 1)}`;
        if (distanciaPuxada >= 44) {
            ptrText.innerText = "Solte para atualizar...";
            ptrIcon.style.transform = "rotate(180deg)";
        } else {
            ptrText.innerText = "Puxe para atualizar...";
            ptrIcon.style.transform = "rotate(0deg)";
        }
    } else if (diffY <= 0) {
        puxandoParaAtualizar = false;
        distanciaPuxada = 0;
        ptrIndicator.style.height = "0px";
        ptrIndicator.style.opacity = "0";
    }
}, {passive: true});

swipeArea.addEventListener('touchend', async e => { 
   touchendX = e.changedTouches[0].screenX; 
   touchendY = e.changedTouches[0].screenY; 

   if (puxandoParaAtualizar && distanciaPuxada >= 44 && !atualizandoViaPull) {
       atualizandoViaPull = true;
       puxandoParaAtualizar = false;
       ptrIndicator.style.height = "44px";
       ptrIndicator.style.opacity = "1";
       ptrText.innerText = "Atualizando...";
       ptrIcon.classList.add('animate-spin');
       if (filaSync.length > 0 || syncEmAndamento) {
           ptrText.innerText = "Sincronizando fila...";
           if (!syncEmAndamento) processarFilaSync();
           if (contas.length === 0) await buscarDadosDaPlanilha({ forcarMesmoComFila: true, silencioso: true });
       } else {
           const ok = await buscarDadosDaPlanilha({ silencioso: true });
           ptrText.innerText = ok ? "Atualizado!" : "Sem conexão";
       }
       ptrIcon.classList.remove('animate-spin');
       setTimeout(() => {
           ptrIndicator.style.height = "0px";
           ptrIndicator.style.opacity = "0";
           ptrIcon.style.transform = "rotate(0deg)";
           atualizandoViaPull = false;
       }, 500);
       return;
   } else if (puxandoParaAtualizar) {
       puxandoParaAtualizar = false;
       distanciaPuxada = 0;
       ptrIndicator.style.height = "0px";
       ptrIndicator.style.opacity = "0";
       ptrIcon.style.transform = "rotate(0deg)";
   }

   let diffX = Math.abs(touchendX - touchstartX);
   let diffY = Math.abs(touchendY - touchstartY);
   if (diffX > diffY && diffX > 100) {
       if (touchendX < touchstartX) mudarAba(Math.min(abaAtual + 1, 3));
       if (touchendX > touchstartX) mudarAba(Math.max(abaAtual - 1, 0));
   }
}, {passive: true});

swipeArea.addEventListener('scroll', () => {
   let atualRolagemY = Math.max(0, swipeArea.scrollTop);
   let maxScroll = swipeArea.scrollHeight - swipeArea.clientHeight;
   let pertoDoFim = (maxScroll - atualRolagemY) < 90;

   if (atualRolagemY <= 10) {
      if (topBarOculta) {
         topBar.style.marginTop = "0px";
         topBarOculta = false;
      }
      ultimaRolagemY = 0;
      return;
   }

   if (!pertoDoFim) {
      if (atualRolagemY - ultimaRolagemY > 15 && atualRolagemY > 60 && !topBarOculta) {
         topBar.style.marginTop = `-${topBar.offsetHeight}px`;
         topBarOculta = true;
      } else if (ultimaRolagemY - atualRolagemY > 25 && topBarOculta) {
         topBar.style.marginTop = "0px";
         topBarOculta = false;
      }
   }
   ultimaRolagemY = atualRolagemY; 
}, {passive: true});

// ================= TEMA E DADOS =================
function toggleDarkMode() {
  document.documentElement.classList.toggle('dark');
  const isDark = document.documentElement.classList.contains('dark');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  atualizarIconeTema(isDark);
}

function verificarTemaSalvo() {
  const isDark = localStorage.getItem('theme') === 'dark';
  if (isDark) document.documentElement.classList.add('dark');
  atualizarIconeTema(isDark);
}

function atualizarIconeTema(isDark) {
  const icone = document.getElementById('iconeTema');
  icone.innerHTML = isDark 
    ? `<svg class="w-5 h-5 text-yellow-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>`
    : `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>`;
}

function carregarCacheContas() {
  try {
    const salvo = localStorage.getItem(STORAGE_CONTAS_KEY);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed)) {
        contas = parsed;
        dadosCarregados = true;
        return true;
      }
    }
  } catch (e) {}
  return false;
}

function salvarCacheContas() {
  if (!dadosCarregados) return;
  try {
    localStorage.setItem(STORAGE_CONTAS_KEY, JSON.stringify(contas));
  } catch (e) {}
}

async function buscarDadosDaPlanilha(opcoes = {}) {
  const { forcarMesmoComFila = false, silencioso = false } = opcoes;

  if (!forcarMesmoComFila && (filaSync.length > 0 || syncEmAndamento)) {
    atualizarBannerSync();
    return false;
  }
  if (buscaEmAndamento) return false;
  buscaEmAndamento = true;

  if (!silencioso && !dadosCarregados && filaSync.length === 0) {
    atualizarBannerSync('loading', '☁️ Carregando seus dados...');
  }

  let sucesso = false;
  const separador = URL_PLANILHA.includes('?') ? '&' : '?';

  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      const resposta = await fetch(`${URL_PLANILHA}${separador}t=${Date.now()}`);
      if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
      const dadosPlanilha = await resposta.json();
      if (Array.isArray(dadosPlanilha)) {
        // Não sobrescreve alterações locais pendentes se já temos dados na tela
        if (filaSync.length === 0 || contas.length === 0) {
          contas = dadosPlanilha;
          dadosCarregados = true;
          salvarCacheContas();
          atualizarTela();
        }
        ultimaSyncLeitura = Date.now();
        sucesso = true;
        break;
      }
    } catch (erro) {
      console.error("Erro ao buscar planilha (tentativa " + (tentativa + 1) + "):", erro);
      if (tentativa < 2) {
        await new Promise(r => setTimeout(r, 600 * (tentativa + 1)));
      }
    }
  }

  buscaEmAndamento = false;
  if (filaSync.length === 0 && !syncEmAndamento) {
    if (!silencioso && !sucesso && !dadosCarregados) {
      atualizarBannerSync('retry', '⚠️ Sem conexão — puxe para atualizar');
    } else if (!silencioso) {
      atualizarBannerSync('hide');
    }
  }
  return sucesso;
}

function mudarMes(direcao) {
  mesAtualIndex += direcao;
  if (mesAtualIndex < 0) { mesAtualIndex = 11; anoAtual--; } 
  else if (mesAtualIndex > 11) { mesAtualIndex = 0; anoAtual++; }
  atualizarTela();
}

function getTop5HTML(resumoDict) {
  let items = [];
  for (let label in resumoDict) { if (resumoDict[label] > 0) items.push({ label, val: resumoDict[label] }); }
  items.sort((a, b) => b.val - a.val);
  let html = '';
  items.slice(0, 5).forEach(item => { html += `<li><span class="font-medium">${item.label}:</span> ${item.val.toFixed(2).replace('.', ',')}</li>`; });
  if (items.length > 5) html += `<li class="text-gray-400 text-xs italic mt-1">+ outros</li>`;
  if (items.length === 0) html += `<li class="text-gray-400 italic">Nenhum lançamento</li>`;
  return html;
}

function ehDespesa(conta) {
  return Boolean(conta && TIPOS_DESPESA.includes(conta.tipo));
}

function isContaAtivaNoMes(conta, mesIdx, ano) {
  if (!conta) return false;
  let isFixa = String(conta.descricao || '').includes('(Fixo');
  if (isFixa) {
    let dataAtualView = ano * 12 + mesIdx;
    let dataCriacao = Number(conta.ano) * 12 + Number(conta.mes);
    let dataFim = 999999;
    let matchFim = String(conta.descricao).match(/\(Fixo até (\d{2})\/(\d{4})\)/);
    if (matchFim) dataFim = parseInt(matchFim[2]) * 12 + (parseInt(matchFim[1]) - 1);
    return (dataAtualView >= dataCriacao && dataAtualView <= dataFim);
  }
  return (Number(conta.mes) === mesIdx && Number(conta.ano) === ano);
}

function getChavePago(conta) {
  return 'PAGO|' + [
    conta.tipo || '',
    conta.periodo || '',
    conta.divisao || '',
    String(conta.descricao || '').trim(),
    (Number(conta.valorOriginal) || 0).toFixed(2)
  ].join('|');
}

function getSetPagosDoMes(mesIdx, ano) {
  let set = new Set();
  contas.forEach(c => {
    if (c.tipo === 'pago' && Number(c.mes) === mesIdx && Number(c.ano) === ano && c.descricao) {
      set.add(String(c.descricao));
    }
  });
  return set;
}

function isContaPagaNoMes(conta, setPagos) {
  if (!ehDespesa(conta)) return false;
  return setPagos.has(getChavePago(conta));
}

function atualizarBotaoPagoPeriodo(btnId, totalContas, qtdPagas) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  if (totalContas > 0 && qtdPagas >= totalContas) {
    btn.innerText = '✅ PAGO';
    btn.className = 'px-5 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:hover:bg-emerald-900/60 active:scale-95 text-emerald-800 dark:text-emerald-300 border-2 border-emerald-500 font-extrabold py-2.5 rounded-xl transition-all text-sm shadow-sm whitespace-nowrap';
  } else {
    btn.innerText = '✓ PAGO';
    btn.className = 'px-5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-extrabold py-2.5 rounded-xl transition-all text-sm shadow-sm whitespace-nowrap';
  }
}

function marcarPeriodoComoPago(periodo) {
  const nomePeriodo = periodo === 'vale' ? 'VALE (Dia 15)' : 'PAGAMENTO (Dia 30)';
  const setPagos = getSetPagosDoMes(mesAtualIndex, anoAtual);
  const contasDoPeriodo = contas.filter(c => ehDespesa(c) && c.periodo === periodo && isContaAtivaNoMes(c, mesAtualIndex, anoAtual));

  if (contasDoPeriodo.length === 0) {
    alert(`Nenhuma conta encontrada em ${nomePeriodo} neste mês.`);
    return;
  }

  const pendentes = contasDoPeriodo.filter(c => !setPagos.has(getChavePago(c)));

  if (pendentes.length > 0) {
    if (!confirm(`Marcar todas as ${pendentes.length} conta(s) pendente(s) do ${nomePeriodo} como PAGAS?`)) return;

    const chavesAdicionadas = new Set();
    const novosRegistros = [];
    pendentes.forEach(c => {
      const chave = getChavePago(c);
      if (chavesAdicionadas.has(chave) || setPagos.has(chave)) return;
      chavesAdicionadas.add(chave);
      novosRegistros.push({
        tipo: 'pago',
        descricao: chave,
        divisao: 'nenhuma',
        periodo: 'pago',
        mes: mesAtualIndex,
        ano: anoAtual,
        valorOriginal: 1,
        valorAline: 0,
        valorLeo: 0
      });
    });

    if (novosRegistros.length > 0) {
      contas.push(...novosRegistros);
      atualizarTela();
      enfileirarSync(novosRegistros, 'Marcando pago');
    }
  } else {
    if (!confirm(`Todas as contas do ${nomePeriodo} já estão marcadas como PAGAS.\n\nDeseja DESMARCAR todas como pagas?`)) return;

    const chavesDoPeriodo = new Set(contasDoPeriodo.map(c => getChavePago(c)));
    const removidos = contas.filter(c => c.tipo === 'pago' && Number(c.mes) === mesAtualIndex && Number(c.ano) === anoAtual && chavesDoPeriodo.has(String(c.descricao)));
    contas = contas.filter(c => !(c.tipo === 'pago' && Number(c.mes) === mesAtualIndex && Number(c.ano) === anoAtual && chavesDoPeriodo.has(String(c.descricao))));

    atualizarTela();
    if (removidos.length > 0) {
      enfileirarSync(removidos.map(r => ({ acao: 'excluir', descricao: r.descricao, mes: r.mes, ano: r.ano, modo: 'apenas_este' })), 'Desmarcando pago');
    }
  }
}

function alternarPagoItemSelecionado() {
  if (itemSelecionado === null || !contas[itemSelecionado]) return;
  const conta = contas[itemSelecionado];
  if (!ehDespesa(conta)) return;

  const chave = getChavePago(conta);
  const setPagos = getSetPagosDoMes(mesAtualIndex, anoAtual);
  const jaEstaPaga = setPagos.has(chave);

  let opsSync = [];
  if (jaEstaPaga) {
    const removidos = contas.filter(c => c.tipo === 'pago' && Number(c.mes) === mesAtualIndex && Number(c.ano) === anoAtual && String(c.descricao) === chave);
    contas = contas.filter(c => !(c.tipo === 'pago' && Number(c.mes) === mesAtualIndex && Number(c.ano) === anoAtual && String(c.descricao) === chave));
    opsSync = removidos.map(r => ({ acao: 'excluir', descricao: r.descricao, mes: r.mes, ano: r.ano, modo: 'apenas_este' }));
  } else {
    const novoPago = {
      tipo: 'pago',
      descricao: chave,
      divisao: 'nenhuma',
      periodo: 'pago',
      mes: mesAtualIndex,
      ano: anoAtual,
      valorOriginal: 1,
      valorAline: 0,
      valorLeo: 0
    };
    contas.push(novoPago);
    opsSync = [novoPago];
  }

  fecharAcaoItem();
  itemSelecionado = null;
  atualizarTela();

  const modalDet = document.getElementById('modalDetalhes');
  if (modalDet && !modalDet.classList.contains('escondido') && ultimoDetalheAberto) {
    renderizarListaDetalhes(ultimoDetalheAberto);
  }

  if (opsSync.length > 0) {
    enfileirarSync(opsSync, jaEstaPaga ? 'Desmarcando pago' : 'Marcando pago');
  }
}

function atualizarTela() {
  if (dadosCarregados) salvarCacheContas();
  document.getElementById('mesAtual').innerText = meses[mesAtualIndex];
  document.getElementById('anoAtual').innerText = anoAtual;

  document.getElementById('rendaValeAline').value = '';
  document.getElementById('rendaValeLeo').value = '';
  document.getElementById('rendaPagAline').value = '';
  document.getElementById('rendaPagLeo').value = '';
  document.getElementById('rendaPensao').value = '';
  document.getElementById('tetoAline').value = '';
  document.getElementById('tetoLeo').value = '';

  let setPagosMes = getSetPagosDoMes(mesAtualIndex, anoAtual);
  let valeAline = 0, valeLeo = 0, valeTotal = 0;
  let valePagoAline = 0, valePagoLeo = 0, valeQtdContas = 0, valeQtdPagas = 0;
  let pagAline = 0, pagLeo = 0, pagTotal = 0;
  let pagPagoAline = 0, pagPagoLeo = 0, pagQtdContas = 0, pagQtdPagas = 0;
  let rendasFixasMap = {};
  let rendasOverrideMesMap = {};
  let rendaValeAlineVal = 0, rendaValeLeoVal = 0, rendaPagAlineVal = 0, rendaPagLeoVal = 0;
  let rendaExtraAlineVal = 0, rendaExtraLeoVal = 0;
  let cartaoNubank = 0, cartaoItau = 0, cartaoMercado = 0, cartaoTotal = 0;
  let poupAline = 0, poupLeo = 0, poupTotal = 0;
  let saldoPao = 0, saldoRacao = 0, saldoGasolina = 0;
  saldosOutrosDict = {};
  let ultimaDataSaldo = "Nunca";
  
  let dictValeAline = {}, dictValeLeo = {}, dictPagAline = {}, dictPagLeo = {};
  rendaAlineMes = 0; rendaLeoMes = 0; tetoAlineMes = 0; tetoLeoMes = 0; gastosAlineMes = 0; gastosLeoMes = 0;

  let extratoItens = [];
  let rendasExtrasMesAtuais = [];
  let dataAtualView = anoAtual * 12 + mesAtualIndex;

  contas.forEach((conta, index) => {
    if (conta.tipo === 'renda') {
       let val = Number(conta.valorOriginal) || 0;
       if(conta.descricao === 'Renda_Vale_Aline') { document.getElementById('rendaValeAline').value = val; rendasFixasMap['Renda_Vale_Aline'] = val; }
       if(conta.descricao === 'Renda_Vale_Leo') { document.getElementById('rendaValeLeo').value = val; rendasFixasMap['Renda_Vale_Leo'] = val; }
       if(conta.descricao === 'Renda_Pag_Aline') { document.getElementById('rendaPagAline').value = val; rendasFixasMap['Renda_Pag_Aline'] = val; }
       if(conta.descricao === 'Renda_Pag_Leo') { document.getElementById('rendaPagLeo').value = val; rendasFixasMap['Renda_Pag_Leo'] = val; }
       if(conta.descricao === 'Renda_Pensao') { document.getElementById('rendaPensao').value = val; rendasFixasMap['Renda_Pensao'] = val; }
       if(conta.descricao === 'Teto_Aline') { document.getElementById('tetoAline').value = val; tetoAlineMes = val; }
       if(conta.descricao === 'Teto_Leo') { document.getElementById('tetoLeo').value = val; tetoLeoMes = val; }
    }
    else if (conta.tipo === 'renda_mes') {
       if (Number(conta.mes) === mesAtualIndex && Number(conta.ano) === anoAtual && LABELS_RENDA[conta.descricao]) {
          let val = Number(conta.valorOriginal);
          if (!isNaN(val)) {
            rendasOverrideMesMap[conta.descricao] = val;
          }
       }
    }
    else if (conta.tipo === 'renda_extra') {
       if (Number(conta.mes) === mesAtualIndex && Number(conta.ano) === anoAtual) {
          let val = Number(conta.valorOriginal) || 0;
          if (conta.divisao === 'aline') { rendaExtraAlineVal += val; }
          else if (conta.divisao === 'leo') { rendaExtraLeoVal += val; }
          else { rendaExtraAlineVal += val/2; rendaExtraLeoVal += val/2; }
          rendasExtrasMesAtuais.push({ idx: index, conta: conta });
          extratoItens.push({ idx: index, conta: conta, isRenda: true });
       }
    }
    else if (conta.tipo === 'saldo') {
      if (conta.descricao === 'Pão') saldoPao = Number(conta.valorOriginal);
      else if (conta.descricao === 'Ração') saldoRacao = Number(conta.valorOriginal);
      else if (conta.descricao === 'Gasolina') saldoGasolina = Number(conta.valorOriginal);
      else if (conta.descricao) {
        saldosOutrosDict[conta.descricao] = { descricao: conta.descricao, valor: Number(conta.valorOriginal) || 0, conta: conta };
      }
      if (conta.periodo && conta.periodo !== 'ambos') ultimaDataSaldo = conta.periodo; 
    }
    else if (conta.tipo === 'pago') {
      return;
    }
    else if (conta.tipo === 'poupanca') {
      if (Number(conta.ano) < anoAtual || (Number(conta.ano) === anoAtual && Number(conta.mes) <= mesAtualIndex)) {
        poupAline += Number(conta.valorAline); poupLeo += Number(conta.valorLeo); poupTotal += Number(conta.valorOriginal);
      }
    }
    else {
      let isFixa = conta.descricao.includes('(Fixo');
      let dataCriacao = Number(conta.ano) * 12 + Number(conta.mes);
      let ehMesAtual = false;

      if (isFixa) {
          let dataFim = 999999;
          let matchFim = conta.descricao.match(/\(Fixo até (\d{2})\/(\d{4})\)/);
          if (matchFim) dataFim = parseInt(matchFim[2]) * 12 + (parseInt(matchFim[1]) - 1);
          ehMesAtual = (dataAtualView >= dataCriacao && dataAtualView <= dataFim);
      } else {
          ehMesAtual = (Number(conta.mes) === mesAtualIndex && Number(conta.ano) === anoAtual);
      }

      if (ehMesAtual) {
        let label = conta.descricao.replace(/\s\(\d+\/\d+\)$/, '').replace(/\s\(Fixo.*\)/, ''); 
        if (conta.tipo === 'moradia') label = 'Moradia';
        if (conta.tipo === 'cartao') label = 'Cartões';

        let valA = Number(conta.valorAline) || 0;
        let valL = Number(conta.valorLeo) || 0;
        gastosAlineMes += valA;
        gastosLeoMes += valL;

        let contaEstaPaga = isContaPagaNoMes(conta, setPagosMes);

        if (conta.periodo === 'vale') {
          valeAline += valA; valeLeo += valL; valeTotal += Number(conta.valorOriginal);
          valeQtdContas++;
          if (contaEstaPaga) {
            valePagoAline += valA;
            valePagoLeo += valL;
            valeQtdPagas++;
          }
          if(valA > 0) dictValeAline[label] = (dictValeAline[label] || 0) + valA;
          if(valL > 0) dictValeLeo[label] = (dictValeLeo[label] || 0) + valL;
        } else if (conta.periodo === 'pagamento') {
          pagAline += valA; pagLeo += valL; pagTotal += Number(conta.valorOriginal);
          pagQtdContas++;
          if (contaEstaPaga) {
            pagPagoAline += valA;
            pagPagoLeo += valL;
            pagQtdPagas++;
          }
          if(valA > 0) dictPagAline[label] = (dictPagAline[label] || 0) + valA;
          if(valL > 0) dictPagLeo[label] = (dictPagLeo[label] || 0) + valL;
        }

        if (conta.tipo === 'cartao') {
          if (conta.descricao.includes('Nubank')) cartaoNubank += Number(conta.valorOriginal);
          else if (conta.descricao.includes('Itaú')) cartaoItau += Number(conta.valorOriginal);
          else if (conta.descricao.includes('Mercado Livre') || conta.descricao.includes('Mercado Pago')) cartaoMercado += Number(conta.valorOriginal);
          cartaoTotal += Number(conta.valorOriginal);
        }
        extratoItens.push({ idx: index, conta: conta, isRenda: false });
      }
    }
  });

  const getRendaEfetiva = (chave) => Object.prototype.hasOwnProperty.call(rendasOverrideMesMap, chave)
    ? rendasOverrideMesMap[chave]
    : (rendasFixasMap[chave] || 0);

  rendaValeAlineVal = getRendaEfetiva('Renda_Vale_Aline');
  rendaValeLeoVal = getRendaEfetiva('Renda_Vale_Leo');
  rendaPagAlineVal = getRendaEfetiva('Renda_Pag_Aline') + getRendaEfetiva('Renda_Pensao');
  rendaPagLeoVal = getRendaEfetiva('Renda_Pag_Leo');

  rendaAlineMes = rendaValeAlineVal + rendaPagAlineVal + rendaExtraAlineVal;
  rendaLeoMes = rendaValeLeoVal + rendaPagLeoVal + rendaExtraLeoVal;

  // Renderiza alterações de entrada ativas apenas para este mês
  const chavesAlteradas = Object.keys(rendasOverrideMesMap);
  const listaAltEl = document.getElementById('listaAlteracoesEntrada');
  if (listaAltEl) {
    if (chavesAlteradas.length === 0) {
      listaAltEl.innerHTML = '';
    } else {
      const mesAbrev = `${meses[mesAtualIndex].substring(0, 3)}/${anoAtual}`;
      listaAltEl.innerHTML = chavesAlteradas.map(chave => {
        const valNovo = rendasOverrideMesMap[chave];
        const valFixo = rendasFixasMap[chave] || 0;
        const nomeLabel = LABELS_RENDA[chave] || chave;
        return `
          <div onclick="abrirModalAlterarEntrada('${chave}', ${mesAtualIndex}, ${anoAtual})" class="flex justify-between items-center bg-amber-50 dark:bg-amber-900/20 p-3 rounded-xl border border-amber-200 dark:border-amber-800/60 cursor-pointer transition-colors hover:bg-amber-100 dark:hover:bg-amber-900/35">
            <div class="min-w-0 pr-2">
              <p class="text-sm font-bold text-amber-800 dark:text-amber-300 truncate">${nomeLabel}</p>
              <p class="text-[10px] text-amber-600 dark:text-amber-400 uppercase font-bold">${mesAbrev} • Fixo: R$ ${valFixo.toFixed(2).replace('.', ',')}</p>
            </div>
            <span class="text-sm font-black text-amber-700 dark:text-amber-300 whitespace-nowrap">R$ ${valNovo.toFixed(2).replace('.', ',')}</span>
          </div>`;
      }).join('');
    }
  }

  let rendasExtrasHTML = '';
  if(rendasExtrasMesAtuais.length === 0) {
      rendasExtrasHTML = '<p class="text-xs text-gray-400 italic">Nenhuma entrada extra adicionada neste mês.</p>';
  } else {
      rendasExtrasMesAtuais.forEach(item => {
         rendasExtrasHTML += `
           <div onclick="abrirAcaoItem(${item.idx})" class="flex justify-between items-center bg-emerald-50 dark:bg-emerald-900/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-800/50 cursor-pointer transition-colors hover:bg-emerald-100 dark:hover:bg-emerald-900/40">
              <div>
                 <p class="text-sm font-bold text-emerald-800 dark:text-emerald-300">${item.conta.descricao}</p>
                 <p class="text-[10px] text-emerald-600 dark:text-emerald-500 uppercase">${item.conta.divisao}</p>
              </div>
              <span class="text-sm font-black text-emerald-600 dark:text-emerald-400">+ R$ ${Number(item.conta.valorOriginal).toFixed(2).replace('.',',')}</span>
           </div>`;
      });
  }
  document.getElementById('listaRendasExtras').innerHTML = rendasExtrasHTML;

  let tetoA = tetoAlineMes > 0 ? tetoAlineMes : rendaAlineMes;
  let tetoL = tetoLeoMes > 0 ? tetoLeoMes : rendaLeoMes;
  let livreAline = tetoA - gastosAlineMes; 
  let livreLeo = tetoL - gastosLeoMes;

  document.getElementById('homeEntradasAline').innerText = rendaAlineMes.toFixed(2).replace('.',',');
  document.getElementById('homeGastosAline').innerText = gastosAlineMes.toFixed(2).replace('.',',');
  document.getElementById('homeSaldoAline').innerText = livreAline.toFixed(2).replace('.',',');
  document.getElementById('homeLabelSaldoAline').className = livreAline < 0 ? 'text-[10px] text-red-500 font-bold uppercase' : 'text-[10px] text-emerald-500 font-bold uppercase';
  document.getElementById('homeSaldoAlineContainer').className = livreAline < 0 ? 'text-red-500 font-black text-xs whitespace-nowrap' : 'text-emerald-500 font-black text-xs whitespace-nowrap';

  document.getElementById('homeEntradasLeo').innerText = rendaLeoMes.toFixed(2).replace('.',',');
  document.getElementById('homeGastosLeo').innerText = gastosLeoMes.toFixed(2).replace('.',',');
  document.getElementById('homeSaldoLeo').innerText = livreLeo.toFixed(2).replace('.',',');
  document.getElementById('homeLabelSaldoLeo').className = livreLeo < 0 ? 'text-[10px] text-red-500 font-bold uppercase' : 'text-[10px] text-emerald-500 font-bold uppercase';
  document.getElementById('homeSaldoLeoContainer').className = livreLeo < 0 ? 'text-red-500 font-black text-xs whitespace-nowrap' : 'text-emerald-500 font-black text-xs whitespace-nowrap';
  
  document.getElementById('listaValeAline').innerHTML = getTop5HTML(dictValeAline);
  document.getElementById('listaValeLeo').innerHTML = getTop5HTML(dictValeLeo);
  document.getElementById('listaPagAline').innerHTML = getTop5HTML(dictPagAline);
  document.getElementById('listaPagLeo').innerHTML = getTop5HTML(dictPagLeo);
  document.getElementById('valeAline').innerText = valeAline.toFixed(2).replace('.', ',');
  document.getElementById('valeLeo').innerText = valeLeo.toFixed(2).replace('.', ',');
  document.getElementById('valeTotal').innerText = valeTotal.toFixed(2).replace('.', ',');
  document.getElementById('pagAline').innerText = pagAline.toFixed(2).replace('.', ',');
  document.getElementById('pagLeo').innerText = pagLeo.toFixed(2).replace('.', ',');
  document.getElementById('pagTotal').innerText = pagTotal.toFixed(2).replace('.', ',');

  // Resumo Entrada / Gasto (a pagar) / Livre / Já Pago por período (Vale e Pagamento)
  let valeRestanteAline = Math.max(0, valeAline - valePagoAline);
  let valeRestanteLeo = Math.max(0, valeLeo - valePagoLeo);
  let valeLivreAline = rendaValeAlineVal - valeAline;
  let valeLivreLeo = rendaValeLeoVal - valeLeo;

  let pagEntAlineTotal = rendaPagAlineVal + rendaExtraAlineVal;
  let pagEntLeoTotal = rendaPagLeoVal + rendaExtraLeoVal;
  let pagRestanteAline = Math.max(0, pagAline - pagPagoAline);
  let pagRestanteLeo = Math.max(0, pagLeo - pagPagoLeo);
  let pagLivreAline = pagEntAlineTotal - pagAline;
  let pagLivreLeo = pagEntLeoTotal - pagLeo;

  document.getElementById('valeEntradaAline').innerText = rendaValeAlineVal.toFixed(2).replace('.', ',');
  document.getElementById('valeGastoAline').innerText = valeRestanteAline.toFixed(2).replace('.', ',');
  document.getElementById('valeLivreAline').innerText = valeLivreAline.toFixed(2).replace('.', ',');
  document.getElementById('valeJaPagoAline').innerText = valePagoAline.toFixed(2).replace('.', ',');
  document.getElementById('valeLabelLivreAline').className = valeLivreAline < 0 ? 'text-[9px] text-red-500 font-bold uppercase' : 'text-[9px] text-emerald-500 font-bold uppercase';
  document.getElementById('valeLivreAlineContainer').className = valeLivreAline < 0 ? 'text-red-500 font-black text-[11px] whitespace-nowrap' : 'text-emerald-500 font-black text-[11px] whitespace-nowrap';

  document.getElementById('valeEntradaLeo').innerText = rendaValeLeoVal.toFixed(2).replace('.', ',');
  document.getElementById('valeGastoLeo').innerText = valeRestanteLeo.toFixed(2).replace('.', ',');
  document.getElementById('valeLivreLeo').innerText = valeLivreLeo.toFixed(2).replace('.', ',');
  document.getElementById('valeJaPagoLeo').innerText = valePagoLeo.toFixed(2).replace('.', ',');
  document.getElementById('valeLabelLivreLeo').className = valeLivreLeo < 0 ? 'text-[9px] text-red-500 font-bold uppercase' : 'text-[9px] text-emerald-500 font-bold uppercase';
  document.getElementById('valeLivreLeoContainer').className = valeLivreLeo < 0 ? 'text-red-500 font-black text-[11px] whitespace-nowrap' : 'text-emerald-500 font-black text-[11px] whitespace-nowrap';

  document.getElementById('pagEntradaAline').innerText = pagEntAlineTotal.toFixed(2).replace('.', ',');
  document.getElementById('pagGastoAline').innerText = pagRestanteAline.toFixed(2).replace('.', ',');
  document.getElementById('pagLivreAline').innerText = pagLivreAline.toFixed(2).replace('.', ',');
  document.getElementById('pagJaPagoAline').innerText = pagPagoAline.toFixed(2).replace('.', ',');
  document.getElementById('pagLabelLivreAline').className = pagLivreAline < 0 ? 'text-[9px] text-red-500 font-bold uppercase' : 'text-[9px] text-emerald-500 font-bold uppercase';
  document.getElementById('pagLivreAlineContainer').className = pagLivreAline < 0 ? 'text-red-500 font-black text-[11px] whitespace-nowrap' : 'text-emerald-500 font-black text-[11px] whitespace-nowrap';

  document.getElementById('pagEntradaLeo').innerText = pagEntLeoTotal.toFixed(2).replace('.', ',');
  document.getElementById('pagGastoLeo').innerText = pagRestanteLeo.toFixed(2).replace('.', ',');
  document.getElementById('pagLivreLeo').innerText = pagLivreLeo.toFixed(2).replace('.', ',');
  document.getElementById('pagJaPagoLeo').innerText = pagPagoLeo.toFixed(2).replace('.', ',');
  document.getElementById('pagLabelLivreLeo').className = pagLivreLeo < 0 ? 'text-[9px] text-red-500 font-bold uppercase' : 'text-[9px] text-emerald-500 font-bold uppercase';
  document.getElementById('pagLivreLeoContainer').className = pagLivreLeo < 0 ? 'text-red-500 font-black text-[11px] whitespace-nowrap' : 'text-emerald-500 font-black text-[11px] whitespace-nowrap';

  atualizarBotaoPagoPeriodo('btnPagoVale', valeQtdContas, valeQtdPagas);
  atualizarBotaoPagoPeriodo('btnPagoPag', pagQtdContas, pagQtdPagas);
  document.getElementById('cartaoNubank').innerText = cartaoNubank.toFixed(2).replace('.', ',');
  document.getElementById('cartaoItau').innerText = cartaoItau.toFixed(2).replace('.', ',');
  document.getElementById('cartaoMercado').innerText = cartaoMercado.toFixed(2).replace('.', ',');
  document.getElementById('cartaoTotal').innerText = cartaoTotal.toFixed(2).replace('.', ',');

  let transacoesHTML = '';
  if(extratoItens.length === 0) {
     transacoesHTML = '<p class="text-center text-gray-500 text-sm mt-5">Nenhuma movimentação neste mês.</p>';
  } else {
     extratoItens.reverse().forEach(item => {
        let iconeTransacao = item.conta.tipo === 'cartao' ? '💳' : (item.conta.tipo === 'moradia' ? '🏠' : '📝');
        let corValor = "text-red-500"; let sinal = "-"; let descPeriodo = item.conta.periodo;
        
        let badgeFixa = item.conta.descricao.includes('(Fixo') ? '<span class="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">🔄 FIXA</span>' : '';
        let labelExibicao = item.conta.descricao.replace(/\s\(Fixo.*\)/, '');

        let estaPago = !item.isRenda && isContaPagaNoMes(item.conta, setPagosMes);
        if (item.isRenda) { iconeTransacao = '💵'; corValor = "text-emerald-500"; sinal = "+"; descPeriodo = "Renda Extra"; }
        
        let classeCardExtrato = estaPago
          ? 'bg-white dark:bg-gray-800 p-3 rounded-xl shadow-sm border-2 border-emerald-500 flex items-center justify-between cursor-pointer mb-3 transition-colors'
          : 'bg-white dark:bg-gray-800 p-3 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between cursor-pointer mb-3 transition-colors';
        
        let seloPagoExtrato = estaPago
          ? '<div class="mt-1 flex justify-end"><span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border border-emerald-600 bg-emerald-100 text-emerald-800 dark:bg-emerald-200 dark:border-emerald-500 dark:text-emerald-900">PAGO</span></div>'
          : '';

        transacoesHTML += `
          <div onclick="abrirAcaoItem(${item.idx})" class="${classeCardExtrato}">
            <div class="flex items-center gap-3 min-w-0 pr-2">
              <div class="text-2xl flex-shrink-0">${iconeTransacao}</div>
              <div class="min-w-0">
                <p class="font-bold text-gray-800 dark:text-gray-200 text-sm break-words">${labelExibicao} ${badgeFixa}</p>
                <p class="text-[10px] text-gray-500 uppercase">${item.conta.divisao} • ${descPeriodo}</p>
              </div>
            </div>
            <div class="text-right flex-shrink-0">
               <p class="font-bold ${corValor} text-sm whitespace-nowrap">${sinal} R$ ${Number(item.conta.valorOriginal).toFixed(2).replace('.',',')}</p>
               ${seloPagoExtrato}
            </div>
          </div>`;
     });
  }
  document.getElementById('listaTransacoes').innerHTML = transacoesHTML;

  document.getElementById('poupAline').innerText = poupAline.toFixed(2).replace('.', ',');
  document.getElementById('poupLeo').innerText = poupLeo.toFixed(2).replace('.', ',');
  document.getElementById('poupTotal').innerText = `R$ ${poupTotal.toFixed(2).replace('.', ',')}`;
  let numeroMeta = Math.ceil(poupTotal / 5000) || 1;
  let valorMetaAtual = numeroMeta * 5000;
  let porcentagem = Math.min((poupTotal / valorMetaAtual) * 100, 100);
  document.getElementById('poupTextoMeta').innerText = `${numeroMeta}ª META: R$ ${valorMetaAtual.toLocaleString('pt-BR')}`;
  document.getElementById('poupBarra').style.width = `${porcentagem}%`;

  saldosFixosDict = { 'Pão': saldoPao, 'Ração': saldoRacao, 'Gasolina': saldoGasolina };
  let totalOutrosSaldo = Object.values(saldosOutrosDict).reduce((acc, item) => acc + (Number(item.valor) || 0), 0);
  let totalTodosSaldos = saldoPao + saldoRacao + saldoGasolina + totalOutrosSaldo;
  document.getElementById('saldoPao').innerText = saldoPao.toFixed(2).replace('.', ',');
  document.getElementById('saldoRacao').innerText = saldoRacao.toFixed(2).replace('.', ',');
  document.getElementById('saldoGasolina').innerText = saldoGasolina.toFixed(2).replace('.', ',');
  document.getElementById('saldoOutros').innerText = totalTodosSaldos.toFixed(2).replace('.', ',');
  document.getElementById('dataUltimoSaldo').innerText = `Atualizado em ${ultimaDataSaldo}`;

  renderizarGraficos();
  preencherSubItensResumo(); 
}

function renderizarGraficos() {
   if (abaAtual !== 0) return; 
   const corGastos = '#ef4444'; const corLivre = '#10b981';
   let tetoA = tetoAlineMes > 0 ? tetoAlineMes : rendaAlineMes; 
   let restanteTetoA = Math.max(0, tetoA - gastosAlineMes); 
   const ctxAline = document.getElementById('chartAline').getContext('2d');
   if(chartAlineInst) chartAlineInst.destroy();
   chartAlineInst = new Chart(ctxAline, { type: 'doughnut', data: { datasets: [{ data: [gastosAlineMes, restanteTetoA], backgroundColor: [corGastos, corLivre], borderWidth: 0 }] }, options: { cutout: '75%', responsive: true, maintainAspectRatio: false, plugins: { tooltip: { enabled: false } } } });

   let tetoL = tetoLeoMes > 0 ? tetoLeoMes : rendaLeoMes; 
   let restanteTetoL = Math.max(0, tetoL - gastosLeoMes); 
   const ctxLeo = document.getElementById('chartLeo').getContext('2d');
   if(chartLeoInst) chartLeoInst.destroy();
   chartLeoInst = new Chart(ctxLeo, { type: 'doughnut', data: { datasets: [{ data: [gastosLeoMes, restanteTetoL], backgroundColor: [corGastos, corLivre], borderWidth: 0 }] }, options: { cutout: '75%', responsive: true, maintainAspectRatio: false, plugins: { tooltip: { enabled: false } } } });
}

// ================= COMUNICAÇÃO COM PLANILHA (FILA RÁPIDA & PERSISTENTE) =================

function carregarFilaLocal() {
  try {
    const salvo = localStorage.getItem(STORAGE_FILA_KEY);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed)) filaSync = parsed;
    }
  } catch (e) { filaSync = []; }
}

function salvarFilaLocal() {
  try {
    if (filaSync.length === 0) localStorage.removeItem(STORAGE_FILA_KEY);
    else localStorage.setItem(STORAGE_FILA_KEY, JSON.stringify(filaSync));
  } catch (e) {}
}

window.addEventListener('beforeunload', (e) => {
  if (filaSync.length > 0 || syncEmAndamento) {
    e.preventDefault();
    e.returnValue = '';
  }
});

function sincronizarAoVoltarProApp() {
  if (filaSync.length > 0) {
    if (!syncEmAndamento) processarFilaSync();
    if (contas.length === 0) buscarDadosDaPlanilha({ forcarMesmoComFila: true, silencioso: false });
    return;
  }
  const agora = Date.now();
  if (agora - ultimaSyncLeitura > 8000) {
    buscarDadosDaPlanilha({ silencioso: dadosCarregados });
  }
}

window.addEventListener('online', () => {
  sincronizarAoVoltarProApp();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    sincronizarAoVoltarProApp();
  }
});

window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    sincronizarAoVoltarProApp();
  }
});

async function iniciarAppComFila() {
  document.getElementById('mesAtual').innerText = meses[mesAtualIndex];
  document.getElementById('anoAtual').innerText = anoAtual;

  // 1. Exibe instantaneamente os dados do cache local (0ms)
  const tinhaCache = carregarCacheContas();
  if (tinhaCache) {
    atualizarTela();
  }

  // 2. Carrega fila pendente sem bloquear a exibição ou leitura de dados
  carregarFilaLocal();
  if (filaSync.length > 0) {
    syncTotalLote = filaSync.length;
    syncConcluidosLote = 0;
    processarFilaSync(); // Executa em paralelo, sem travar a tela
    if (!tinhaCache) {
      // Primeira abertura sem cache local: busca da planilha imediatamente para não ficar zerado
      buscarDadosDaPlanilha({ forcarMesmoComFila: true, silencioso: true });
    }
  } else {
    // 3. Sem fila pendente: sincroniza automaticamente em segundo plano para trazer os dados mais recentes
    buscarDadosDaPlanilha({ silencioso: tinhaCache });
  }
}

function atualizarBannerSync(estado = 'sync', textoCustom = '') {
  const banner = document.getElementById('syncBanner');
  const txt = document.getElementById('syncBannerTexto');
  const pct = document.getElementById('syncBannerPct');
  const barra = document.getElementById('syncBannerBarra');
  if (!banner) return;

  if (syncHideTimer) { clearTimeout(syncHideTimer); syncHideTimer = null; }

  if (estado === 'hide') {
    if (filaSync.length === 0 && !syncEmAndamento) {
      banner.classList.add('escondido');
    }
    return;
  }

  if (estado === 'loading') {
    banner.classList.remove('escondido');
    txt.innerText = textoCustom || '☁️ Carregando seus dados...';
    pct.innerText = '...';
    barra.style.width = '45%';
    return;
  }

  if (estado === 'done') {
    banner.classList.remove('escondido');
    txt.innerText = textoCustom || '✅ Tudo salvo na nuvem!';
    pct.innerText = '100%';
    barra.style.width = '100%';
    syncHideTimer = setTimeout(() => {
      if (filaSync.length === 0 && !syncEmAndamento) {
        banner.classList.add('escondido');
      }
    }, 1800);
    return;
  }

  if (estado === 'retry') {
    banner.classList.remove('escondido');
    txt.innerText = textoCustom || '⏳ Reconectando com a planilha...';
    return;
  }

  if (filaSync.length > 0 || syncEmAndamento) {
    banner.classList.remove('escondido');
    const total = Math.max(syncTotalLote, syncConcluidosLote + filaSync.length, 1);
    const feitos = Math.min(syncConcluidosLote, total);
    const perc = Math.round((feitos / total) * 100);
    const rotulo = (filaSync[0] && filaSync[0].rotulo) ? filaSync[0].rotulo : 'Sincronizando';
    txt.innerText = total > 1 ? `☁️ ${rotulo} (${feitos}/${total})...` : `☁️ ${rotulo}...`;
    pct.innerText = `${perc}%`;
    barra.style.width = `${Math.max(perc, 8)}%`;
  } else {
    banner.classList.add('escondido');
  }
}

async function fetchComRetry(url, options, retries = 5) {
    for (let i = 0; i < retries; i++) {
        try {
            let response = await fetch(url, options);
            if (response.ok) return response;
        } catch (e) {}
        if (i >= 1) atualizarBannerSync('retry', `⏳ Tentando novamente (${i + 1}/${retries})...`);
        await new Promise(r => setTimeout(r, 300 * (i + 1)));
    }
    throw new Error('Falha de conexão após retentativas');
}

function enfileirarSync(payloads, rotulo = 'Salvando') {
  if (!Array.isArray(payloads) || payloads.length === 0) return;
  dadosCarregados = true;
  salvarCacheContas();
  if (!syncEmAndamento && filaSync.length === 0) {
    syncTotalLote = 0;
    syncConcluidosLote = 0;
  }
  payloads.forEach(p => filaSync.push({ payload: p, rotulo }));
  syncTotalLote += payloads.length;
  salvarFilaLocal();
  atualizarBannerSync('sync');
  if (!syncEmAndamento) {
    processarFilaSync();
  }
}

async function processarFilaSync() {
  if (syncEmAndamento) return;
  syncEmAndamento = true;
  atualizarBannerSync('sync');

  while (filaSync.length > 0) {
    if (!navigator.onLine) {
      atualizarBannerSync('retry', '📡 Sem internet — aguardando conexão...');
      await new Promise(r => setTimeout(r, 2000));
      continue;
    }

    const item = filaSync[0];
    try {
      await fetchComRetry(URL_PLANILHA, { method: "POST", body: JSON.stringify(item.payload) });
      filaSync.shift();
      syncConcluidosLote++;
      salvarFilaLocal();
      atualizarBannerSync('sync');
      if (filaSync.length > 0) {
        await new Promise(r => setTimeout(r, 25)); // Intervalo mínimo seguro pós-confirmação
      }
    } catch (e) {
      atualizarBannerSync('retry', '⚠️ Conexão instável — tentando novamente...');
      await new Promise(r => setTimeout(r, 2000));
    }
  }

  syncEmAndamento = false;
  syncTotalLote = 0;
  syncConcluidosLote = 0;
  salvarFilaLocal();
  atualizarBannerSync('done');
  // Reconcilia silenciosamente com a planilha após terminar o envio
  buscarDadosDaPlanilha({ silencioso: true });
}

// ================= DADOS: RENDAS, TETOS E RESUMOS =================
async function salvarRendasFixas() {
  const btn = document.getElementById('btnSalvarRendas');
  const novasRendas = [
    { desc: 'Renda_Vale_Aline', val: document.getElementById('rendaValeAline').value },
    { desc: 'Renda_Vale_Leo', val: document.getElementById('rendaValeLeo').value },
    { desc: 'Renda_Pag_Aline', val: document.getElementById('rendaPagAline').value },
    { desc: 'Renda_Pag_Leo', val: document.getElementById('rendaPagLeo').value },
    { desc: 'Renda_Pensao', val: document.getElementById('rendaPensao').value }
  ];

  let anterioresMap = {};
  contas.forEach(c => {
    if (c.tipo === 'renda' && c.descricao.startsWith('Renda_')) {
      anterioresMap[c.descricao] = Number(c.valorOriginal);
    }
  });

  contas = contas.filter(c => !(c.tipo === 'renda' && c.descricao.startsWith('Renda_')));
  let opsSync = [];

  for (let r of novasRendas) {
    let valFloat = parseFloat(r.val.replace(',', '.'));
    let tinhaAntes = Object.prototype.hasOwnProperty.call(anterioresMap, r.desc);
    let valAntes = anterioresMap[r.desc];

    if (!isNaN(valFloat)) {
      let obj = { tipo: 'renda', descricao: r.desc, divisao: 'nenhuma', periodo: 'mensal', mes: 99, ano: 9999, valorOriginal: valFloat, valorAline: 0, valorLeo: 0 };
      contas.push(obj);
      if (!tinhaAntes || valAntes !== valFloat) {
        if (tinhaAntes) opsSync.push({ acao: 'excluir', descricao: r.desc, mes: 99, ano: 9999, modo: 'apenas_este' });
        opsSync.push(obj);
      }
    } else if (tinhaAntes) {
      opsSync.push({ acao: 'excluir', descricao: r.desc, mes: 99, ano: 9999, modo: 'apenas_este' });
    }
  }

  atualizarTela();
  if (opsSync.length > 0) enfileirarSync(opsSync, 'Salvando entradas');
  btn.innerText = "Salvo!";
  setTimeout(() => { btn.innerText = "Salvar Entradas Fixas"; }, 2000);
}

async function salvarTetoFixas() {
  const btn = document.getElementById('btnSalvarTeto');
  const novosTetos = [
    { desc: 'Teto_Aline', val: document.getElementById('tetoAline').value },
    { desc: 'Teto_Leo', val: document.getElementById('tetoLeo').value }
  ];

  let anterioresMap = {};
  contas.forEach(c => {
    if (c.tipo === 'renda' && c.descricao.startsWith('Teto_')) {
      anterioresMap[c.descricao] = Number(c.valorOriginal);
    }
  });

  contas = contas.filter(c => !(c.tipo === 'renda' && c.descricao.startsWith('Teto_')));
  let opsSync = [];

  for (let r of novosTetos) {
    let valFloat = parseFloat(r.val.replace(',', '.'));
    let tinhaAntes = Object.prototype.hasOwnProperty.call(anterioresMap, r.desc);
    let valAntes = anterioresMap[r.desc];

    if (!isNaN(valFloat)) {
      let obj = { tipo: 'renda', descricao: r.desc, divisao: 'nenhuma', periodo: 'mensal', mes: 99, ano: 9999, valorOriginal: valFloat, valorAline: 0, valorLeo: 0 };
      contas.push(obj);
      if (!tinhaAntes || valAntes !== valFloat) {
        if (tinhaAntes) opsSync.push({ acao: 'excluir', descricao: r.desc, mes: 99, ano: 9999, modo: 'apenas_este' });
        opsSync.push(obj);
      }
    } else if (tinhaAntes) {
      opsSync.push({ acao: 'excluir', descricao: r.desc, mes: 99, ano: 9999, modo: 'apenas_este' });
    }
  }

  atualizarTela();
  if (opsSync.length > 0) enfileirarSync(opsSync, 'Salvando teto');
  btn.innerText = "Salvo!";
  setTimeout(() => { btn.innerText = "Salvar Teto de Gastos"; }, 2000);
}

function abrirModalRendaExtra() { document.getElementById('rendaExtraDesc').value = ''; document.getElementById('rendaExtraValor').value = ''; document.getElementById('rendaExtraParcelas').value = '1'; document.getElementById('modalRendaExtra').classList.remove('escondido'); }
function fecharModalRendaExtra() { document.getElementById('modalRendaExtra').classList.add('escondido'); }

async function salvarRendaExtra() {
    let divisao = document.getElementById('rendaExtraPessoa').value; let desc = document.getElementById('rendaExtraDesc').value; let valor = parseFloat(document.getElementById('rendaExtraValor').value.replace(',', '.')); let parc = parseInt(document.getElementById('rendaExtraParcelas').value) || 1;
    if(!desc || isNaN(valor)) return alert("Preencha a descrição e o valor!");
    
    let geradas = [];
    for (let i = 0; i < parc; i++) {
        let mD = (mesAtualIndex + i) % 12; let aD = anoAtual + Math.floor((mesAtualIndex + i) / 12);
        let descF = desc; if (parc > 1) descF = `${descF} (${i + 1}/${parc})`;
        let nc = { tipo: 'renda_extra', descricao: descF, divisao: divisao, periodo: 'mensal', mes: mD, ano: aD, valorOriginal: valor, valorAline: 0, valorLeo: 0 };
        if (nc.divisao === 'ambos') { nc.valorAline = valor / 2; nc.valorLeo = valor / 2; } else if (nc.divisao === 'aline') { nc.valorAline = valor; } else { nc.valorLeo = valor; }
        geradas.push(nc);
    }
    contas.push(...geradas);
    fecharModalRendaExtra();
    atualizarTela();
    enfileirarSync(geradas, 'Salvando entrada');
}

function popularSeletoresMesAnoAlterarEntrada(mesPre, anoPre) {
  const selMes = document.getElementById('altEntradaMes');
  const selAno = document.getElementById('altEntradaAno');
  if (selMes) {
    selMes.innerHTML = meses.map((m, idx) => `<option value="${idx}">${m}</option>`).join('');
    selMes.value = String(mesPre);
  }
  if (selAno) {
    const anoBase = new Date().getFullYear();
    const minAno = Math.min(anoBase - 1, anoPre - 1);
    const maxAno = Math.max(anoBase + 5, anoPre + 2);
    let anosHTML = '';
    for (let a = minAno; a <= maxAno; a++) {
      anosHTML += `<option value="${a}">${a}</option>`;
    }
    selAno.innerHTML = anosHTML;
    selAno.value = String(anoPre);
  }
}

function atualizarInfoAlterarEntrada() {
  const mesSel = parseInt(document.getElementById('altEntradaMes').value, 10);
  const anoSel = parseInt(document.getElementById('altEntradaAno').value, 10);
  const tipoSel = document.getElementById('altEntradaTipo').value;
  const infoEl = document.getElementById('altEntradaInfoFixo');
  const inputVal = document.getElementById('altEntradaValor');
  const btnRestaurar = document.getElementById('btnRestaurarEntradaFixa');

  const itemFixo = contas.find(c => c.tipo === 'renda' && c.descricao === tipoSel);
  const valFixo = itemFixo ? (Number(itemFixo.valorOriginal) || 0) : 0;

  const overrides = contas.filter(c => c.tipo === 'renda_mes' && c.descricao === tipoSel && Number(c.mes) === mesSel && Number(c.ano) === anoSel);
  const overrideAtual = overrides.length > 0 ? overrides[overrides.length - 1] : null;
  const mesNome = `${meses[mesSel]}/${anoSel}`;

  if (overrideAtual) {
    const valOverride = Number(overrideAtual.valorOriginal) || 0;
    infoEl.innerText = `Alterado em ${mesNome}: R$ ${valOverride.toFixed(2).replace('.', ',')} (Fixo padrão: R$ ${valFixo.toFixed(2).replace('.', ',')})`;
    inputVal.value = valOverride;
    if (btnRestaurar) btnRestaurar.classList.remove('escondido');
  } else {
    infoEl.innerText = `Valor fixo padrão atual: R$ ${valFixo.toFixed(2).replace('.', ',')}`;
    inputVal.value = '';
    inputVal.placeholder = `Fixo: R$ ${valFixo.toFixed(2).replace('.', ',')}`;
    if (btnRestaurar) btnRestaurar.classList.add('escondido');
  }
}

function abrirModalAlterarEntrada(tipoPre = null, mesPre = null, anoPre = null) {
  const m = (mesPre !== null && mesPre !== undefined) ? mesPre : mesAtualIndex;
  const a = (anoPre !== null && anoPre !== undefined) ? anoPre : anoAtual;
  popularSeletoresMesAnoAlterarEntrada(m, a);
  if (tipoPre && LABELS_RENDA[tipoPre]) {
    document.getElementById('altEntradaTipo').value = tipoPre;
  }
  atualizarInfoAlterarEntrada();
  document.getElementById('modalAlterarEntrada').classList.remove('escondido');
}

function fecharModalAlterarEntrada() {
  document.getElementById('modalAlterarEntrada').classList.add('escondido');
}

async function salvarAlteracaoEntrada() {
  const mesSel = parseInt(document.getElementById('altEntradaMes').value, 10);
  const anoSel = parseInt(document.getElementById('altEntradaAno').value, 10);
  const tipoSel = document.getElementById('altEntradaTipo').value;
  const valRaw = document.getElementById('altEntradaValor').value.trim();
  const valFloat = parseFloat(valRaw.replace(',', '.'));

  if (valRaw === '' || isNaN(valFloat) || valFloat < 0) {
    return alert("Digite um valor válido (pode ser 0 se não houver recebimento neste mês)!");
  }

  const antigos = contas.filter(c => c.tipo === 'renda_mes' && c.descricao === tipoSel && Number(c.mes) === mesSel && Number(c.ano) === anoSel);
  contas = contas.filter(c => !(c.tipo === 'renda_mes' && c.descricao === tipoSel && Number(c.mes) === mesSel && Number(c.ano) === anoSel));

  const novoOverride = {
    tipo: 'renda_mes',
    descricao: tipoSel,
    divisao: 'nenhuma',
    periodo: 'mensal',
    mes: mesSel,
    ano: anoSel,
    valorOriginal: valFloat,
    valorAline: 0,
    valorLeo: 0
  };
  contas.push(novoOverride);

  fecharModalAlterarEntrada();
  atualizarTela();

  let opsSync = antigos.map(old => ({ acao: 'excluir', descricao: old.descricao, mes: old.mes, ano: old.ano, modo: 'apenas_este' }));
  opsSync.push(novoOverride);
  enfileirarSync(opsSync, 'Alterando entrada');
}

async function removerAlteracaoEntrada() {
  const mesSel = parseInt(document.getElementById('altEntradaMes').value, 10);
  const anoSel = parseInt(document.getElementById('altEntradaAno').value, 10);
  const tipoSel = document.getElementById('altEntradaTipo').value;
  const nomeLabel = LABELS_RENDA[tipoSel] || tipoSel;

  if (!confirm(`Restaurar "${nomeLabel}" em ${meses[mesSel]}/${anoSel} para o valor fixo padrão?`)) return;

  const antigos = contas.filter(c => c.tipo === 'renda_mes' && c.descricao === tipoSel && Number(c.mes) === mesSel && Number(c.ano) === anoSel);
  contas = contas.filter(c => !(c.tipo === 'renda_mes' && c.descricao === tipoSel && Number(c.mes) === mesSel && Number(c.ano) === anoSel));

  fecharModalAlterarEntrada();
  atualizarTela();

  if (antigos.length > 0) {
    enfileirarSync(antigos.map(old => ({ acao: 'excluir', descricao: old.descricao, mes: old.mes, ano: old.ano, modo: 'apenas_este' })), 'Restaurando entrada');
  }
}

function preencherSubItensResumo() {
  const tipo = document.getElementById('resumoTipoSel').value; const subSelect = document.getElementById('resumoSubItemSel'); const valorAtual = subSelect.value; 
  subSelect.innerHTML = '<option value="todos">Qualquer item (Todos)</option>';
  if (tipo === 'todos') return;
  let descricoes = new Set(); let ignorar = ['renda', 'renda_mes', 'saldo', 'poupanca', 'renda_extra', 'pago'];
  let dataAtualView = anoAtual * 12 + mesAtualIndex;
  
  contas.forEach(c => {
      let isFixa = c.descricao.includes('(Fixo');
      let dataConta = Number(c.ano) * 12 + Number(c.mes);
      let ehFuturo = false;
      
      if (!isFixa) {
          ehFuturo = (dataConta >= dataAtualView);
      } else {
          let dataFim = 999999;
          let matchFim = c.descricao.match(/\(Fixo até (\d{2})\/(\d{4})\)/);
          if (matchFim) dataFim = parseInt(matchFim[2]) * 12 + (parseInt(matchFim[1]) - 1);
          ehFuturo = (dataFim >= dataAtualView);
      }

      if (ehFuturo && (tipo === 'todos' ? !ignorar.includes(c.tipo) : c.tipo === tipo)) {
          let descBase = c.descricao.replace(/\s\(\d+\/\d+\)$/, '').replace(/\s\(Fixo.*\)/, ''); 
          if (tipo === 'cartao') { if (descBase.includes('Nubank')) descricoes.add('Nubank'); else if (descBase.includes('Itaú')) descricoes.add('Itaú'); else if (descBase.includes('Mercado Pago')) descricoes.add('Mercado Pago'); else if (descBase.includes('Mercado Livre')) descricoes.add('Mercado Livre'); else descricoes.add(descBase); } else { descricoes.add(descBase); }
      }
  });
  Array.from(descricoes).sort().forEach(d => { let selected = (d === valorAtual) ? 'selected' : ''; subSelect.innerHTML += `<option value="${d}" ${selected}>${d}</option>`; });
}

function gerarResumoDividas() {
  const tipoSel = document.getElementById('resumoTipoSel').value; const subSel = document.getElementById('resumoSubItemSel').value; const pessoaSel = document.getElementById('resumoPessoaSel').value; 
  let ignorar = ['renda', 'renda_mes', 'saldo', 'poupanca', 'renda_extra', 'pago'];
  let dataAtualView = anoAtual * 12 + mesAtualIndex;

  let dividasFuturas = contas.filter(c => {
     if (ignorar.includes(c.tipo)) return false;
     
     let isFixa = c.descricao.includes('(Fixo');
     let dataConta = Number(c.ano) * 12 + Number(c.mes);
     let ehFuturo = false;
      
     if (!isFixa) {
         ehFuturo = (dataConta >= dataAtualView);
     } else {
         let dataFim = 999999;
         let matchFim = c.descricao.match(/\(Fixo até (\d{2})\/(\d{4})\)/);
         if (matchFim) dataFim = parseInt(matchFim[2]) * 12 + (parseInt(matchFim[1]) - 1);
         ehFuturo = (dataFim >= dataAtualView);
     }

     if (!ehFuturo) return false;
     let matchTipo = (tipoSel === 'todos' || c.tipo === tipoSel);
     let matchPessoa = (pessoaSel === 'todos' || c.divisao === pessoaSel);
     let matchSub = true;
     if (subSel !== 'todos') { matchSub = c.descricao.includes(subSel); }
     return matchTipo && matchPessoa && matchSub;
  });

  let totalDivida = 0; let html = '';
  if(dividasFuturas.length === 0) { html = '<p class="text-sm text-emerald-500 font-bold mt-4 text-center">Nenhuma conta ou dívida futura encontrada para este filtro!</p>'; } else {
     dividasFuturas.sort((a,b) => (Number(a.ano) - Number(b.ano)) || (Number(a.mes) - Number(b.mes)));
     
     let grupos = {};
     let ordemGrupos = [];
     dividasFuturas.forEach(c => {
        totalDivida += Number(c.valorOriginal);
        let isFixa = c.descricao.includes('(Fixo');
        let nomeLimpo = c.descricao.replace(/\s*\(\d+\/\d+\)$/, '').replace(/\s*\(Fixo.*\)/, '').trim();
        let chave = nomeLimpo.toLowerCase() + (isFixa ? '_fixa' : '_normal');
        if (!grupos[chave]) {
           grupos[chave] = {
              nome: nomeLimpo,
              total: 0,
              qtd: 0,
              isFixa: isFixa,
              mes: c.mes,
              ano: c.ano
           };
           ordemGrupos.push(chave);
        }
        grupos[chave].total += Number(c.valorOriginal);
        grupos[chave].qtd += 1;
     });

     ordemGrupos.forEach(chave => {
        let g = grupos[chave];
        let badge = g.isFixa 
           ? '<span class="ml-2 text-[10px] font-bold text-indigo-500 bg-indigo-50 px-1 rounded dark:bg-indigo-900/50 dark:text-indigo-300">FIXA MENSAL</span>' 
           : (g.qtd > 1 
               ? `<span class="text-[10px] text-gray-500 uppercase block">${g.qtd} parcelas restantes</span>` 
               : `<span class="text-[10px] text-gray-500 uppercase block">${meses[Number(g.mes)].substring(0,3)}/${g.ano}</span>`);
        
        html += `<div class="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg flex justify-between items-center text-sm border border-gray-200 dark:border-gray-700"><div><p class="font-bold text-gray-800 dark:text-gray-200">${g.nome} ${badge}</p></div><p class="font-bold text-red-500 whitespace-nowrap ml-2">R$ ${g.total.toFixed(2).replace('.',',')}</p></div>`;
     });
     html = `<div class="bg-red-50 dark:bg-red-900/30 p-3 rounded-xl border border-red-200 dark:border-red-800 mb-4 text-center"><p class="text-sm text-red-800 dark:text-red-300 font-bold">Total previsto:</p><p class="text-2xl text-red-600 dark:text-red-400 font-black">R$ ${totalDivida.toFixed(2).replace('.',',')}</p></div>` + html;
  }
  document.getElementById('resultadoResumo').innerHTML = html;
}

// ================= SALDO ATUAL E POUPANÇA =================
function formatarRotuloSaldoOutro(desc) {
  let texto = String(desc || '').trim();
  if (/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(texto)) return texto;
  return `💵 ${texto}`;
}

function popularSelectSaldoItens(itemPreSelecionado = null) {
  const select = document.getElementById('saldoItem');
  let html = `
    <option value="Pão">🥖 Pão</option>
    <option value="Ração">🐕 Ração</option>
    <option value="Gasolina">⛽ Gasolina</option>
  `;
  const chavesOutros = Object.keys(saldosOutrosDict).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  chavesOutros.forEach(desc => {
    const label = formatarRotuloSaldoOutro(desc);
    const valEsc = desc.replace(/"/g, '&quot;');
    html += `<option value="${valEsc}">${label}</option>`;
  });
  select.innerHTML = html;
  if (itemPreSelecionado) select.value = itemPreSelecionado;
}

function obterValorAtualSaldo(item) {
  if (Object.prototype.hasOwnProperty.call(saldosFixosDict, item)) return saldosFixosDict[item];
  if (saldosOutrosDict[item]) return saldosOutrosDict[item].valor;
  return 0;
}

function atualizarPlaceholderSaldo() {
  const select = document.getElementById('saldoItem');
  const inputVal = document.getElementById('saldoValor');
  if (!select || !inputVal) return;
  const valAtual = obterValorAtualSaldo(select.value);
  inputVal.placeholder = `Atual: R$ ${Number(valAtual).toFixed(2).replace('.', ',')}`;
}

function abrirModalSaldo(itemPreSelecionado = null) {
  popularSelectSaldoItens(itemPreSelecionado);
  const inputVal = document.getElementById('saldoValor');
  inputVal.value = '';
  atualizarPlaceholderSaldo();
  document.getElementById('modalSaldo').classList.remove('escondido');
  if (itemPreSelecionado) setTimeout(() => inputVal.focus(), 120);
}
function fecharModalSaldo() { document.getElementById('modalSaldo').classList.add('escondido'); }
function obterDataHoraFormatada() { const d=new Date(); return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()} - ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }

async function salvarNovoSaldo() {
  let item = document.getElementById('saldoItem').value;
  let valor = parseFloat(document.getElementById('saldoValor').value.replace(',', '.'));
  if(isNaN(valor)) return alert("Digite um valor!");

  let antigos = contas.filter(c => c.tipo === 'saldo' && c.descricao === item);
  let novoSaldo = { tipo: 'saldo', descricao: item, divisao: 'ambos', periodo: obterDataHoraFormatada(), mes: mesAtualIndex, ano: anoAtual, valorOriginal: valor, valorAline: 0, valorLeo: 0 };

  contas = contas.filter(c => !(c.tipo === 'saldo' && c.descricao === item));
  contas.push(novoSaldo);
  fecharModalSaldo();
  atualizarTela();

  let opsSync = antigos.map(old => ({ acao: 'excluir', descricao: old.descricao, mes: old.mes, ano: old.ano, modo: 'apenas_este' }));
  opsSync.push(novoSaldo);
  enfileirarSync(opsSync, 'Atualizando saldo');
}

function renderizarEmojisSaldo() {
  const container = document.getElementById('listaEmojisSaldo');
  if (!container) return;
  container.innerHTML = emojisSaldoOpcoes.map(emoji => {
    const ativo = emoji === emojiSaldoSelecionado;
    const cls = ativo
      ? 'bg-emerald-100 dark:bg-emerald-900/50 border-2 border-emerald-500 scale-105'
      : 'bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700';
    return `<button type="button" onclick="selecionarEmojiSaldo('${emoji}')" class="w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${cls}">${emoji}</button>`;
  }).join('');
}

function selecionarEmojiSaldo(emoji) {
  emojiSaldoSelecionado = emoji;
  renderizarEmojisSaldo();
}

function abrirModalAddSaldo() {
  emojiSaldoSelecionado = '💵';
  renderizarEmojisSaldo();
  document.getElementById('addSaldoNome').value = '';
  document.getElementById('addSaldoValor').value = '';
  document.getElementById('modalAddSaldo').classList.remove('escondido');
}

function fecharModalAddSaldo() {
  document.getElementById('modalAddSaldo').classList.add('escondido');
}

async function salvarAddSaldo() {
  let nomeRaw = document.getElementById('addSaldoNome').value.trim();
  let valor = parseFloat(document.getElementById('addSaldoValor').value.replace(',', '.'));
  if (!nomeRaw) return alert("Digite o nome do item!");
  if (isNaN(valor)) return alert("Digite um valor!");

  let nomeLimpoLower = nomeRaw.toLowerCase();
  let descricaoFinal = '';
  if (nomeLimpoLower === 'pão' || nomeLimpoLower === 'pao') descricaoFinal = 'Pão';
  else if (nomeLimpoLower === 'ração' || nomeLimpoLower === 'racao') descricaoFinal = 'Ração';
  else if (nomeLimpoLower === 'gasolina') descricaoFinal = 'Gasolina';
  else if (/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(nomeRaw)) descricaoFinal = nomeRaw;
  else descricaoFinal = `${emojiSaldoSelecionado} ${nomeRaw}`;

  let antigos = contas.filter(c => c.tipo === 'saldo' && c.descricao.toLowerCase() === descricaoFinal.toLowerCase());
  let novoSaldo = { tipo: 'saldo', descricao: descricaoFinal, divisao: 'ambos', periodo: obterDataHoraFormatada(), mes: mesAtualIndex, ano: anoAtual, valorOriginal: valor, valorAline: 0, valorLeo: 0 };

  contas = contas.filter(c => !(c.tipo === 'saldo' && c.descricao.toLowerCase() === descricaoFinal.toLowerCase()));
  contas.push(novoSaldo);
  fecharModalAddSaldo();
  atualizarTela();

  let opsSync = antigos.map(old => ({ acao: 'excluir', descricao: old.descricao, mes: old.mes, ano: old.ano, modo: 'apenas_este' }));
  opsSync.push(novoSaldo);
  enfileirarSync(opsSync, 'Salvando saldo');
}

function abrirModalSaldoOutros() {
  renderizarListaSaldoOutros();
  document.getElementById('modalSaldoOutros').classList.remove('escondido');
}

function fecharModalSaldoOutros() {
  document.getElementById('modalSaldoOutros').classList.add('escondido');
}

function editarSaldoFixoDaLista(nomeFixo) {
  fecharModalSaldoOutros();
  abrirModalSaldo(nomeFixo);
}

function renderizarListaSaldoOutros() {
  const container = document.getElementById('listaSaldoOutrosConteudo');
  const fixos = [
    { chave: 'Pão', rotulo: '🥖 Pão', valor: Number(saldosFixosDict['Pão']) || 0 },
    { chave: 'Ração', rotulo: '🐕 Ração', valor: Number(saldosFixosDict['Ração']) || 0 },
    { chave: 'Gasolina', rotulo: '⛽ Gasolina', valor: Number(saldosFixosDict['Gasolina']) || 0 }
  ];
  const outros = Object.values(saldosOutrosDict).sort((a, b) => a.descricao.localeCompare(b.descricao, 'pt-BR'));

  const totalFixos = fixos.reduce((acc, item) => acc + item.valor, 0);
  const totalOutros = outros.reduce((acc, item) => acc + (Number(item.valor) || 0), 0);
  const totalGeral = totalFixos + totalOutros;
  document.getElementById('saldoOutrosModalTotal').innerText = totalGeral.toFixed(2).replace('.', ',');

  let htmlFixos = fixos.map(item => `
    <div onclick="editarSaldoFixoDaLista('${item.chave}')" class="flex justify-between items-center bg-gray-50 hover:bg-purple-50 dark:bg-gray-800 dark:hover:bg-purple-900/20 p-3 rounded-xl border border-gray-100 dark:border-gray-700 cursor-pointer transition-colors">
      <span class="font-bold text-gray-700 dark:text-gray-300 pr-2">${item.rotulo}:</span>
      <span class="font-black text-gray-900 dark:text-white text-lg whitespace-nowrap">R$ ${item.valor.toFixed(2).replace('.', ',')}</span>
    </div>
  `).join('');

  let htmlOutros = outros.map(item => {
    const rotulo = formatarRotuloSaldoOutro(item.descricao);
    const descEsc = encodeURIComponent(item.descricao);
    return `
      <div onclick="abrirAcaoSaldoOutro('${descEsc}')" class="flex justify-between items-center bg-gray-50 hover:bg-purple-50 dark:bg-gray-800 dark:hover:bg-purple-900/20 p-3 rounded-xl border border-gray-100 dark:border-gray-700 cursor-pointer transition-colors">
        <span class="font-bold text-gray-700 dark:text-gray-300 pr-2">${rotulo}:</span>
        <span class="font-black text-gray-900 dark:text-white text-lg whitespace-nowrap">R$ ${Number(item.valor).toFixed(2).replace('.', ',')}</span>
      </div>`;
  }).join('');

  container.innerHTML = htmlFixos + htmlOutros;
}

function abrirAcaoSaldoOutro(descEncoded) {
  saldoOutroSelecionado = decodeURIComponent(descEncoded);
  document.getElementById('acaoSaldoOutroTitulo').innerText = formatarRotuloSaldoOutro(saldoOutroSelecionado);
  document.getElementById('modalAcaoSaldoOutro').classList.remove('escondido');
}

function fecharAcaoSaldoOutro() {
  document.getElementById('modalAcaoSaldoOutro').classList.add('escondido');
}

function editarSaldoOutroSelecionado() {
  if (!saldoOutroSelecionado) return;
  const alvo = saldoOutroSelecionado;
  fecharAcaoSaldoOutro();
  fecharModalSaldoOutros();
  abrirModalSaldo(alvo);
}

async function excluirSaldoOutroSelecionado() {
  if (!saldoOutroSelecionado) return;
  if (!confirm(`Excluir "${formatarRotuloSaldoOutro(saldoOutroSelecionado)}" dos Saldos?`)) return;

  const alvo = saldoOutroSelecionado;
  const itensParaRemover = contas.filter(c => c.tipo === 'saldo' && c.descricao === alvo);
  contas = contas.filter(c => !(c.tipo === 'saldo' && c.descricao === alvo));

  fecharAcaoSaldoOutro();
  saldoOutroSelecionado = null;
  atualizarTela();
  renderizarListaSaldoOutros();

  if (itensParaRemover.length > 0) {
    enfileirarSync(itensParaRemover.map(item => ({ acao: 'excluir', descricao: item.descricao, mes: item.mes, ano: item.ano, modo: 'apenas_este' })), 'Excluindo saldo');
  }
}

function abrirModalPoupanca() { document.getElementById('poupValor').value = ''; document.getElementById('poupDesc').value = ''; document.getElementById('modalPoupanca').classList.remove('escondido'); }
function fecharModalPoupanca() { document.getElementById('modalPoupanca').classList.add('escondido'); }

async function salvarPoupanca() {
  let divisao = document.getElementById('poupDivisao').value; let valor = parseFloat(document.getElementById('poupValor').value.replace(',', '.')); let desc = document.getElementById('poupDesc').value || "Depósito";
  if(isNaN(valor)) return alert("Digite um valor!");
  let novaPoup = { tipo: 'poupanca', descricao: desc, divisao: divisao, periodo: 'poupanca', mes: mesAtualIndex, ano: anoAtual, valorOriginal: valor, valorAline: 0, valorLeo: 0 };
  if (divisao === 'ambos') { novaPoup.valorAline = valor/2; novaPoup.valorLeo = valor/2; } else if (divisao === 'aline') novaPoup.valorAline = valor; else novaPoup.valorLeo = valor;
  contas.push(novaPoup);
  fecharModalPoupanca();
  atualizarTela();
  enfileirarSync([novaPoup], 'Salvando depósito');
}

// ================= ADICIONAR NOVA CONTA =================

function abrirModal() { tempConta = { tipo: '', descricao: '', valorOriginal: 0, divisao: 'ambos', periodo: '', parcelas: 1, isFixa: false }; document.getElementById('modalAdd').classList.remove('escondido'); renderPasso1(); }
function fecharModal() { document.getElementById('modalAdd').classList.add('escondido'); }
function renderPasso1() { document.getElementById('modalConteudo').innerHTML = `<p class="font-bold text-gray-700 dark:text-gray-300 mb-3">Qual a categoria?</p><button onclick="escolherTipo('moradia')" class="w-full p-4 border dark:border-gray-700 rounded-xl text-left font-bold text-gray-700 dark:text-white mb-3">🏠 Moradia (Meio a meio)</button><button onclick="escolherTipo('cartao')" class="w-full p-4 border dark:border-gray-700 rounded-xl text-left font-bold text-gray-700 dark:text-white mb-3">💳 Cartões</button><button onclick="escolherTipo('outros')" class="w-full p-4 border dark:border-gray-700 rounded-xl text-left font-bold text-gray-700 dark:text-white">📝 Outras Contas</button>`; }
function escolherTipo(tipo) { tempConta.tipo = tipo; if(tipo === 'moradia') tempConta.divisao = 'ambos'; renderPasso2(); }

function renderPasso2() {
  let html = '';
  if(tempConta.tipo==='moradia') { html += `<p class="font-bold text-gray-700 dark:text-gray-300 mb-2">Qual despesa?</p><select id="inputDescSelect" onchange="const t=document.getElementById('inputDescText'); if(this.value==='Outra')t.classList.remove('escondido'); else t.classList.add('escondido');" class="${inputClass} mb-4"><option>Casa 1</option><option>Água</option><option>Energia</option><option>Internet</option><option value="Outra">Outra ?</option></select><input type="text" id="inputDescText" placeholder="Nome da conta..." class="escondido ${inputClass} mb-4">`; }
  else if(tempConta.tipo==='cartao') { html += `<p class="font-bold text-gray-700 dark:text-gray-300 mb-2">Qual Cartão?</p><select id="inputCartaoSelect" class="${inputClass} mb-4"><option value="Itaú" selected>Itaú</option><option value="Nubank">Nubank</option><option value="Mercado Pago">Mercado Pago</option></select><p class="font-bold text-gray-700 dark:text-gray-300 mb-2">O que foi comprado?</p><input type="text" id="inputDescText" placeholder="Ex: Máquina" class="${inputClass} mb-4"><p class="font-bold text-gray-700 dark:text-gray-300 mb-2">Quem vai pagar?</p><select id="inputDivisao" class="${inputClass} mb-4"><option value="ambos">Os dois</option><option value="leo">Só Léo</option><option value="aline">Só Aline</option></select>`; }
  else { html += `<p class="font-bold text-gray-700 dark:text-gray-300 mb-2">Nome da conta:</p><input type="text" id="inputDescText" placeholder="Ex: Açougue..." class="${inputClass} mb-4"><p class="font-bold text-gray-700 dark:text-gray-300 mb-2">De quem é a conta?</p><select id="inputDivisao" class="${inputClass} mb-4"><option value="ambos">Dos dois</option><option value="leo">Só Léo</option><option value="aline">Só Aline</option></select>`; }
  
  html += `
    <label class="flex items-center gap-3 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 p-4 rounded-xl border dark:border-gray-700 mb-4 cursor-pointer transition-colors shadow-sm mt-2">
        <input type="checkbox" id="inputFixo" onchange="document.getElementById('divParcelas').style.display = this.checked ? 'none' : 'block'" class="w-6 h-6 text-indigo-600 rounded focus:ring-indigo-500">
        <span class="font-bold text-gray-700 dark:text-gray-300">🔄 Transformar em Conta Fixa (Todo Mês)</span>
    </label>
    <div id="divParcelas">
        <p class="font-bold text-gray-700 dark:text-gray-300 mb-1">Meses para frente (1 = Só este mês)?</p>
        <input type="number" id="inputParcelas" value="1" min="1" class="${inputClass} mb-4">
    </div>
    <button onclick="irParaPasso3()" class="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold">Avançar ➔</button>`;
  document.getElementById('modalConteudo').innerHTML = html;
}

function irParaPasso3() {
  if (tempConta.tipo === 'moradia') { const s = document.getElementById('inputDescSelect').value; tempConta.descricao = (s === 'Outra') ? document.getElementById('inputDescText').value : s; } 
  else if (tempConta.tipo === 'cartao') { tempConta.descricao = `${document.getElementById('inputCartaoSelect').value} - ${document.getElementById('inputDescText').value}`; tempConta.divisao = document.getElementById('inputDivisao').value; } 
  else { tempConta.descricao = document.getElementById('inputDescText').value; tempConta.divisao = document.getElementById('inputDivisao').value; }
  
  tempConta.isFixa = document.getElementById('inputFixo') ? document.getElementById('inputFixo').checked : false;
  tempConta.parcelas = tempConta.isFixa ? 1 : (parseInt(document.getElementById('inputParcelas').value) || 1);
  
  if(!tempConta.descricao) return alert("Preencha a descrição!");
  
  let tituloValor = tempConta.isFixa ? 'Qual o valor FIXO MENSAL (R$)?' : (tempConta.parcelas > 1 ? 'Valor de CADA parcela (R$):' : 'Qual o valor (R$)?');
  
  let periodoHTML = tempConta.tipo === 'cartao' 
    ? `<select id="inputPeriodo" class="${inputClass} mb-6"><option value="pagamento" selected>Pagamento (Dia 30)</option><option value="vale">Vale (Dia 15)</option></select>` 
    : `<select id="inputPeriodo" class="${inputClass} mb-6"><option value="vale">Vale (Dia 15)</option><option value="pagamento">Pagamento (Dia 30)</option></select>`;
  
  document.getElementById('modalConteudo').innerHTML = `<p class="font-bold text-gray-700 dark:text-gray-300 mb-2">${tituloValor}</p><input type="number" step="0.01" id="inputValor" class="${inputClass} text-xl font-bold mb-5"><p class="font-bold text-gray-700 dark:text-gray-300 mb-3">Vale ou Pagamento?</p>${periodoHTML}<button onclick="salvarContaFinal()" class="w-full bg-emerald-600 text-white p-4 rounded-xl font-extrabold text-lg transition-all" id="btnSalvarLote">Salvar na Nuvem ☁️</button>`;
}

async function salvarContaFinal() {
  const v = parseFloat(document.getElementById('inputValor').value.replace(',', '.')); if(isNaN(v)) return alert("Digite o valor!");
  const p = document.getElementById('inputPeriodo').value; let parc = tempConta.parcelas || 1; let geradas = [];

  for (let i = 0; i < parc; i++) {
    let mD = (mesAtualIndex + i) % 12; let aD = anoAtual + Math.floor((mesAtualIndex + i) / 12);
    let descF = tempConta.descricao; 
    if (parc > 1 && !tempConta.isFixa) descF = `${descF} (${i + 1}/${parc})`;
    if (tempConta.isFixa) descF = `${descF} (Fixo)`;

    let nc = { tipo: tempConta.tipo, descricao: descF, divisao: tempConta.divisao, periodo: p, mes: mD, ano: aD, valorOriginal: v, valorAline: 0, valorLeo: 0 };
    if (nc.divisao === 'ambos') { nc.valorAline = v / 2; nc.valorLeo = v / 2; } else if (nc.divisao === 'aline') nc.valorAline = v; else nc.valorLeo = v;
    geradas.push(nc);
  }
  contas.push(...geradas);
  fecharModal();
  atualizarTela();
  enfileirarSync(geradas, 'Salvando');
}

// ================= DETALHES, ALTERAR E EXCLUIR =================
function verDetalhes(p) {
  ultimoDetalheAberto = p;
  let t = '';
  if (p === 'poupanca') { t = 'Detalhes: POUPANÇA'; contasFiltradasNoModal = contas.filter(c => c.tipo === 'poupanca' && (Number(c.ano) < anoAtual || (Number(c.ano) === anoAtual && Number(c.mes) <= mesAtualIndex))); } 
  else if (p === 'cartoes') {
     t = 'Detalhes: CARTÕES';
     contasFiltradasNoModal = contas.filter(c => c.tipo === 'cartao' && isContaAtivaNoMes(c, mesAtualIndex, anoAtual));
  } 
  else {
     t = p === 'vale' ? 'Detalhes: VALE' : 'Detalhes: PAGAMENTO'; 
     contasFiltradasNoModal = contas.filter(c => ehDespesa(c) && c.periodo === p && isContaAtivaNoMes(c, mesAtualIndex, anoAtual));
  }
  document.getElementById('detalhesTitulo').innerText = t; renderizarListaDetalhes(p); document.getElementById('modalDetalhes').classList.remove('escondido');
}

function renderizarListaDetalhes(p) {
  let h = '';
  let setPagosMes = getSetPagosDoMes(mesAtualIndex, anoAtual);
  if (contasFiltradasNoModal.length === 0) { document.getElementById('detalhesConteudo').innerHTML = '<p class="text-center mt-5 text-gray-500">Vazio.</p>'; return; } 
  if (p === 'cartoes') {
    const bancosConfig = [
      { nome: 'Nubank', match: c => c.descricao.includes('Nubank'), cor: 'text-purple-500', totalBox: 'bg-purple-50 dark:bg-purple-900/25 border-purple-200 dark:border-purple-800/60 text-purple-700 dark:text-purple-300' },
      { nome: 'Itaú', match: c => c.descricao.includes('Itaú'), cor: 'text-orange-500', totalBox: 'bg-orange-50 dark:bg-orange-900/25 border-orange-200 dark:border-orange-800/60 text-orange-700 dark:text-orange-300' },
      { nome: 'Mercado Pago', match: c => c.descricao.includes('Mercado Pago') || c.descricao.includes('Mercado Livre'), cor: 'text-blue-500', totalBox: 'bg-blue-50 dark:bg-blue-900/25 border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-blue-300' }
    ];
    bancosConfig.forEach(banco => {
      let cb = contasFiltradasNoModal.filter(banco.match); if (cb.length === 0) return;
      let b = banco.nome;
      [{ id: 'ambos', t: `${b} Ambos` }, { id: 'aline', t: `${b} só Aline` }, { id: 'leo', t: `${b} só Léo` }].forEach(div => {
        let cd = cb.filter(c => c.divisao === div.id); if (cd.length === 0) return;
        let total = cd.reduce((acc, c) => acc + Number(c.valorOriginal), 0);
        h += `<h4 class="font-bold ${banco.cor} mt-5 mb-2">${div.t}: R$ ${total.toFixed(2).replace('.', ',')}</h4>`;
        cd.forEach(c => { 
            let ix = contas.indexOf(c); 
            let descCompleta = c.descricao;
            let estaPago = isContaPagaNoMes(c, setPagosMes);
            let badge = c.descricao.includes('(Fixo') ? '<span class="ml-2 bg-indigo-100 text-indigo-700 px-1 py-0.5 rounded text-[8px] uppercase font-bold dark:bg-indigo-900/50 dark:text-indigo-300">Fixa</span>' : '';
            let pagoTag = estaPago ? '<span class="ml-1.5 text-emerald-600 dark:text-emerald-400 font-black text-[10px] uppercase">PAGO</span>' : '';
            let bordaPago = estaPago ? 'border border-emerald-500 px-2.5' : '-mx-2';
            let vLeo = (Number(c.valorLeo) > 0) ? Number(c.valorLeo) : Number(c.valorOriginal) / 2;
            let vAline = (Number(c.valorAline) > 0) ? Number(c.valorAline) : Number(c.valorOriginal) / 2;
            let splitHTML = div.id === 'ambos' ? `<p class="text-[11px] font-bold text-gray-500 dark:text-gray-400 text-right mt-0.5">LÉO: ${vLeo.toFixed(2).replace('.', ',')} / ALINE: ${vAline.toFixed(2).replace('.', ',')}</p>` : '';
            h += `<div onclick="abrirAcaoItem(${ix})" class="mb-2 p-2 ${bordaPago} rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60"><div class="flex justify-between items-center gap-2"><p class="text-sm dark:text-gray-200">${descCompleta} ${badge} ${pagoTag}</p><p class="text-sm font-bold dark:text-gray-200 whitespace-nowrap">R$ ${Number(c.valorOriginal).toFixed(2).replace('.', ',')}</p></div>${splitHTML}</div>`; 
        });
      });
      let totalBanco = cb.reduce((acc, c) => acc + (Number(c.valorOriginal) || 0), 0);
      h += `<div class="flex justify-between items-center ${banco.totalBox} px-4 py-2.5 rounded-xl mt-2 mb-4 border"><span class="font-extrabold text-xs uppercase">Total ${b}</span><span class="font-black text-sm">R$ ${totalBanco.toFixed(2).replace('.', ',')}</span></div>`;
    });
  } else {
    const divisoesConfig = [
      { id: 'ambos', t: '👥 AMBOS', totalLabel: 'Total Ambos', headerClass: 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-200 border-l-4 border-indigo-600' },
      { id: 'aline', t: '🔴 SÓ ALINE', totalLabel: 'Total Só Aline', headerClass: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-l-4 border-red-500' },
      { id: 'leo', t: '🔵 SÓ LÉO', totalLabel: 'Total Só Léo', headerClass: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-l-4 border-blue-500' }
    ];
    divisoesConfig.forEach(div => {
      let cd = contasFiltradasNoModal.filter(c => c.divisao === div.id); if (cd.length === 0) return;
      h += `<div class="${div.headerClass} px-3.5 py-2 rounded-xl font-black text-sm tracking-wider uppercase mt-6 mb-3 shadow-sm">${div.t}</div>`;
      let somaDivisao = 0;
      cd.forEach(c => { 
          let ix = contas.indexOf(c); 
          let nd = c.descricao; 
          somaDivisao += Number(c.valorOriginal) || 0;
          if(c.tipo==='poupanca') nd += ` (${meses[Number(c.mes)].substring(0,3)}/${c.ano})`; 
          let badge = c.descricao.includes('(Fixo') ? '<span class="ml-2 bg-indigo-100 text-indigo-700 px-1 py-0.5 rounded text-[8px] uppercase font-bold dark:bg-indigo-900/50 dark:text-indigo-300">Fixa</span>' : '';
          let estaPago = isContaPagaNoMes(c, setPagosMes);
          let bordaCardDetalhe = estaPago ? 'border-2 border-emerald-500' : 'border border-transparent';
          let textoPagoDetalhe = estaPago ? ' <span class="text-emerald-600 dark:text-emerald-400 font-black ml-1.5">PAGO</span>' : '';
          let vLeo = (Number(c.valorLeo) > 0) ? Number(c.valorLeo) : Number(c.valorOriginal) / 2;
          let vAline = (Number(c.valorAline) > 0) ? Number(c.valorAline) : Number(c.valorOriginal) / 2;
          let divisaoDetalheHTML = div.id === 'ambos' ? `<p class="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">LÉO: ${vLeo.toFixed(2).replace('.', ',')} / ALINE: ${vAline.toFixed(2).replace('.', ',')}</p>` : '';
          h += `<div onclick="abrirAcaoItem(${ix})" class="p-4 bg-white dark:bg-gray-800 rounded-xl mb-3 shadow-sm cursor-pointer ${bordaCardDetalhe}"><div class="flex justify-between items-start gap-2"><p class="font-bold dark:text-white">${nd} ${badge}</p><p class="font-bold dark:text-white whitespace-nowrap">R$ ${Number(c.valorOriginal).toFixed(2).replace('.', ',')}</p></div><div class="flex justify-between items-center mt-1 gap-2"><p class="text-xs uppercase text-gray-500">${c.tipo}${textoPagoDetalhe}</p>${divisaoDetalheHTML}</div></div>`; 
      });
      if (p === 'vale' || p === 'pagamento') {
          h += `<div class="flex justify-between items-center bg-gray-100 dark:bg-gray-800/90 px-4 py-2.5 rounded-xl mb-2 border border-gray-200 dark:border-gray-700"><span class="font-extrabold text-xs uppercase text-gray-700 dark:text-gray-300">${div.totalLabel}</span><span class="font-black text-sm text-gray-900 dark:text-white">R$ ${somaDivisao.toFixed(2).replace('.', ',')}</span></div>`;
      }
    });
  }
  document.getElementById('detalhesConteudo').innerHTML = h;
}

function fecharDetalhes() { document.getElementById('modalDetalhes').classList.add('escondido'); ultimoDetalheAberto = null; }
function abrirAcaoItem(i) {
  itemSelecionado = i;
  const conta = contas[i];
  document.getElementById('acaoItemTitulo').innerText = conta.descricao.replace(/\s\(Fixo.*\)/, '');
  const btnPago = document.getElementById('btnTogglePagoUI');
  if (btnPago) {
    if (ehDespesa(conta)) {
      btnPago.classList.remove('escondido');
      const setPagos = getSetPagosDoMes(mesAtualIndex, anoAtual);
      if (isContaPagaNoMes(conta, setPagos)) {
        btnPago.innerText = '↩️ DESMARCAR PAGO';
        btnPago.className = 'w-full bg-amber-500 hover:bg-amber-600 text-white font-bold p-3.5 rounded-xl shadow-md transition-all';
      } else {
        btnPago.innerText = '✅ MARCAR COMO PAGA';
        btnPago.className = 'w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold p-3.5 rounded-xl shadow-md transition-all';
      }
    } else {
      btnPago.classList.add('escondido');
    }
  }
  document.getElementById('modalAcaoItem').classList.remove('escondido');
}
function fecharAcaoItem() { document.getElementById('modalAcaoItem').classList.add('escondido'); }

async function perguntarExcluirItem() {
  if (itemSelecionado === null || !contas[itemSelecionado]) return;
  let cR = contas[itemSelecionado]; 
  let ehP = /\(\d+\/\d+\)$/.test(cR.descricao); 
  let ehFixo = cR.descricao.includes('(Fixo');

  let mE = 'apenas_este'; 
  
  if (ehP && cR.tipo !== 'poupanca') {
      if (!confirm("Excluir?")) return;
      if (confirm("Excluir TODAS seguintes?")) mE = 'todas_seguintes';
  } else if (ehFixo) {
      let dataCriacao = Number(cR.ano) * 12 + Number(cR.mes);
      let dataAtualView = anoAtual * 12 + mesAtualIndex;
      if (dataCriacao === dataAtualView) {
          if (!confirm("Excluir conta fixa criada neste mês?")) return;
          mE = 'apagar_fixa_tudo';
      } else {
          if (confirm("⚠️ Esta é uma Conta Fixa.\n\n[OK] = Encerrar a partir deste mês (Mantém histórico antigo intacto)\n[Cancelar] = Apagar todo o histórico desde o início")) {
              mE = 'encerrar_fixa';
          } else {
              if (!confirm("Tem certeza absoluta que deseja apagar essa conta fixa de TODOS OS MESES do passado também?")) return;
              mE = 'apagar_fixa_tudo';
          }
      }
  } else {
      if (!confirm("Excluir?")) return;
  }
  
  let opsSync = [];

  if (mE === 'encerrar_fixa') {
      let prevData = (anoAtual * 12 + mesAtualIndex) - 1;
      let strDataFim = `(Fixo até ${String((prevData % 12) + 1).padStart(2, '0')}/${Math.floor(prevData / 12)})`;
      let oldDesc = cR.descricao;
      let novaDesc = oldDesc.replace(/\(Fixo.*\)/, strDataFim);
      
      contas[itemSelecionado].descricao = novaDesc;
      let snapshotEncerrada = { ...contas[itemSelecionado] };
      opsSync.push({ acao: 'excluir', descricao: oldDesc, mes: cR.mes, ano: cR.ano, modo: 'apenas_este' });
      opsSync.push(snapshotEncerrada);
  } 
  else if (mE === 'apagar_fixa_tudo') {
      let oldDesc = cR.descricao;
      contas.splice(itemSelecionado, 1);
      opsSync.push({ acao: 'excluir', descricao: oldDesc, mes: cR.mes, ano: cR.ano, modo: 'apenas_este' });
  }
  else {
      let itensParaExcluir = [cR];
      if (mE === 'todas_seguintes') {
        let bN = cR.descricao.replace(/\s\(\d+\/\d+\)$/, '');
        itensParaExcluir = contas.filter(x => { 
            let xB = x.descricao.replace(/\s\(\d+\/\d+\)$/, ''); 
            let fut = (Number(x.ano) > Number(cR.ano)) || (Number(x.ano) === Number(cR.ano) && Number(x.mes) >= Number(cR.mes)); 
            return (xB === bN && fut && x.tipo === cR.tipo && x.divisao === cR.divisao); 
        });
        contas = contas.filter(x => !itensParaExcluir.includes(x));
      } else {
        contas.splice(itemSelecionado, 1);
      }

      if (ehP && mE === 'todas_seguintes') {
          opsSync = itensParaExcluir.map(item => ({ acao: 'excluir', descricao: item.descricao, mes: item.mes, ano: item.ano, modo: 'apenas_este' }));
      } else {
          opsSync.push({ acao: 'excluir', descricao: cR.descricao, mes: cR.mes, ano: cR.ano, modo: mE });
      }
  }
  
  fecharAcaoItem();
  fecharDetalhes();
  itemSelecionado = null;
  atualizarTela();
  enfileirarSync(opsSync, 'Excluindo');
}

function abrirAlterarItem() { 
    if (itemSelecionado === null || !contas[itemSelecionado]) return;
    fecharAcaoItem(); 
    document.getElementById('altDesc').value = contas[itemSelecionado].descricao.replace(/\s\(\d+\/\d+\)$/, '').replace(/\s\(Fixo.*\)/, ''); 
    document.getElementById('altValor').value = contas[itemSelecionado].valorOriginal; 
    document.getElementById('altParcelas').value = 1; 
    document.getElementById('modalAlterar').classList.remove('escondido'); 
    
    let ehFixo = contas[itemSelecionado].descricao.includes('(Fixo');
    let elParcContainer = document.getElementById('altParcelasContainer');
    if (elParcContainer) {
        elParcContainer.style.display = ehFixo ? 'none' : 'block';
    }
}

function fecharAlterar() { document.getElementById('modalAlterar').classList.add('escondido'); }

async function salvarAlteracao() {
  if (itemSelecionado === null || !contas[itemSelecionado]) return;
  let nD = document.getElementById('altDesc').value; let nV = parseFloat(document.getElementById('altValor').value.replace(',', '.')); let nP = parseInt(document.getElementById('altParcelas').value) || 1;
  if(!nD || isNaN(nV)) return alert("Preencha!"); 
  
  let cA = contas[itemSelecionado]; 
  let ehP = /\(\d+\/\d+\)$/.test(cA.descricao); 
  let ehFixo = cA.descricao.includes('(Fixo');
  let mE = 'apenas_este';
  
  if (ehFixo) {
      let dataCriacao = Number(cA.ano) * 12 + Number(cA.mes);
      let dataAtualView = anoAtual * 12 + mesAtualIndex;
      
      if (dataCriacao === dataAtualView) {
          mE = 'alterar_fixa_tudo'; 
      } else {
          if(confirm("⚠️ Esta é uma Conta Fixa.\n\n[OK] = Alterar APENAS deste mês em diante (Cria um novo histórico e mantém o passado intacto)\n[Cancelar] = Alterar no passado também")) {
              mE = 'alterar_fixa_frente';
          } else {
              mE = 'alterar_fixa_tudo';
          }
      }
  } else if (ehP && nP === 1) {
      if(confirm("Este item é parcelado.\n\nDeseja alterar TODAS as parcelas seguintes também?\n\n[OK] = Alterar esta e as futuras\n[Cancelar] = Alterar APENAS esta (Mantém o nome)")) {
          mE = 'todas_seguintes';
      }
  } else if (nP > 1 && cA.tipo !== 'poupanca') {
      mE = 'todas_seguintes';
  }

  let opsSync = [];

  if (mE === 'alterar_fixa_tudo') {
      let oldDesc = cA.descricao;
      let isEncerradaMatch = oldDesc.match(/\(Fixo até \d{2}\/\d{4}\)/);
      let tag = isEncerradaMatch ? isEncerradaMatch[0] : "(Fixo)";
      let novaDesc = nD + " " + tag;
      
      let nC = { ...cA, descricao: novaDesc, valorOriginal: nV };
      if (nC.divisao === 'ambos') { nC.valorAline = nV / 2; nC.valorLeo = nV / 2; } else if (nC.divisao === 'aline') nC.valorAline = nV; else nC.valorLeo = nV;
      
      contas.splice(itemSelecionado, 1);
      contas.push(nC);
      opsSync.push({ acao: 'excluir', descricao: oldDesc, mes: cA.mes, ano: cA.ano, modo: 'apenas_este' });
      opsSync.push(nC);

  } else if (mE === 'alterar_fixa_frente') {
      let oldDesc = cA.descricao;
      let prevData = (anoAtual * 12 + mesAtualIndex) - 1;
      let strDataFim = `(Fixo até ${String((prevData % 12) + 1).padStart(2, '0')}/${Math.floor(prevData / 12)})`;
      let descEncerrada = oldDesc.replace(/\(Fixo.*\)/, strDataFim);
      
      contas[itemSelecionado].descricao = descEncerrada;
      let snapshotEncerrada = { ...contas[itemSelecionado] };
      
      let novaDesc = nD + " (Fixo)";
      let nC = { tipo: cA.tipo, descricao: novaDesc, divisao: cA.divisao, periodo: cA.periodo, mes: mesAtualIndex, ano: anoAtual, valorOriginal: nV, valorAline: 0, valorLeo: 0 };
      if (nC.divisao === 'ambos') { nC.valorAline = nV / 2; nC.valorLeo = nV / 2; } else if (nC.divisao === 'aline') nC.valorAline = nV; else nC.valorLeo = nV;
      
      contas.push(nC);
      opsSync.push({ acao: 'excluir', descricao: oldDesc, mes: cA.mes, ano: cA.ano, modo: 'apenas_este' });
      opsSync.push(snapshotEncerrada);
      opsSync.push(nC);
      
  } else {
      let itensParaExcluir = [cA];
      if (mE === 'todas_seguintes') { 
          let bN = cA.descricao.replace(/\s\(\d+\/\d+\)$/, ''); 
          itensParaExcluir = contas.filter(x => { 
              let xB = x.descricao.replace(/\s\(\d+\/\d+\)$/, ''); 
              let fut = (Number(x.ano) > Number(cA.ano)) || (Number(x.ano) === Number(cA.ano) && Number(x.mes) >= Number(cA.mes)); 
              return (xB === bN && fut && x.tipo === cA.tipo && x.divisao === cA.divisao); 
          }); 
          contas = contas.filter(x => !itensParaExcluir.includes(x)); 
      } else { 
          contas.splice(itemSelecionado, 1); 
      }
      
      let geradas = []; 
      let bNew = nD;
      if (mE === 'todas_seguintes') bNew = nD.replace(/\s\(\d+\/\d+\)$/, ''); 
      
      for (let i = 0; i < (cA.tipo === 'poupanca' ? 1 : nP); i++) {
        let mD = (mesAtualIndex + i) % 12; let aD = anoAtual + Math.floor((mesAtualIndex + i) / 12); 
        let dF = bNew; if (nP > 1 && cA.tipo !== 'poupanca') dF = `${bNew} (${i + 1}/${nP})`; 
        let nC = { tipo: cA.tipo, descricao: dF, divisao: cA.divisao, periodo: cA.periodo, mes: mD, ano: aD, valorOriginal: nV, valorAline: 0, valorLeo: 0 };
        if (nC.divisao === 'ambos') { nC.valorAline = nV / 2; nC.valorLeo = nV / 2; } else if (nC.divisao === 'aline') nC.valorAline = nV; else nC.valorLeo = nV; geradas.push(nC);
      }
      contas.push(...geradas);
      
      if (ehP && mE === 'todas_seguintes') {
          opsSync.push(...itensParaExcluir.map(item => ({ acao: 'excluir', descricao: item.descricao, mes: item.mes, ano: item.ano, modo: 'apenas_este' })));
      } else {
          opsSync.push({ acao: 'excluir', descricao: cA.descricao, mes: cA.mes, ano: cA.ano, modo: mE });
      }
      opsSync.push(...geradas);
  }
  
  fecharAlterar();
  fecharDetalhes();
  itemSelecionado = null;
  atualizarTela();
  enfileirarSync(opsSync, 'Alterando');
}

// ================= INICIALIZAÇÃO DO APP =================
verificarAppInstalado();
verificarTemaSalvo();
iniciarAppComFila();
