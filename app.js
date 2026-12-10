// =========================================================================
// CONFIGURAÇÃO DO SUPABASE (PRODUÇÃO)
// =========================================================================
const SUPABASE_URL = 'https://wmoxzksrbuxnnkzhzirx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_5rFofZtSxd26q2v9yNtHvA_FR7m34fJ';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Setores responsáveis oficiais
const SETORES_RESPONSAVEIS = [
  'Serralheria',
  'Pintura',
  'Ar condicionado',
  'Elétrica predial',
  'Civil',
  'ETE',
  'Predial Geral'
];

// Mapeamento de login (prefixo do e-mail) -> Setor Responsável
const MAPA_PREFIXO_SETOR = {
  'serralheria': 'Serralheria',
  'pintura': 'Pintura',
  'arcondicionado': 'Ar condicionado',
  'ar_condicionado': 'Ar condicionado',
  'ar-condicionado': 'Ar condicionado',
  'ar.condicionado': 'Ar condicionado',
  'eletrica': 'Elétrica predial',
  'eletricapredial': 'Elétrica predial',
  'eletrica_predial': 'Elétrica predial',
  'eletrica-predial': 'Elétrica predial',
  'eletrica.predial': 'Elétrica predial',
  'civil': 'Civil',
  'ete': 'ETE',
  'predialgeral': 'Predial Geral',
  'predial_geral': 'Predial Geral',
  'predial-geral': 'Predial Geral',
  'predial.geral': 'Predial Geral'
};

// Super Admin (único com permissão para ativar/desativar o Período de Manutenção)
const SUPER_ADMIN_EMAIL = 'leonardoxavier77736@gmail.com';

// Usuários Mestre oficiais (Líderes do Predial)
const USUARIOS_MESTRE = [
  'leonardoxavier77736@gmail.com',
  'felipe.xavier@cilextechmetals.com'
];

// Nomes amigáveis para exibição no cabeçalho e nas observações
const NOMES_MESTRES = {
  'leonardoxavier77736@gmail.com': 'Leonardo Xavier',
  'felipe.xavier@cilextechmetals.com': 'Felipe Xavier'
};

// Versão de sessão para forçar novo login de quem ainda estava logado como "manutencao"
const AUTH_SESSION_VERSION = 'cilex_auth_v2_2026_12';
const AUTH_SESSION_KEY = 'cilex_manutencao_auth_version';

// Prioridades oficiais
const PRIORIDADES_OFICIAIS = ['Baixa', 'Média', 'Alta', 'Urgente'];

// Limites oficiais de anexos
const LIMITES_ANEXO = {
  NOVA_OS_FOTOS: 3,
  NOVA_OS_ARQUIVOS: 1,
  CONCLUSAO_FOTOS: 2,
  CONCLUSAO_ARQUIVOS: 1
};

// Filas acumuladas de anexos (evita que a 2ª foto substitua a 1ª)
let arquivosNovaOS = { fotos: [], documentos: [] };
let arquivosConclusaoOS = { fotos: [], documentos: [] };
let osIdConclusaoAtual = null;
let modoOSTesteAtivo = false;

// Contexto ativo para os inputs globais (Câmera / Galeria / Arquivo)
let contextoUploadAtivo = {
  modo: null,        // 'nova-os' | 'conclusao' | 'detalhes' | 'arquivos'
  osId: null
};

// Estado do Modo Manutenção (sincronizado com tabela app_config no Supabase)
let estadoManutencao = {
  ativo: false,
  previsao_minutos: 30
};
let timerChecagemManutencao = null;

// Ícones SVG reutilizáveis
const SVG = {
  wrench: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  calendar: `<svg class="meta-icon-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  checkCircle: `<svg class="meta-icon-svg conclusao-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="9 12 11 14 15 10"/></svg>`,
  user: `<svg class="meta-icon-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  pencil: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  eye: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  folder: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  box: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
  compass: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
  lock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  restore: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`,
  doc: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`
};

// Estado global
let todasAsOrdens = [];
let resultadosBuscaGlobal = null;
let usuarioLogado = null;
let perfilUsuario = {
  tipo: 'publico',     // 'publico' | 'mestre' | 'setor'
  setor: null          // Nome oficial do setor quando tipo === 'setor'
};
let filtroStatusAtual = 'Todas';
let ordemDataDesc = true;
let telaAtual = 'home'; // 'home' | 'lixeira'

// Controle independente de carregamento por card (exclusão)
const idsEmExclusao = new Set();

// Estados dos modais compactos
let osIdDirecionamentoAtual = null;
let setorSelecionadoModal = '';
let osIdPrioridadeAtual = null;
let prioridadeSelecionadaModal = 'Média';
let osIdProgressoAtual = null;
let progressoSelecionadoModal = 0;

// Cache de subtarefas por O.S.
const cacheSubtarefasPorOS = new Map();

// Timer de debounce para pesquisa global direta no Supabase
let timerBuscaGlobal = null;

// =========================================================================
// PERFIS E PERMISSÕES (SUPER ADMIN / MESTRE / SETOR / PÚBLICO)
// =========================================================================
function detectarPerfilUsuario(user) {
  if (!user) {
    return { tipo: 'publico', setor: null };
  }

  const emailNorm = String(user.email || '').trim().toLowerCase();

  // 1. Verifica se está na lista oficial de Usuários Mestre
  if (USUARIOS_MESTRE.includes(emailNorm)) {
    return { tipo: 'mestre', setor: null };
  }

  // 2. Verifica user_metadata.setor_responsavel (se configurado no Supabase Auth)
  const metaSetor = user.user_metadata?.setor_responsavel || user.app_metadata?.setor_responsavel;
  if (metaSetor && SETORES_RESPONSAVEIS.includes(metaSetor)) {
    return { tipo: 'setor', setor: metaSetor };
  }

  // 3. Verifica pelo prefixo do e-mail (ex.: ete@cilextechmetals.com -> ETE)
  const prefixo = normalizarTexto(emailNorm.split('@')[0]);
  if (MAPA_PREFIXO_SETOR[prefixo]) {
    return { tipo: 'setor', setor: MAPA_PREFIXO_SETOR[prefixo] };
  }

  // 4. Qualquer outra conta (como a antiga conta "manutencao") não é mais autorizada
  return { tipo: 'nao_autorizado', setor: null };
}

function ehSuperAdmin() {
  if (!usuarioLogado) return false;
  return String(usuarioLogado.email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

function ehUsuarioMestre() {
  return Boolean(usuarioLogado && perfilUsuario.tipo === 'mestre');
}

function ehUsuarioSetor() {
  return Boolean(usuarioLogado && perfilUsuario.tipo === 'setor' && perfilUsuario.setor);
}

function obterNomeExibicaoUsuario() {
  if (!usuarioLogado) return '';
  const emailNorm = String(usuarioLogado.email || '').trim().toLowerCase();
  if (NOMES_MESTRES[emailNorm]) return NOMES_MESTRES[emailNorm];
  if (ehUsuarioSetor()) return `Setor: ${perfilUsuario.setor}`;
  const prefixo = emailNorm.split('@')[0] || 'Usuário';
  return prefixo.charAt(0).toUpperCase() + prefixo.slice(1);
}

function filtrarOrdensPorVisibilidadeUsuario(lista) {
  if (!Array.isArray(lista)) return [];
  if (ehUsuarioSetor()) {
    return lista.filter(
      (os) => os.status !== 'Excluída' && os.setor_responsavel === perfilUsuario.setor
    );
  }
  return lista;
}

// =========================================================================
// SEGURANÇA E UTILITÁRIOS DE TEXTO / DATA / STATUS / PROGRESSO
// =========================================================================
function escaparHTML(texto) {
  if (texto === null || texto === undefined) return '';
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizarTexto(texto) {
  if (texto === null || texto === undefined) return '';
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function extrairDataISODaOS(valorData) {
  if (!valorData) return '';
  const str = String(valorData).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  const dt = new Date(str);
  if (isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function obterHojeISO() {
  const agora = new Date();
  const y = agora.getFullYear();
  const m = String(agora.getMonth() + 1).padStart(2, '0');
  const d = String(agora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatarDataBR(valorData) {
  if (!valorData) return 'Não informada';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(valorData)) return valorData;
  const isoMatch = String(valorData).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const dt = new Date(valorData);
  if (isNaN(dt.getTime())) return escaparHTML(valorData);
  return dt.toLocaleDateString('pt-BR');
}

function formatarDataHoraBR(valorData) {
  if (!valorData) return '';
  const dt = new Date(valorData);
  if (isNaN(dt.getTime())) return escaparHTML(valorData);
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function ehArquivoImagem(item) {
  if (!item) return false;
  if (typeof item === 'object' && item.tipo) {
    const tipoLower = String(item.tipo).toLowerCase();
    if (tipoLower.startsWith('image/')) return true;
    if (tipoLower.includes('pdf') || tipoLower.includes('word') || tipoLower.includes('excel') || tipoLower.includes('sheet') || tipoLower.includes('document')) {
      return false;
    }
  }
  const alvo = typeof item === 'string' ? item : `${item.nome || ''} ${item.url || ''}`;
  if (/\.(pdf|doc|docx|xls|xlsx|csv|txt|zip|rar)(\?|#|$)/i.test(alvo)) {
    return false;
  }
  if (/\.(jpg|jpeg|png|gif|webp|bmp|svg|heic)(\?|#|$)/i.test(alvo)) {
    return true;
  }
  // Arquivos antigos salvos no bucket sem extensão geralmente são fotos de câmera
  return typeof item === 'object' && (!item.tipo || item.tipo === 'arquivo' || item.tipo === 'application/octet-stream');
}

function ehStatusConcluido(status) {
  const norm = normalizarTexto(status);
  return norm === 'concluida' || norm === 'concluido';
}

function ehStatusMaterial(status) {
  const norm = normalizarTexto(status);
  return norm === 'aguard. material' || norm === 'aguardando material';
}

function ehStatusEmAberto(status) {
  const norm = normalizarTexto(status);
  return norm === 'em aberto' || norm === '';
}

function ehStatusEmAndamento(status) {
  return normalizarTexto(status) === 'em andamento';
}

function obterClasseStatusCard(status) {
  const norm = normalizarTexto(status);
  if (norm === 'excluida') return 'os-excluida';
  if (norm === 'em andamento') return 'status-andamento';
  if (norm === 'aguard. material' || norm === 'aguardando material') return 'status-material';
  if (norm === 'concluida' || norm === 'concluido') return 'status-concluida';
  return 'status-aberto';
}

function obterClassePrioridade(prioridade) {
  const norm = normalizarTexto(prioridade);
  if (norm === 'urgente') return 'prio-urgente';
  if (norm === 'alta') return 'prio-alta';
  if (norm === 'baixa') return 'prio-baixa';
  return 'prio-media';
}

function formatarTextoPrioridade(prioridade) {
  const p = prioridade || 'Média';
  return normalizarTexto(p) === 'urgente' ? '🚨 Urgente' : p;
}

function obterDataConclusaoOS(os) {
  return os?.data_conclusao || os?.dataconclusao || null;
}

function normalizarCoerenciaOS(os) {
  if (!os || os.status === 'Excluída') return os;
  const prog = Number(os.progresso || 0);
  if (prog >= 100) {
    os.status = 'Concluída';
    os.progresso = 100;
  } else if (ehStatusConcluido(os.status)) {
    os.progresso = 100;
  } else if (ehStatusEmAberto(os.status) && prog > 0) {
    os.status = 'Em Andamento';
  }
  return os;
}

function calcularStatusPorProgressoManual(progressoNovo, statusAtual) {
  const p = Math.max(0, Math.min(100, Number(progressoNovo || 0)));
  if (p === 0) return { status: 'Em Aberto', progresso: 0 };
  if (p >= 100) return { status: 'Concluída', progresso: 100 };
  if (ehStatusMaterial(statusAtual) && p === 5) {
    return { status: 'Aguard. Material', progresso: 5 };
  }
  return { status: 'Em Andamento', progresso: p };
}

function calcularTransicaoBotaoStatus(statusAnterior, novoStatusDesejado, progressoAtual) {
  if (ehStatusConcluido(novoStatusDesejado)) {
    return { status: 'Concluída', progresso: 100 };
  }
  if (ehStatusConcluido(statusAnterior)) {
    return { status: 'Em Andamento', progresso: 75 };
  }
  if (ehStatusEmAberto(statusAnterior) && ehStatusMaterial(novoStatusDesejado)) {
    return { status: 'Aguard. Material', progresso: 5 };
  }
  if (ehStatusMaterial(statusAnterior) && ehStatusEmAndamento(novoStatusDesejado)) {
    return { status: 'Em Andamento', progresso: 5 };
  }
  if (ehStatusEmAberto(novoStatusDesejado)) {
    return { status: 'Em Aberto', progresso: 0 };
  }
  const progSeguro = Math.max(1, Math.min(99, Number(progressoAtual || 5)));
  return { status: novoStatusDesejado, progresso: progSeguro };
}

function buscarOSPorId(idOS) {
  return (
    todasAsOrdens.find((o) => o.id === idOS) ||
    (Array.isArray(resultadosBuscaGlobal) ? resultadosBuscaGlobal.find((o) => o.id === idOS) : null)
  );
}

function sincronizarOSNaMemoria(idOS, camposAtualizados) {
  const itemLocal = todasAsOrdens.find((o) => o.id === idOS);
  if (itemLocal) Object.assign(itemLocal, camposAtualizados);

  if (Array.isArray(resultadosBuscaGlobal)) {
    const itemBusca = resultadosBuscaGlobal.find((o) => o.id === idOS);
    if (itemBusca) Object.assign(itemBusca, camposAtualizados);
  }
}

// Helper para atualizar status/progresso + data_conclusao com fallback caso a coluna ainda não tenha sido criada no banco
async function atualizarStatusProgressoNoBanco(idOS, novoStatus, novoProgresso) {
  const concluindo = ehStatusConcluido(novoStatus);
  const dataConclusao = concluindo ? obterHojeISO() : null;

  const payload = {
    status: novoStatus,
    progresso: novoProgresso,
    data_conclusao: dataConclusao
  };

  let { error } = await sb
    .from('ordens_servico')
    .update(payload)
    .eq('id', idOS);

  // Fallback se a coluna data_conclusao ainda não existir na tabela
  if (error && /data_conclusao/i.test(error.message)) {
    console.warn('Coluna data_conclusao ainda não existe no Supabase. Rode o SQL de atualização.');
    const resFallback = await sb
      .from('ordens_servico')
      .update({ status: novoStatus, progresso: novoProgresso })
      .eq('id', idOS);
    error = resFallback.error;
  }

  return { error, data_conclusao: dataConclusao };
}

// =========================================================================
// MOTOR DE BUSCA INTELIGENTE (SEM ACENTO, MULTI-TERMO E APROXIMADO)
// =========================================================================
function distanciaEdicao(a, b) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + custo
      );
    }
  }
  return dp[m][n];
}

function calcularRelevanciaOS(os, termoBusca) {
  const queryNorm = normalizarTexto(termoBusca);
  if (!queryNorm) return 1;

  const idNorm = normalizarTexto(os.id);
  const matNorm = normalizarTexto(os.matricula);
  const solNorm = normalizarTexto(os.solicitante);
  const setorNorm = normalizarTexto(os.setor);
  const setorRespNorm = normalizarTexto(os.setor_responsavel);
  const descNorm = normalizarTexto(os.descricao);
  const prioNorm = normalizarTexto(os.prioridade);
  const statusNorm = normalizarTexto(os.status);
  const obsNorm = normalizarTexto(limparAnexosLegadosObservacao(os.observacoes));
  const motivoNorm = normalizarTexto(os.motivo_exclusao);
  const dataNorm = normalizarTexto(formatarDataBR(os.data_abertura || os.created_at));

  const textoCompleto = [
    idNorm,
    matNorm,
    solNorm,
    setorNorm,
    setorRespNorm,
    descNorm,
    prioNorm,
    statusNorm,
    obsNorm,
    motivoNorm,
    dataNorm
  ].join(' ');

  const palavrasRegistro = textoCompleto.split(/[^a-z0-9.]+/).filter(Boolean);
  const tokens = queryNorm.split(/\s+/).filter(Boolean);

  let pontuacao = 0;

  for (const token of tokens) {
    let achouToken = false;

    if (textoCompleto.includes(token)) {
      achouToken = true;
      pontuacao += 10;

      if (idNorm === token || matNorm === token) pontuacao += 25;
      else if (idNorm.includes(token) || matNorm.includes(token)) pontuacao += 15;
      if (solNorm.includes(token)) pontuacao += 12;
      if (setorRespNorm.includes(token)) pontuacao += 11;
      if (setorNorm.includes(token)) pontuacao += 9;
    } else if (token.length >= 4) {
      const tolerancia = token.length >= 7 ? 2 : 1;
      for (const palavra of palavrasRegistro) {
        if (palavra.length < 3) continue;
        if (distanciaEdicao(token, palavra) <= tolerancia) {
          achouToken = true;
          pontuacao += 4;
          break;
        }
      }
    }

    if (!achouToken) {
      return 0;
    }
  }

  return pontuacao;
}

// =========================================================================
// INICIALIZAÇÃO, AUTENTICAÇÃO E GESTOS DE SWIPE
// =========================================================================
async function forcarResetSessaoLegadaSeNecessario() {
  try {
    const versaoSalva = localStorage.getItem(AUTH_SESSION_KEY);
    if (versaoSalva !== AUTH_SESSION_VERSION) {
      await sb.auth.signOut();
      // Remove eventuais tokens antigos salvos pelo Supabase no localStorage
      Object.keys(localStorage).forEach((chave) => {
        if (chave.startsWith('sb-') && chave.endsWith('-auth-token')) {
          localStorage.removeItem(chave);
        }
      });
      localStorage.setItem(AUTH_SESSION_KEY, AUTH_SESSION_VERSION);
    }
  } catch (e) {
    console.warn('Aviso ao validar versão da sessão:', e);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  filtroStatusAtual = 'Todas';
  const selectPrio = document.getElementById('select-prioridade');
  const selectResp = document.getElementById('select-responsavel');
  if (selectPrio) selectPrio.value = '';
  if (selectResp) selectResp.value = '';
  atualizarBotoesFiltroUI();

  inicializarGestosSwipe();
  inicializarSincronizacaoDock();
  inicializarControleScrollShell();
  inicializarPWA();

  // Força novo login de quem ainda estava logado na conta antiga "manutencao"
  await forcarResetSessaoLegadaSeNecessario();

  const { data: { session } } = await sb.auth.getSession();
  await atualizarEstadoAuth(session?.user || null);

  sb.auth.onAuthStateChange((_event, sessionAtual) => {
    atualizarEstadoAuth(sessionAtual?.user || null);
  });

  await verificarStatusManutencao(false);
  iniciarMonitoramentoManutencao();
  await carregarOrdensServico();
});

async function atualizarEstadoAuth(user) {
  const perfilDetectado = detectarPerfilUsuario(user);

  // Conta desativada/antiga (ex.: manutencao) é desconectada imediatamente
  if (user && perfilDetectado.tipo === 'nao_autorizado') {
    usuarioLogado = null;
    perfilUsuario = { tipo: 'publico', setor: null };
    try {
      await sb.auth.signOut();
    } catch (e) {
      console.warn('Erro ao desconectar conta antiga:', e);
    }
    user = null;
  } else {
    usuarioLogado = user;
    perfilUsuario = perfilDetectado;
  }

  const estaLogado = Boolean(user);
  const ehMestre = ehUsuarioMestre();
  const ehSetor = ehUsuarioSetor();

  const btnLogin = document.getElementById('btn-abrir-login');
  const loggedBox = document.getElementById('user-logged-box');
  const userNameEl = document.getElementById('user-display-name');
  const dock = document.getElementById('floating-dock');
  const indicador = document.getElementById('dock-indicator');
  const botoesLoggedDock = document.querySelectorAll('.logged-only-dock');
  const botoesMasterDock = document.querySelectorAll('.master-only-dock');
  const labelNovaOSPublico = document.getElementById('dock-label-nova-os');
  const labelNovaOSAdmin = document.getElementById('dock-label-nova-os-admin');

  if (estaLogado) {
    btnLogin.style.display = 'none';
    loggedBox.style.display = 'flex';
    userNameEl.textContent = obterNomeExibicaoUsuario();

    dock?.classList.remove('dock-public');
    dock?.classList.add('dock-logged');
    if (indicador) indicador.style.display = 'block';
    if (labelNovaOSAdmin) labelNovaOSAdmin.style.display = 'inline-block';
  } else {
    btnLogin.style.display = 'inline-block';
    loggedBox.style.display = 'none';

    dock?.classList.remove('dock-logged');
    dock?.classList.add('dock-public');
    if (indicador) indicador.style.display = 'none';
    if (labelNovaOSAdmin) labelNovaOSAdmin.style.display = 'none';
  }

  botoesLoggedDock.forEach((btn) => {
    btn.style.display = estaLogado ? 'inline-flex' : 'none';
  });

  // Lixeira visível SOMENTE para Usuário Mestre
  botoesMasterDock.forEach((btn) => {
    btn.style.display = ehMestre ? 'inline-flex' : 'none';
  });

  if (labelNovaOSPublico) {
    labelNovaOSPublico.style.display = estaLogado ? 'none' : 'inline';
  }

  // Se não for Mestre, garante saída imediata da Lixeira
  if (!ehMestre && telaAtual === 'lixeira') {
    navegarTela('home', { animar: false });
  }

  // Configura o filtro Responsável (travado para Usuário Setor; livre para Mestre/Público)
  const selectResp = document.getElementById('select-responsavel');
  if (selectResp) {
    if (ehSetor) {
      selectResp.value = perfilUsuario.setor;
      selectResp.disabled = true;
    } else {
      selectResp.disabled = false;
      selectResp.value = '';
    }
  }

  atualizarBotoesFiltroUI();
  atualizarContadoresTopo();
  atualizarInterfaceModoManutencao();
  requestAnimationFrame(() => recalcularDimensoesShell());

  if (estaLogado) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        atualizarIndicadorDock(telaAtual, true);
      });
    });
  }

  renderizarOrdens();
}

// =========================================================================
// MODO "APLICATIVO EM MANUTENÇÃO" (EXCLUSIVO SUPER ADMIN)
// =========================================================================
async function verificarStatusManutencao(mostrarAvisoSeAindaAtivo = false) {
  try {
    const { data, error } = await sb
      .from('app_config')
      .select('em_manutencao, previsao_minutos')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      // Se a tabela ainda não existir antes de rodar o SQL, mantém normal sem quebrar o app
      return;
    }

    if (data) {
      const estavaAtivo = estadoManutencao.ativo;
      estadoManutencao.ativo = Boolean(data.em_manutencao);
      estadoManutencao.previsao_minutos = Number(data.previsao_minutos || 30);
      atualizarInterfaceModoManutencao();

      if (mostrarAvisoSeAindaAtivo && estadoManutencao.ativo && !ehSuperAdmin()) {
        alert('O aplicativo ainda está em manutenção. Tente novamente em alguns instantes.');
      }

      // Se acabou de sair da manutenção, recarrega as O.S. automaticamente
      if (estavaAtivo && !estadoManutencao.ativo) {
        await carregarOrdensServico();
      }
    }
  } catch (e) {
    console.warn('Aviso ao consultar modo manutenção:', e);
  }
}

function iniciarMonitoramentoManutencao() {
  if (timerChecagemManutencao) clearInterval(timerChecagemManutencao);
  timerChecagemManutencao = setInterval(() => {
    verificarStatusManutencao(false);
  }, 20000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      verificarStatusManutencao(false);
    }
  });
}

function atualizarInterfaceModoManutencao() {
  const superAdmin = ehSuperAdmin();
  const ativo = Boolean(estadoManutencao.ativo);
  const minutos = Number(estadoManutencao.previsao_minutos || 30);

  const btnManut = document.getElementById('btn-periodo-manutencao');
  const txtBtnManut = document.getElementById('btn-manutencao-texto');
  const bannerAdmin = document.getElementById('admin-maintenance-banner');
  const bannerMin = document.getElementById('banner-manutencao-min');
  const overlay = document.getElementById('maintenance-overlay');
  const prevTexto = document.getElementById('maint-previsao-minutos');

  if (prevTexto) {
    prevTexto.textContent = `${minutos} minutos`;
  }
  if (bannerMin) {
    bannerMin.textContent = String(minutos);
  }

  // Botão no cabeçalho e banner superior: visíveis APENAS para leonardoxavier77736@gmail.com
  if (btnManut) {
    btnManut.style.display = superAdmin ? 'inline-flex' : 'none';
    btnManut.classList.toggle('is-active', ativo);
  }
  if (txtBtnManut) {
    if (window.innerWidth <= 480) {
      txtBtnManut.textContent = ativo ? 'Em Manutenção' : 'Manutenção';
    } else {
      txtBtnManut.textContent = ativo ? 'Em Manutenção' : 'Período de Manutenção';
    }
  }
  if (bannerAdmin) {
    bannerAdmin.style.display = superAdmin && ativo ? 'flex' : 'none';
  }

  // Tela de bloqueio: exibida para TODOS quando ativo, EXCETO para o Super Admin
  const deveBloquear = ativo && !superAdmin;
  if (overlay) {
    overlay.style.display = deveBloquear ? 'flex' : 'none';
  }
  document.body.style.overflow = deveBloquear ? 'hidden' : '';

  requestAnimationFrame(() => recalcularDimensoesShell());
}

function abrirModalManutencaoConfig() {
  if (!ehSuperAdmin()) return;

  const ativo = Boolean(estadoManutencao.ativo);
  const titulo = document.getElementById('modal-manutencao-titulo');
  const desc = document.getElementById('modal-manutencao-desc');
  const grupoMin = document.getElementById('grupo-previsao-manutencao');
  const inputMin = document.getElementById('input-minutos-manutencao');
  const btnConf = document.getElementById('btn-confirmar-manutencao');

  if (ativo) {
    if (titulo) titulo.textContent = 'Encerrar Período de Manutenção';
    if (desc) {
      desc.innerHTML =
        'Deseja <strong>liberar o aplicativo agora</strong> para todos os usuários voltarem a abrir e acompanhar Ordens de Serviço?';
    }
    if (grupoMin) grupoMin.style.display = 'none';
    if (btnConf) {
      btnConf.className = 'btn-success';
      btnConf.textContent = 'Liberar Aplicativo';
    }
  } else {
    if (titulo) titulo.textContent = 'Ativar Período de Manutenção';
    if (desc) {
      desc.innerHTML =
        'Ao confirmar, todos os demais usuários que abrirem o aplicativo verão a tela <strong>"Aplicativo em Manutenção"</strong> com o contato do Felipe Xavier e não poderão abrir novas O.S. até você liberar.';
    }
    if (grupoMin) grupoMin.style.display = 'block';
    if (inputMin) inputMin.value = String(estadoManutencao.previsao_minutos || 30);
    if (btnConf) {
      btnConf.className = 'btn-danger';
      btnConf.textContent = 'Confirmar Manutenção';
    }
  }

  document.getElementById('modal-manutencao-config').style.display = 'flex';
}

function fecharModalManutencaoConfig() {
  document.getElementById('modal-manutencao-config').style.display = 'none';
}

async function confirmarAlternarModoManutencao() {
  if (!ehSuperAdmin()) return;

  const novoEstado = !estadoManutencao.ativo;
  const inputMin = document.getElementById('input-minutos-manutencao');
  const minutos = Math.max(5, Math.min(240, Number(inputMin?.value || 30)));
  const btn = document.getElementById('btn-confirmar-manutencao');

  if (btn) {
    btn.disabled = true;
    btn.textContent = novoEstado ? 'Ativando...' : 'Liberando...';
  }

  const { error } = await sb
    .from('app_config')
    .upsert(
      {
        id: 1,
        em_manutencao: novoEstado,
        previsao_minutos: minutos,
        atualizado_em: new Date().toISOString(),
        atualizado_por: usuarioLogado.email
      },
      { onConflict: 'id' }
    );

  if (btn) {
    btn.disabled = false;
  }

  if (error) {
    alert('Erro ao atualizar período de manutenção: ' + error.message);
    abrirModalManutencaoConfig();
    return;
  }

  estadoManutencao.ativo = novoEstado;
  estadoManutencao.previsao_minutos = minutos;

  fecharModalManutencaoConfig();
  atualizarInterfaceModoManutencao();
}


// =========================================================================
// MOTOR DE ROLAGEM INTELIGENTE DO TOPO (GPU TRANSFORM — ZERO TREMOR)
// - Celular (<=768px): oculta Header + 4 Cards + 4 Filtros, deixando SOMENTE a Pesquisa no topo
// - PC (>768px): oculta SOMENTE os 4 Cards, mantendo Header + Pesquisa + 4 Filtros
// - Em 0..H_ocultavel: acompanha a rolagem para a 1ª O.S. ficar 100% inteira antes de esconder
// - Lá embaixo (ex.: OS 100): basta um scroll para cima que tudo reaparece suavemente!
// =========================================================================
const shellState = {
  hHeader: 0,
  hCards: 0,
  hSearch: 0,
  hPills: 0,
  hAboveSearch: 0,
  hHideTotal: 0,
  isMobile: false,
  mode: 'auto', // 'auto' (zona inicial 0..hHideTotal) | 'hidden' | 'shown'
  lastScrollY: 0,
  accDelta: 0,
  lastModeSwitchAt: 0,
  ticking: false
};

function obterElementosShell() {
  return {
    shell: document.getElementById('sticky-shell'),
    spacer: document.getElementById('top-shell-spacer'),
    header: document.getElementById('shell-header'),
    cards: document.getElementById('shell-cards'),
    search: document.getElementById('shell-search'),
    pills: document.getElementById('shell-pills')
  };
}

function aplicarTransformsShell(yHeader, yCards, ySearch, yPills, animar) {
  const els = obterElementosShell();
  if (!els.shell || !els.header) return;

  els.shell.classList.toggle('shell-animated', Boolean(animar));

  els.header.style.transform = `translate3d(0, ${yHeader}px, 0)`;
  if (els.cards) els.cards.style.transform = `translate3d(0, ${yCards}px, 0)`;
  if (els.search) els.search.style.transform = `translate3d(0, ${ySearch}px, 0)`;
  if (els.pills) els.pills.style.transform = `translate3d(0, ${yPills}px, 0)`;

  const headerOculto = Math.abs(yHeader) >= shellState.hHeader - 2 && shellState.hHeader > 0;
  const cardsOcultos = Math.abs(yCards) >= shellState.hAboveSearch - 2 && shellState.hCards > 0;
  const pillsOcultos = Math.abs(yPills - ySearch) >= shellState.hPills - 2 && shellState.hPills > 0;

  els.header.classList.toggle('layer-hidden', headerOculto);
  if (els.cards) els.cards.classList.toggle('layer-hidden', cardsOcultos);
  if (els.pills) {
    els.pills.classList.toggle('layer-hidden', pillsOcultos);
    els.pills.style.opacity = pillsOcultos ? '0' : '1';
  }
  if (els.search) {
    els.search.classList.toggle('compact-bottom-border', pillsOcultos);
  }
}

function aplicarEstadoShell(progressoPx, animar) {
  const s = shellState;
  const p = Math.max(0, Math.min(s.hHideTotal, progressoPx));

  if (telaAtual !== 'home') {
    aplicarTransformsShell(0, 0, 0, 0, false);
    return;
  }

  // Mesmo padrão unificado para PC e Celular:
  // Fase 1 (0 .. hAboveSearch): Header + 4 Cards sobem juntos levando Search e Pills 1:1
  // Fase 2 (hAboveSearch .. hHideTotal): Search trava no topo (0px), Pills recolhe atrás do Search
  // Somente após hHideTotal a primeira O.S. começa a passar por baixo da barra de pesquisa
  const yTop = -Math.min(p, s.hAboveSearch);
  const extraPills = Math.max(0, p - s.hAboveSearch);
  const yPills = yTop - extraPills;
  aplicarTransformsShell(yTop, yTop, yTop, yPills, animar);
}

function recalcularDimensoesShell() {
  const els = obterElementosShell();
  if (!els.shell || !els.spacer || !els.header) return;

  const naHome = telaAtual === 'home';
  document.querySelectorAll('.home-only-layer').forEach((el) => {
    el.style.display = naHome ? '' : 'none';
  });

  shellState.isMobile = window.innerWidth <= 768;
  shellState.hHeader = Math.ceil(els.header.getBoundingClientRect().height);

  if (!naHome) {
    shellState.hCards = 0;
    shellState.hSearch = 0;
    shellState.hPills = 0;
    shellState.hAboveSearch = 0;
    shellState.hHideTotal = 0;
    els.spacer.style.height = `${shellState.hHeader}px`;
    aplicarTransformsShell(0, 0, 0, 0, false);
    return;
  }

  shellState.hCards = els.cards ? Math.ceil(els.cards.getBoundingClientRect().height) : 0;
  shellState.hSearch = els.search ? Math.ceil(els.search.getBoundingClientRect().height) : 0;
  shellState.hPills = els.pills ? Math.ceil(els.pills.getBoundingClientRect().height) : 0;

  const alturaTotal = shellState.hHeader + shellState.hCards + shellState.hSearch + shellState.hPills;
  els.spacer.style.height = `${alturaTotal}px`;

  // PC e Celular ocultam Header + 4 Cards + 4 Filtros, deixando apenas a barra de pesquisa no topo
  shellState.hAboveSearch = shellState.hHeader + shellState.hCards;
  shellState.hHideTotal = shellState.hHeader + shellState.hCards + shellState.hPills;

  const sy = Math.max(0, window.scrollY || window.pageYOffset || 0);
  if (sy <= shellState.hHideTotal) {
    shellState.mode = 'auto';
    aplicarEstadoShell(sy, false);
  } else if (shellState.mode === 'shown') {
    aplicarEstadoShell(0, false);
  } else {
    shellState.mode = 'hidden';
    aplicarEstadoShell(shellState.hHideTotal, false);
  }
}

function inicializarControleScrollShell() {
  recalcularDimensoesShell();
  shellState.lastScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);

  window.addEventListener(
    'scroll',
    () => {
      if (shellState.ticking) return;
      shellState.ticking = true;

      window.requestAnimationFrame(() => {
        shellState.ticking = false;

        if (telaAtual !== 'home' || algumModalAberto()) {
          shellState.lastScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
          shellState.accDelta = 0;
          return;
        }

        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const sy = Math.min(Math.max(0, window.scrollY || window.pageYOffset || 0), maxScroll);
        const delta = sy - shellState.lastScrollY;
        shellState.lastScrollY = sy;

        if (delta === 0) return;

        // Zera acumulador se mudou de direção
        if ((delta > 0 && shellState.accDelta < 0) || (delta < 0 && shellState.accDelta > 0)) {
          shellState.accDelta = 0;
        }
        shellState.accDelta += delta;

        const hHide = shellState.hHideTotal;
        const agora = performance.now();

        // No topo absoluto: sempre 100% visível e pronto para próxima descida natural
        if (sy <= 2) {
          shellState.mode = 'auto';
          shellState.accDelta = 0;
          aplicarEstadoShell(0, false);
          return;
        }

        // Zona inicial (0 < sy <= hHide):
        // Se estava revelado vindo de baixo (mode === 'shown'), mantém tudo visível até encostar no topo
        if (sy <= hHide) {
          if (shellState.mode === 'shown') {
            if (delta > 0 && shellState.accDelta >= 22) {
              shellState.mode = 'auto';
              aplicarEstadoShell(sy, true);
            } else {
              aplicarEstadoShell(0, true);
            }
            return;
          }

          shellState.mode = 'auto';
          // Movimento suave de roda de mouse (salto maior) anima; toque contínuo acompanha 1:1
          const usarAnim = Math.abs(delta) >= 35;
          aplicarEstadoShell(sy, usarAnim);
          return;
        }

        // Zona abaixo do topo (ex.: da 1ª O.S. até a O.S. 100):
        // Se acabou de cruzar hHide vindo da zona inicial, entra em 'hidden' sem pulo
        if (shellState.mode === 'auto') {
          shellState.mode = 'hidden';
          shellState.accDelta = 0;
          aplicarEstadoShell(hHide, Math.abs(delta) >= 35);
          return;
        }

        // Cooldown leve anti-tremor (140ms) entre inversões rápidas
        if (agora - shellState.lastModeSwitchAt < 140) {
          return;
        }

        // Rolou para cima (mesmo na OS 100): reaparece suavemente!
        if (shellState.mode === 'hidden' && shellState.accDelta <= -18) {
          shellState.mode = 'shown';
          shellState.accDelta = 0;
          shellState.lastModeSwitchAt = agora;
          aplicarEstadoShell(0, true);
          return;
        }

        // Rolou para baixo novamente: recolhe suavemente!
        if (shellState.mode === 'shown' && shellState.accDelta >= 24) {
          shellState.mode = 'hidden';
          shellState.accDelta = 0;
          shellState.lastModeSwitchAt = agora;
          aplicarEstadoShell(hHide, true);
        }
      });
    },
    { passive: true }
  );

  window.addEventListener(
    'resize',
    () => {
      atualizarInterfaceModoManutencao();
      recalcularDimensoesShell();
    },
    { passive: true }
  );
}

// =========================================================================
// INDICADOR AZUL DESLIZANTE DA BARRA INFERIOR (MEDIÇÃO REAL DO DOM)
// =========================================================================
function atualizarIndicadorDock(chaveAtiva, imediato = false) {
  const dock = document.getElementById('floating-dock');
  const indicador = document.getElementById('dock-indicator');
  if (!dock || !indicador || !usuarioLogado) return;

  const mapaBotoes = {
    home: document.getElementById('dock-btn-home'),
    'nova-os': document.getElementById('dock-btn-nova-os'),
    lixeira: document.getElementById('dock-btn-lixeira')
  };

  const chaveValida = chaveAtiva === 'lixeira' && !ehUsuarioMestre() ? 'home' : chaveAtiva;
  const btnAtivo = mapaBotoes[chaveValida];
  if (!btnAtivo || btnAtivo.style.display === 'none') return;

  Object.values(mapaBotoes).forEach((btn) => {
    if (btn) btn.classList.toggle('active', btn === btnAtivo);
  });

  const posicionar = () => {
    const esquerda = btnAtivo.offsetLeft;
    const largura = btnAtivo.offsetWidth;
    if (!largura) return;

    indicador.style.transition = imediato ? 'none' : '';
    indicador.style.width = `${largura}px`;
    indicador.style.transform = `translateX(${esquerda}px)`;

    if (imediato) {
      void indicador.offsetWidth;
      indicador.style.transition = '';
    }
  };

  requestAnimationFrame(posicionar);
}

function inicializarSincronizacaoDock() {
  window.addEventListener('resize', () => {
    if (!usuarioLogado) return;
    const modalNovaAberto = document.getElementById('modal-nova-os')?.style.display === 'flex';
    atualizarIndicadorDock(modalNovaAberto ? 'nova-os' : telaAtual, true);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      recalcularDimensoesShell();
      if (usuarioLogado) atualizarIndicadorDock(telaAtual, true);
    });
  }
}

// =========================================================================
// NAVEGAÇÃO ENTRE TELAS (INÍCIO <-> LIXEIRA) + ANIMAÇÃO + SWIPE NO CELULAR
// =========================================================================
function navegarTela(destino, opcoes = {}) {
  const { animar = true } = opcoes;
  const homeScreen = document.getElementById('app-screen');
  const lixeiraScreen = document.getElementById('lixeira-screen');

  // Lixeira permitida SOMENTE para Usuário Mestre
  const destinoValido = destino === 'lixeira' && ehUsuarioMestre() ? 'lixeira' : 'home';
  const mudouDeTela = telaAtual !== destinoValido;
  telaAtual = destinoValido;

  if (destinoValido === 'lixeira') {
    homeScreen.style.display = 'none';
    lixeiraScreen.style.display = 'block';

    if (animar && mudouDeTela) {
      aplicarAnimacaoTela(lixeiraScreen, 'anim-slide-from-right');
    }

    abrirListaExcluidas();
    atualizarContadorExcluidas();
  } else {
    lixeiraScreen.style.display = 'none';
    homeScreen.style.display = 'block';

    if (animar && mudouDeTela) {
      aplicarAnimacaoTela(homeScreen, 'anim-slide-from-left');
    }
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
  shellState.mode = 'auto';
  shellState.accDelta = 0;
  requestAnimationFrame(() => recalcularDimensoesShell());

  if (usuarioLogado) {
    atualizarIndicadorDock(destinoValido, !animar);
  }
}

function aplicarAnimacaoTela(elemento, classeAnimacao) {
  if (!elemento) return;
  elemento.classList.remove('anim-slide-from-right', 'anim-slide-from-left');
  void elemento.offsetWidth;
  elemento.classList.add(classeAnimacao);
}

function algumModalAberto() {
  const modais = document.querySelectorAll('.modal');
  for (const modal of modais) {
    if (modal.style.display === 'flex') return true;
  }
  return false;
}

function inicializarGestosSwipe() {
  let toqueInicioX = 0;
  let toqueInicioY = 0;
  let arrastandoHorizontal = false;
  let ignorarGesto = false;

  document.addEventListener(
    'touchstart',
    (e) => {
      // Swipe para Lixeira apenas para Usuário Mestre
      if (!ehUsuarioMestre() || algumModalAberto() || e.touches.length !== 1) {
        ignorarGesto = true;
        return;
      }

      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        ignorarGesto = true;
        return;
      }

      ignorarGesto = false;
      arrastandoHorizontal = false;
      toqueInicioX = e.touches[0].clientX;
      toqueInicioY = e.touches[0].clientY;
    },
    { passive: true }
  );

  document.addEventListener(
    'touchmove',
    (e) => {
      if (ignorarGesto || !ehUsuarioMestre() || algumModalAberto() || e.touches.length !== 1) return;

      const deltaX = e.touches[0].clientX - toqueInicioX;
      const deltaY = e.touches[0].clientY - toqueInicioY;

      if (!arrastandoHorizontal) {
        if (Math.abs(deltaX) > 14 && Math.abs(deltaX) > Math.abs(deltaY) * 1.35) {
          arrastandoHorizontal = true;
        } else if (Math.abs(deltaY) > 14) {
          ignorarGesto = true;
          return;
        }
      }

      if (arrastandoHorizontal) {
        const podeIrDireita = telaAtual === 'home' && deltaX < 0;
        const podeIrEsquerda = telaAtual === 'lixeira' && deltaX > 0;
        const resistencia = podeIrDireita || podeIrEsquerda ? 0.24 : 0.07;

        const telaAtivaEl =
          telaAtual === 'lixeira'
            ? document.getElementById('lixeira-screen')
            : document.getElementById('app-screen');

        if (telaAtivaEl) {
          telaAtivaEl.style.transition = 'none';
          telaAtivaEl.style.transform = `translateX(${deltaX * resistencia}px)`;
        }
      }
    },
    { passive: true }
  );

  document.addEventListener(
    'touchend',
    (e) => {
      const telaAtivaEl =
        telaAtual === 'lixeira'
          ? document.getElementById('lixeira-screen')
          : document.getElementById('app-screen');

      if (telaAtivaEl) {
        telaAtivaEl.style.transform = '';
        telaAtivaEl.style.transition = '';
      }

      if (ignorarGesto || !arrastandoHorizontal || !ehUsuarioMestre() || algumModalAberto()) {
        ignorarGesto = false;
        arrastandoHorizontal = false;
        return;
      }

      const toqueFimX = e.changedTouches[0].clientX;
      const deltaX = toqueFimX - toqueInicioX;

      if (deltaX < -55 && telaAtual === 'home') {
        navegarTela('lixeira', { animar: true });
      } else if (deltaX > 55 && telaAtual === 'lixeira') {
        navegarTela('home', { animar: true });
      }

      ignorarGesto = false;
      arrastandoHorizontal = false;
    },
    { passive: true }
  );
}

// =========================================================================
// CARREGAMENTO DE DADOS DO SUPABASE
// =========================================================================
async function carregarOrdensServico() {
  let query = sb
    .from('ordens_servico')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1000);

  // Usuário de Setor consulta somente as OS direcionadas ao seu setor e nunca as excluídas
  if (ehUsuarioSetor()) {
    query = query
      .eq('setor_responsavel', perfilUsuario.setor)
      .neq('status', 'Excluída');
  }

  const { data, error } = await query;

  if (error) {
    console.error('Erro ao carregar O.S.:', error);
    document.getElementById('lista-os-container').innerHTML =
      `<div class="empty-state">Erro ao carregar ordens de serviço: ${escaparHTML(error.message)}</div>`;
    return;
  }

  todasAsOrdens = (data || []).map((os) => normalizarCoerenciaOS(os));

  atualizarContadoresTopo();
  atualizarContadorExcluidas();
  atualizarBotoesFiltroUI();
  renderizarOrdens();
}

function atualizarContadoresTopo() {
  const visiveis = filtrarOrdensPorVisibilidadeUsuario(todasAsOrdens);
  const ativas = visiveis.filter((o) => o.status !== 'Excluída');

  document.getElementById('count-aberto').textContent =
    ativas.filter((o) => ehStatusEmAberto(o.status)).length;
  document.getElementById('count-material').textContent =
    ativas.filter((o) => ehStatusMaterial(o.status)).length;
  document.getElementById('count-andamento').textContent =
    ativas.filter((o) => ehStatusEmAndamento(o.status)).length;
  document.getElementById('count-concluida').textContent =
    ativas.filter((o) => ehStatusConcluido(o.status)).length;
}

// =========================================================================
// PESQUISA GLOBAL DIRETA NO SUPABASE + FILTROS E RENDERIZAÇÃO DOS CARDS
// =========================================================================
function sanitizarTermoPostgrest(termo) {
  return String(termo || '')
    .replace(/[%_(),]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function consultarHistoricoGlobalSupabase(termoOriginal) {
  const termoLimpo = sanitizarTermoPostgrest(termoOriginal);
  if (!termoLimpo) {
    resultadosBuscaGlobal = null;
    renderizarOrdens();
    return;
  }

  const mapaResultados = new Map();

  const padrao = `%${termoLimpo}%`;
  const filtroOr = [
    `id.ilike.${padrao}`,
    `matricula.ilike.${padrao}`,
    `solicitante.ilike.${padrao}`,
    `setor.ilike.${padrao}`,
    `descricao.ilike.${padrao}`,
    `setor_responsavel.ilike.${padrao}`,
    `observacoes.ilike.${padrao}`
  ].join(',');

  let queryBusca = sb
    .from('ordens_servico')
    .select('*')
    .or(filtroOr)
    .order('created_at', { ascending: false })
    .limit(200);

  if (ehUsuarioSetor()) {
    queryBusca = queryBusca
      .eq('setor_responsavel', perfilUsuario.setor)
      .neq('status', 'Excluída');
  }

  const { data: dadosTabela, error: erroTabela } = await queryBusca;

  if (!erroTabela && Array.isArray(dadosTabela)) {
    dadosTabela.forEach((item) => mapaResultados.set(item.id, normalizarCoerenciaOS(item)));
  }

  if (!usuarioLogado && termoLimpo.length >= 2) {
    const { data: dadosRpc, error: erroRpc } = await sb.rpc('buscar_historico_os_publico', {
      p_termo: termoLimpo
    });

    if (!erroRpc && Array.isArray(dadosRpc)) {
      dadosRpc.forEach((item) => mapaResultados.set(item.id, normalizarCoerenciaOS(item)));
    }
  }

  filtrarOrdensPorVisibilidadeUsuario(todasAsOrdens).forEach((item) => {
    if (calcularRelevanciaOS(item, termoOriginal) > 0) {
      mapaResultados.set(item.id, item);
    }
  });

  const termoAtualCampo = (document.getElementById('input-busca')?.value || '').trim();
  if (termoAtualCampo === termoOriginal.trim()) {
    resultadosBuscaGlobal = filtrarOrdensPorVisibilidadeUsuario(Array.from(mapaResultados.values()));
    renderizarOrdens();
  }
}

function aoDigitarBuscaPrincipal() {
  const input = document.getElementById('input-busca');
  const btnLimpar = document.getElementById('btn-limpar-busca');
  const termo = (input.value || '').trim();

  if (btnLimpar) {
    btnLimpar.style.display = termo ? 'flex' : 'none';
  }

  clearTimeout(timerBuscaGlobal);

  if (!termo) {
    resultadosBuscaGlobal = null;
    renderizarOrdens();
    return;
  }

  renderizarOrdens();
  timerBuscaGlobal = setTimeout(() => {
    consultarHistoricoGlobalSupabase(termo);
  }, 240);
}

function limparBuscaPrincipal() {
  clearTimeout(timerBuscaGlobal);
  resultadosBuscaGlobal = null;
  const input = document.getElementById('input-busca');
  input.value = '';
  document.getElementById('btn-limpar-busca').style.display = 'none';
  input.focus();
  atualizarBotoesFiltroUI();
  renderizarOrdens();
}

function filtrarPorCardStatus(status) {
  filtroStatusAtual = filtroStatusAtual === status ? 'Todas' : status;
  atualizarBotoesFiltroUI();
  renderizarOrdens();
}

function selecionarFiltroStatus(status) {
  filtroStatusAtual = status;

  if (status === 'Todas') {
    const selectPrio = document.getElementById('select-prioridade');
    const selectResp = document.getElementById('select-responsavel');
    if (selectPrio) selectPrio.value = '';
    // Para Usuário Setor, o filtro Responsável permanece sempre travado no setor dele
    if (selectResp) {
      selectResp.value = ehUsuarioSetor() ? perfilUsuario.setor : '';
    }
  }

  atualizarBotoesFiltroUI();
  renderizarOrdens();
}

function alternarOrdemData() {
  ordemDataDesc = !ordemDataDesc;
  document.getElementById('seta-ordem-data').textContent = ordemDataDesc ? '↓' : '↑';
  renderizarOrdens();
}

function aplicarFiltros() {
  // Segurança extra: Usuário Setor não altera filtro de setor responsável
  if (ehUsuarioSetor()) {
    const selectResp = document.getElementById('select-responsavel');
    if (selectResp) selectResp.value = perfilUsuario.setor;
  }
  atualizarBotoesFiltroUI();
  renderizarOrdens();
}

function atualizarBotoesFiltroUI() {
  const selectPrio = document.getElementById('select-prioridade');
  const selectResp = document.getElementById('select-responsavel');
  const ehSetor = ehUsuarioSetor();

  const temFiltroSelect = Boolean(selectPrio?.value || (!ehSetor && selectResp?.value));

  const btnTodas = document.getElementById('btn-filtro-todas');
  if (btnTodas) {
    btnTodas.classList.toggle('active', filtroStatusAtual === 'Todas' && !temFiltroSelect);
  }

  const mapaCards = {
    'Em Aberto': document.getElementById('stat-card-aberto'),
    'Aguard. Material': document.getElementById('stat-card-material'),
    'Em Andamento': document.getElementById('stat-card-andamento'),
    'Concluída': document.getElementById('stat-card-concluida')
  };

  Object.entries(mapaCards).forEach(([statusKey, el]) => {
    if (!el) return;
    el.classList.toggle('active-stat', filtroStatusAtual === statusKey);
  });

  const wrapPrio = document.getElementById('wrap-select-prioridade');
  const labelPrio = document.getElementById('label-select-prioridade');
  if (selectPrio) {
    const valPrio = selectPrio.value;
    if (wrapPrio) wrapPrio.classList.toggle('active-filter', Boolean(valPrio));
    if (labelPrio) labelPrio.textContent = valPrio || 'Prioridade';
  }

  const wrapResp = document.getElementById('wrap-select-responsavel');
  const labelResp = document.getElementById('label-select-responsavel');
  const chevronResp = document.getElementById('chevron-select-responsavel');
  if (selectResp) {
    if (ehSetor) {
      selectResp.value = perfilUsuario.setor;
      selectResp.disabled = true;
      if (wrapResp) {
        wrapResp.classList.remove('active-filter');
        wrapResp.classList.add('locked-filter');
        wrapResp.title = `Visualizando exclusivamente O.S. de ${perfilUsuario.setor}`;
      }
      if (labelResp) labelResp.textContent = perfilUsuario.setor;
      if (chevronResp) chevronResp.style.display = 'none';
    } else {
      selectResp.disabled = false;
      const valResp = selectResp.value;
      if (wrapResp) {
        wrapResp.classList.remove('locked-filter');
        wrapResp.classList.toggle('active-filter', Boolean(valResp));
        wrapResp.title = '';
      }
      if (labelResp) labelResp.textContent = valResp || 'Responsável';
      if (chevronResp) chevronResp.style.display = 'block';
    }
  }
}

function renderizarOrdens() {
  const container = document.getElementById('lista-os-container');
  const termoBusca = (document.getElementById('input-busca')?.value || '').trim();
  const filtroPrioridade = document.getElementById('select-prioridade')?.value || '';
  const filtroResponsavel = ehUsuarioSetor()
    ? perfilUsuario.setor
    : (document.getElementById('select-responsavel')?.value || '');

  const baseBruta = termoBusca && Array.isArray(resultadosBuscaGlobal)
    ? resultadosBuscaGlobal
    : todasAsOrdens;

  const fonteDados = filtrarOrdensPorVisibilidadeUsuario(baseBruta);
  const pontuacoes = new Map();

  let filtradas = fonteDados.filter((os) => {
    const ehExcluida = os.status === 'Excluída';
    const ehConcluida = ehStatusConcluido(os.status);

    if (ehUsuarioSetor() && ehExcluida) return false;

    if (filtroResponsavel && os.setor_responsavel !== filtroResponsavel) {
      return false;
    }

    if (filtroPrioridade && os.prioridade !== filtroPrioridade) {
      return false;
    }

    if (!termoBusca) {
      if (ehExcluida) return false;

      if (filtroStatusAtual === 'Todas') {
        return !ehConcluida;
      }

      if (filtroStatusAtual === 'Concluída') {
        return ehConcluida;
      }

      if (filtroStatusAtual === 'Aguard. Material') {
        return ehStatusMaterial(os.status);
      }

      if (filtroStatusAtual === 'Em Aberto') {
        return ehStatusEmAberto(os.status);
      }

      return os.status === filtroStatusAtual;
    }

    const score = calcularRelevanciaOS(os, termoBusca);
    if (score <= 0) return false;

    pontuacoes.set(os.id, score);
    return true;
  });

  filtradas.sort((a, b) => {
    if (termoBusca) {
      const diffScore = (pontuacoes.get(b.id) || 0) - (pontuacoes.get(a.id) || 0);
      if (diffScore !== 0) return diffScore;
    }
    const da = new Date(a.created_at || a.data_abertura || 0).getTime();
    const db = new Date(b.created_at || b.data_abertura || 0).getTime();
    return ordemDataDesc ? db - da : da - db;
  });

  if (filtradas.length === 0) {
    const msgVazio = ehUsuarioSetor()
      ? `Nenhuma Ordem de Serviço encontrada para o setor ${escaparHTML(perfilUsuario.setor)} nos filtros selecionados.`
      : 'Nenhuma Ordem de Serviço encontrada para os filtros selecionados.';
    container.innerHTML = `<div class="empty-state">${msgVazio}</div>`;
    return;
  }

  container.innerHTML = filtradas.map((os) => gerarHTMLCardOS(os, false)).join('');
}

function gerarHTMLCardOS(os, dentroDaLixeira) {
  const ehExcluida = os.status === 'Excluída';
  const ehConcluida = ehStatusConcluido(os.status);
  const classeStatus = obterClasseStatusCard(os.status);
  const classeCard = ehExcluida ? 'os-card os-excluida' : `os-card ${classeStatus}`;
  const idSeguro = escaparHTML(os.id);
  const prio = os.prioridade || 'Média';
  const classePrio = obterClassePrioridade(prio);
  const textoPrio = formatarTextoPrioridade(prio);

  const dataAbertura = formatarDataBR(os.data_abertura || os.created_at);
  const dataPrevisao = formatarDataBR(os.data_previsao);
  const dataConclusao = formatarDataBR(obterDataConclusaoOS(os));
  const progresso = ehConcluida ? 100 : Number(os.progresso || 0);
  const setorResponsavel = os.setor_responsavel ? String(os.setor_responsavel).trim() : '';
  const estaExcluindoEsteCard = idsEmExclusao.has(os.id);
  const qtdAnexos = Array.isArray(os.anexos) ? os.anexos.length : 0;

  // Permissões por perfil
  const podeMestre = Boolean(ehUsuarioMestre() && !ehExcluida && !dentroDaLixeira);
  const podeOperarProgresso = Boolean((ehUsuarioMestre() || ehUsuarioSetor()) && !ehExcluida && !dentroDaLixeira);

  let textoProxStatus = 'Aguard. Material';
  let valorProxStatus = 'Aguard. Material';
  if (ehStatusMaterial(os.status)) {
    textoProxStatus = 'Em Andamento';
    valorProxStatus = 'Em Andamento';
  } else if (ehStatusEmAndamento(os.status)) {
    textoProxStatus = 'Concluir O.S.';
    valorProxStatus = 'Concluída';
  } else if (ehConcluida) {
    textoProxStatus = 'Reabrir O.S.';
    valorProxStatus = 'Em Andamento';
  }

  const textoBotaoSetor = setorResponsavel
    ? `Setor: ${escaparHTML(setorResponsavel)}`
    : 'Direcionar Responsável';

  // Badge de prioridade com "Prioridade:" em negrito (clicável somente para Mestre)
  const badgePrioridadeHTML = podeMestre
    ? `<button type="button" class="badge-prioridade ${classePrio} clickable" onclick="abrirModalPrioridade('${idSeguro}')" title="Clique para alterar a prioridade">
         <strong>Prioridade:</strong> ${escaparHTML(textoPrio)}
       </button>`
    : `<span class="badge-prioridade ${classePrio}">
         <strong>Prioridade:</strong> ${escaparHTML(textoPrio)}
       </span>`;

  // Botão Excluir no cabeçalho (somente Mestre)
  const botaoExcluirHeaderHTML = podeMestre
    ? `<button type="button" id="btn-excluir-card-${idSeguro}" class="btn-excluir-header" ${estaExcluindoEsteCard ? 'disabled' : ''} onclick="abrirModalExcluir('${idSeguro}')" title="Excluir O.S.">
         ${SVG.trash}
         <span>${estaExcluindoEsteCard ? 'Excluindo...' : 'Excluir'}</span>
       </button>`
    : '';

  // Botão lápis da Previsão de Conclusão (somente Mestre)
  const botaoLapisPrevisaoHTML = podeMestre
    ? `<button type="button" class="btn-inline-icon" onclick="abrirModalPrevisao('${idSeguro}')" title="Alterar previsão de conclusão" aria-label="Alterar previsão de conclusão">
         ${SVG.pencil}
       </button>`
    : '';

  // Botão de Setor Responsável na linha 2 dos 4 botões
  let botaoSetorGridHTML = '';
  if (podeMestre) {
    botaoSetorGridHTML = `
      <button type="button" class="btn-card-action" onclick="abrirModalDirecionarSetor('${idSeguro}')">
        ${SVG.compass}
        <span>${textoBotaoSetor}</span>
      </button>
    `;
  } else if (ehUsuarioSetor() && !ehExcluida && !dentroDaLixeira) {
    botaoSetorGridHTML = `
      <button type="button" class="btn-card-action readonly-btn" disabled title="Apenas o líder do predial pode alterar o setor responsável">
        ${SVG.lock}
        <span>${textoBotaoSetor}</span>
      </button>
    `;
  }

  return `
    <article class="${classeCard}" data-os-id="${idSeguro}">
      <div class="os-card-header">
        <div class="os-id">
          ${SVG.wrench}
          <span>${idSeguro}</span>
          ${/\.99$/.test(String(os.id || '')) ? `<span class="badge-os-teste">TESTE</span>` : ''}
        </div>
        <div class="badges-group">
          ${ehExcluida ? `<span class="badge-excluida">Excluída</span>` : ''}
          ${badgePrioridadeHTML}
          ${botaoExcluirHeaderHTML}
        </div>
      </div>

      <div class="os-local">Local: ${escaparHTML(os.setor)}</div>
      <div class="os-descricao"><strong>Solicitação:</strong> ${escaparHTML(os.descricao)}</div>

      <div class="os-meta-box">
        <!-- Linha das datas: no PC lado a lado (Abertura | Previsão de Conclusão | Data de Conclusão); no celular empilhadas -->
        <div class="os-dates-row ${ehConcluida ? 'has-conclusao' : ''}">
          <div class="os-meta-row">
            <span class="os-meta-label">Abertura:</span>
            <span class="os-meta-val">${SVG.calendar} ${dataAbertura}</span>
          </div>
          <div class="os-meta-row meta-center">
            <span class="os-meta-label">Previsão de Conclusão:</span>
            <span class="os-meta-val">${SVG.calendar} ${dataPrevisao} ${botaoLapisPrevisaoHTML}</span>
          </div>
          ${ehConcluida ? `
            <div class="os-meta-row meta-right">
              <span class="os-meta-label">Conclusão:</span>
              <span class="os-meta-val conclusao-val">${SVG.checkCircle} ${dataConclusao}</span>
            </div>
          ` : ''}
        </div>

        <!-- Linha Solicitante + Setor Responsável -->
        <div class="os-people-row">
          <div class="os-meta-row">
            <span class="os-meta-label">Solicitante:</span>
            <span class="os-meta-val">${SVG.user} ${escaparHTML(os.solicitante)} (Mat: ${escaparHTML(os.matricula)})</span>
          </div>
          ${setorResponsavel ? `
            <div class="os-meta-row">
              <span class="os-meta-label">Setor Responsável:</span>
              <span class="os-meta-val"><span class="setor-resp-highlight">${escaparHTML(setorResponsavel)}</span></span>
            </div>
          ` : ''}
        </div>
      </div>

      ${ehExcluida ? `
        <div class="box-motivo-exclusao">
          <strong>Motivo da exclusão:</strong> ${escaparHTML(os.motivo_exclusao || 'Não informado')}
        </div>
      ` : `
        <div
          class="os-progress-section ${podeOperarProgresso ? 'clickable' : ''}"
          ${podeOperarProgresso ? `onclick="abrirModalProgresso('${idSeguro}')" title="Clique para alterar o progresso"` : ''}
        >
          <div class="os-progress-header">
            <span>
              <strong>Etapa:</strong> ${escaparHTML(os.status || 'Em Aberto')}
              ${podeOperarProgresso ? `<span class="progress-edit-hint">• editar</span>` : ''}
            </span>
            <span><strong>Progresso:</strong> ${progresso}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${progresso}%;"></div>
          </div>
        </div>
      `}

      <!-- 4 botões padronizados em grade 2x2 -->
      <div class="os-actions-grid">
        <button type="button" class="btn-card-action" onclick="abrirDetalhesOS('${idSeguro}')">
          ${SVG.eye}
          <span>Visualizar O.S. Completa</span>
        </button>

        <button type="button" class="btn-card-action" onclick="abrirArquivosOS('${idSeguro}')">
          ${SVG.folder}
          <span>Visualizar Arquivos${qtdAnexos > 0 ? ` (${qtdAnexos})` : ''}</span>
        </button>

        ${podeOperarProgresso ? `
          <button type="button" class="btn-card-action" onclick="avancarStatusOS('${idSeguro}', '${valorProxStatus}')">
            ${SVG.box}
            <span>${textoProxStatus}</span>
          </button>

          ${botaoSetorGridHTML}
        ` : ''}
      </div>

      ${ehUsuarioMestre() && ehExcluida ? `
        <div class="os-trash-actions ${ehSuperAdmin() ? '' : 'single-col'}">
          <button type="button" class="btn-card-restore" onclick="abrirModalRestaurar('${idSeguro}')">
            ${SVG.restore}
            <span>Restaurar O.S.</span>
          </button>
          ${ehSuperAdmin() ? `
            <button type="button" class="btn-card-delete-forever" onclick="abrirModalExcluirDefinitivo('${idSeguro}')">
              ${SVG.trash}
              <span>Excluir Definitivamente</span>
            </button>
          ` : ''}
        </div>
      ` : ''}
    </article>
  `;
}

// =========================================================================
// MODAL COMPACTO: PREVISÃO DE CONCLUSÃO (SOMENTE MESTRE + DATA >= ABERTURA)
// =========================================================================
function abrirModalPrevisao(idOS) {
  if (!ehUsuarioMestre()) return;
  const os = buscarOSPorId(idOS);
  if (!os) return;

  const aberturaISO = extrairDataISODaOS(os.data_abertura || os.created_at);
  const inputData = document.getElementById('input-data-previsao');
  const infoEl = document.getElementById('previsao-abertura-info');

  document.getElementById('previsao-os-id').value = os.id;
  document.getElementById('previsao-os-id-label').textContent = os.id;

  if (inputData) {
    if (aberturaISO) {
      inputData.min = aberturaISO;
    } else {
      inputData.removeAttribute('min');
    }
    inputData.value = os.data_previsao ? extrairDataISODaOS(os.data_previsao) : '';
  }

  if (infoEl) {
    infoEl.innerHTML = aberturaISO
      ? `Data de abertura da O.S.: <strong>${formatarDataBR(aberturaISO)}</strong>. A previsão não pode ser anterior a essa data.`
      : 'Selecione a data prevista de conclusão.';
  }

  document.getElementById('modal-editar-previsao').style.display = 'flex';
}

function fecharModalPrevisao() {
  document.getElementById('modal-editar-previsao').style.display = 'none';
}

async function salvarPrevisaoOS(event) {
  event.preventDefault();
  if (!ehUsuarioMestre()) return;

  const idOS = document.getElementById('previsao-os-id').value;
  const os = buscarOSPorId(idOS);
  const data_previsao = document.getElementById('input-data-previsao').value || null;

  // Regra 9: Previsão de conclusão não pode ser menor que a data de abertura da OS
  if (data_previsao && os) {
    const aberturaISO = extrairDataISODaOS(os.data_abertura || os.created_at);
    if (aberturaISO && data_previsao < aberturaISO) {
      alert(`A previsão de conclusão não pode ser anterior à data de abertura da O.S. (${formatarDataBR(aberturaISO)}).`);
      return;
    }
  }

  const btn = document.getElementById('btn-salvar-previsao');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Salvando...';
  }

  const { error } = await sb
    .from('ordens_servico')
    .update({ data_previsao })
    .eq('id', idOS);

  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Salvar';
  }

  if (error) {
    alert('Erro ao salvar previsão de conclusão: ' + error.message);
    return;
  }

  sincronizarOSNaMemoria(idOS, { data_previsao });
  fecharModalPrevisao();
  renderizarOrdens();
}

// =========================================================================
// MODAL COMPACTO: ALTERAR PRIORIDADE (SOMENTE MESTRE)
// =========================================================================
function abrirModalPrioridade(idOS) {
  if (!ehUsuarioMestre()) return;
  const os = buscarOSPorId(idOS);
  if (!os) return;

  osIdPrioridadeAtual = os.id;
  prioridadeSelecionadaModal = os.prioridade || 'Média';
  document.getElementById('prioridade-os-id-label').textContent = os.id;

  renderizarOpcoesPrioridadeModal();
  document.getElementById('modal-editar-prioridade').style.display = 'flex';
}

function renderizarOpcoesPrioridadeModal() {
  const container = document.getElementById('lista-opcoes-prioridade');
  container.innerHTML = PRIORIDADES_OFICIAIS.map((prio) => {
    const selecionada = prioridadeSelecionadaModal === prio;
    const classe = obterClassePrioridade(prio);
    const label = formatarTextoPrioridade(prio);
    return `
      <button
        type="button"
        class="setor-option-btn ${selecionada ? 'selected' : ''}"
        onclick="selecionarOpcaoPrioridade('${escaparHTML(prio)}')"
      >
        <span>${selecionada ? '●' : '○'}</span>
        <span class="badge-prioridade ${classe}"><strong>Prioridade:</strong> ${escaparHTML(label)}</span>
      </button>
    `;
  }).join('');
}

function selecionarOpcaoPrioridade(prio) {
  prioridadeSelecionadaModal = prio;
  renderizarOpcoesPrioridadeModal();
}

function fecharModalPrioridade() {
  osIdPrioridadeAtual = null;
  document.getElementById('modal-editar-prioridade').style.display = 'none';
}

async function salvarPrioridadeOS() {
  if (!ehUsuarioMestre() || !osIdPrioridadeAtual) return;
  const btn = document.getElementById('btn-salvar-prioridade');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Salvando...';
  }

  const { error } = await sb
    .from('ordens_servico')
    .update({ prioridade: prioridadeSelecionadaModal })
    .eq('id', osIdPrioridadeAtual);

  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Salvar';
  }

  if (error) {
    alert('Erro ao alterar prioridade: ' + error.message);
    return;
  }

  sincronizarOSNaMemoria(osIdPrioridadeAtual, { prioridade: prioridadeSelecionadaModal });
  fecharModalPrioridade();
  renderizarOrdens();
}

// =========================================================================
// MODAL COMPACTO: ATUALIZAR PROGRESSO (MESTRE E USUÁRIO DE SETOR)
// =========================================================================
function abrirModalProgresso(idOS) {
  if (!ehUsuarioMestre() && !ehUsuarioSetor()) return;
  const os = buscarOSPorId(idOS);
  if (!os) return;
  if (ehUsuarioSetor() && os.setor_responsavel !== perfilUsuario.setor) return;

  osIdProgressoAtual = os.id;
  progressoSelecionadoModal = ehStatusConcluido(os.status) ? 100 : Number(os.progresso || 0);

  document.getElementById('progresso-os-id-label').textContent = os.id;
  const slider = document.getElementById('input-slider-progresso');
  if (slider) slider.value = progressoSelecionadoModal;

  atualizarPreviewModalProgresso(progressoSelecionadoModal);
  document.getElementById('modal-editar-progresso').style.display = 'flex';
}

function atualizarPreviewModalProgresso(valor) {
  const num = Math.max(0, Math.min(100, Number(valor || 0)));
  progressoSelecionadoModal = num;

  const os = buscarOSPorId(osIdProgressoAtual);
  const resultado = calcularStatusPorProgressoManual(num, os?.status);

  const numEl = document.getElementById('progresso-modal-numero');
  const statusEl = document.getElementById('progresso-modal-status-preview');
  if (numEl) {
    numEl.textContent = `${resultado.progresso}%`;
    numEl.style.color = resultado.progresso === 100 ? '#16a34a' : '#2563eb';
  }
  if (statusEl) {
    statusEl.textContent = `Etapa resultante: ${resultado.status}`;
  }

  document.querySelectorAll('#modal-editar-progresso .btn-atalho-prog').forEach((btn) => {
    btn.classList.toggle('selected', Number(btn.dataset.prog) === num);
  });
}

function selecionarAtalhoProgresso(valor) {
  const slider = document.getElementById('input-slider-progresso');
  if (slider) slider.value = valor;
  atualizarPreviewModalProgresso(valor);
}

function fecharModalProgresso() {
  osIdProgressoAtual = null;
  document.getElementById('modal-editar-progresso').style.display = 'none';
}

async function salvarProgressoModal() {
  if ((!ehUsuarioMestre() && !ehUsuarioSetor()) || !osIdProgressoAtual) return;
  const os = buscarOSPorId(osIdProgressoAtual);
  if (!os) return;
  if (ehUsuarioSetor() && os.setor_responsavel !== perfilUsuario.setor) return;

  const idAlvo = osIdProgressoAtual;
  const resultado = calcularStatusPorProgressoManual(progressoSelecionadoModal, os.status);

  // Ao levar o progresso a 100% (Concluída), abre o modal de conclusão com opção de anexar fotos do resultado
  if (ehStatusConcluido(resultado.status) && !ehStatusConcluido(os.status)) {
    fecharModalProgresso();
    abrirModalConcluirOS(idAlvo);
    return;
  }

  const btn = document.getElementById('btn-salvar-progresso');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Salvando...';
  }

  const { error, data_conclusao } = await atualizarStatusProgressoNoBanco(
    idAlvo,
    resultado.status,
    resultado.progresso
  );

  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Salvar';
  }

  if (error) {
    alert('Erro ao atualizar progresso: ' + error.message);
    return;
  }

  if (ehStatusConcluido(resultado.status)) {
    await concluirTodasSubtarefasDaOS(idAlvo);
  }

  sincronizarOSNaMemoria(idAlvo, {
    status: resultado.status,
    progresso: resultado.progresso,
    data_conclusao
  });
  fecharModalProgresso();
  atualizarContadoresTopo();
  renderizarOrdens();
}

async function concluirTodasSubtarefasDaOS(idOS) {
  if ((!ehUsuarioMestre() && !ehUsuarioSetor()) || !idOS) return;

  const { error } = await sb
    .from('sub_tarefas')
    .update({ concluida: true })
    .eq('os_id', idOS)
    .eq('concluida', false);

  if (error) {
    console.warn('Aviso ao concluir subtarefas automaticamente:', error.message);
    return;
  }

  const cached = cacheSubtarefasPorOS.get(idOS);
  if (Array.isArray(cached)) {
    cacheSubtarefasPorOS.set(
      idOS,
      cached.map((sub) => ({ ...sub, concluida: true }))
    );
  }
}

// =========================================================================
// BOTÃO RÁPIDO DE STATUS NO CARD (MESTRE E USUÁRIO DE SETOR)
// =========================================================================
async function avancarStatusOS(idOS, novoStatus) {
  if (!ehUsuarioMestre() && !ehUsuarioSetor()) return;
  const os = buscarOSPorId(idOS);
  if (!os) return;
  if (ehUsuarioSetor() && os.setor_responsavel !== perfilUsuario.setor) return;

  const resultado = calcularTransicaoBotaoStatus(os.status || 'Em Aberto', novoStatus, os.progresso || 0);

  // Ao clicar em "Concluir O.S.", abre a tela de conclusão com opção de anexar fotos/arquivo do serviço pronto
  if (ehStatusConcluido(resultado.status)) {
    abrirModalConcluirOS(idOS);
    return;
  }

  const { error, data_conclusao } = await atualizarStatusProgressoNoBanco(
    idOS,
    resultado.status,
    resultado.progresso
  );

  if (error) {
    alert('Erro ao atualizar status: ' + error.message);
    return;
  }

  sincronizarOSNaMemoria(idOS, {
    status: resultado.status,
    progresso: resultado.progresso,
    data_conclusao
  });
  atualizarContadoresTopo();
  renderizarOrdens();
}

// =========================================================================
// MODAL DE CONCLUSÃO DA O.S. (COM OPÇÃO DE ANEXAR ATÉ 2 FOTOS E 1 ARQUIVO)
// =========================================================================
function abrirModalConcluirOS(idOS) {
  if (!ehUsuarioMestre() && !ehUsuarioSetor()) return;
  const os = buscarOSPorId(idOS);
  if (!os) return;
  if (ehUsuarioSetor() && os.setor_responsavel !== perfilUsuario.setor) return;

  osIdConclusaoAtual = os.id;
  limparFilaAnexos(arquivosConclusaoOS);
  document.getElementById('concluir-os-id-label').textContent = os.id;
  atualizarPreviewFilaAnexos('conclusao');
  document.getElementById('modal-concluir-os').style.display = 'flex';
}

function fecharModalConcluirOS() {
  osIdConclusaoAtual = null;
  limparFilaAnexos(arquivosConclusaoOS);
  document.getElementById('modal-concluir-os').style.display = 'none';
}

async function confirmarConclusaoOS() {
  if ((!ehUsuarioMestre() && !ehUsuarioSetor()) || !osIdConclusaoAtual) return;
  const idOS = osIdConclusaoAtual;
  const os = buscarOSPorId(idOS);
  if (!os) return;
  if (ehUsuarioSetor() && os.setor_responsavel !== perfilUsuario.setor) return;

  const arquivosParaEnviar = [
    ...arquivosConclusaoOS.fotos.map((item) => item.file),
    ...arquivosConclusaoOS.documentos.map((item) => item.file)
  ];

  const btn = document.getElementById('btn-confirmar-conclusao');
  if (btn) {
    btn.disabled = true;
    btn.textContent = arquivosParaEnviar.length > 0 ? 'Enviando anexos e concluindo...' : 'Concluindo...';
  }

  try {
    const { error, data_conclusao } = await atualizarStatusProgressoNoBanco(idOS, 'Concluída', 100);
    if (error) {
      alert('Erro ao concluir O.S.: ' + error.message);
      return;
    }

    await concluirTodasSubtarefasDaOS(idOS);

    let novosAnexos = [];
    if (arquivosParaEnviar.length > 0) {
      novosAnexos = await enviarArquivosParaOS(idOS, arquivosParaEnviar, 'conclusao');
    }

    const listaAnexosAtualizada = novosAnexos.length > 0
      ? [...(Array.isArray(os.anexos) ? os.anexos : []), ...novosAnexos]
      : os.anexos;

    sincronizarOSNaMemoria(idOS, {
      status: 'Concluída',
      progresso: 100,
      data_conclusao,
      anexos: listaAnexosAtualizada
    });

    fecharModalConcluirOS();
    atualizarContadoresTopo();
    renderizarOrdens();
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Confirmar Conclusão';
    }
  }
}

// =========================================================================
// DIRECIONAMENTO DE SETOR RESPONSÁVEL (SOMENTE MESTRE)
// =========================================================================
function abrirModalDirecionarSetor(idOS) {
  if (!ehUsuarioMestre()) return;
  const os = buscarOSPorId(idOS);
  if (!os) return;

  osIdDirecionamentoAtual = os.id;
  setorSelecionadoModal = os.setor_responsavel || '';

  document.getElementById('direcionar-os-id-label').textContent = os.id;
  const infoAtualEl = document.getElementById('direcionar-setor-atual-info');
  infoAtualEl.innerHTML = os.setor_responsavel
    ? `Setor responsável atual: <strong>${escaparHTML(os.setor_responsavel)}</strong>. Selecione o novo setor abaixo:`
    : 'Selecione o setor responsável pela execução desta Ordem de Serviço:';

  document.getElementById('etapa-selecao-setor').style.display = 'block';
  document.getElementById('etapa-confirmacao-setor').style.display = 'none';

  renderizarOpcoesSetoresModal();
  document.getElementById('modal-direcionar-setor').style.display = 'flex';
}

function renderizarOpcoesSetoresModal() {
  const container = document.getElementById('lista-opcoes-setores');
  container.innerHTML = SETORES_RESPONSAVEIS.map((setor) => {
    const selecionado = setorSelecionadoModal === setor;
    const setorEscapado = escaparHTML(setor);
    return `
      <button
        type="button"
        class="setor-option-btn ${selecionado ? 'selected' : ''}"
        onclick="selecionarOpcaoSetor('${setorEscapado}')"
      >
        <span>${selecionado ? '●' : '○'}</span>
        <span>${setorEscapado}</span>
      </button>
    `;
  }).join('');
}

function selecionarOpcaoSetor(setor) {
  setorSelecionadoModal = setor;
  renderizarOpcoesSetoresModal();
}

function fecharModalDirecionarSetor() {
  osIdDirecionamentoAtual = null;
  setorSelecionadoModal = '';
  document.getElementById('modal-direcionar-setor').style.display = 'none';
}

async function confirmarDirecionamentoSetor() {
  if (!ehUsuarioMestre() || !osIdDirecionamentoAtual) return;

  if (!setorSelecionadoModal || !SETORES_RESPONSAVEIS.includes(setorSelecionadoModal)) {
    alert('Por favor, selecione um dos sete setores responsáveis.');
    return;
  }

  const os = buscarOSPorId(osIdDirecionamentoAtual);
  if (!os) return;

  const setorAnterior = (os.setor_responsavel || '').trim();

  if (setorAnterior && setorAnterior !== setorSelecionadoModal) {
    document.getElementById('etapa-selecao-setor').style.display = 'none';
    document.getElementById('etapa-confirmacao-setor').style.display = 'block';
    document.getElementById('confirm-change-detail').innerHTML =
      `Setor atual: <strong>${escaparHTML(setorAnterior)}</strong> &rarr; Novo setor: <strong>${escaparHTML(setorSelecionadoModal)}</strong>`;
    return;
  }

  if (setorAnterior === setorSelecionadoModal) {
    fecharModalDirecionarSetor();
    return;
  }

  await salvarSetorResponsavelNoSupabase(osIdDirecionamentoAtual, setorSelecionadoModal);
}

function cancelarConfirmacaoSetor() {
  fecharModalDirecionarSetor();
}

async function executarAlteracaoSetorConfirmada() {
  if (!ehUsuarioMestre() || !osIdDirecionamentoAtual || !setorSelecionadoModal) return;
  await salvarSetorResponsavelNoSupabase(osIdDirecionamentoAtual, setorSelecionadoModal);
}

async function salvarSetorResponsavelNoSupabase(idOS, novoSetor) {
  const btnConfirmar = document.getElementById('btn-confirmar-setor');
  const btnConfirmarAlt = document.getElementById('btn-confirmar-alteracao-setor');
  if (btnConfirmar) btnConfirmar.disabled = true;
  if (btnConfirmarAlt) btnConfirmarAlt.disabled = true;

  const { error } = await sb
    .from('ordens_servico')
    .update({ setor_responsavel: novoSetor })
    .eq('id', idOS);

  if (btnConfirmar) btnConfirmar.disabled = false;
  if (btnConfirmarAlt) btnConfirmarAlt.disabled = false;

  if (error) {
    alert('Erro ao salvar setor responsável: ' + error.message);
    return;
  }

  sincronizarOSNaMemoria(idOS, { setor_responsavel: novoSetor });
  fecharModalDirecionarSetor();
  renderizarOrdens();
}

// =========================================================================
// EXCLUSÃO LÓGICA COM MOTIVO OBRIGATÓRIO + LIXEIRA E RESTAURAÇÃO (SOMENTE MESTRE)
// =========================================================================
function abrirModalExcluir(idOS) {
  if (!ehUsuarioMestre() || idsEmExclusao.has(idOS)) return;
  document.getElementById('hidden-excluir-os-id').value = idOS;
  document.getElementById('excluir-os-id-label').textContent = idOS;
  document.getElementById('input-motivo-exclusao').value = '';
  document.getElementById('modal-excluir-os').style.display = 'flex';
}

function fecharModalExcluir() {
  document.getElementById('modal-excluir-os').style.display = 'none';
}

async function confirmarExclusaoOS() {
  if (!ehUsuarioMestre()) return;
  const idOS = document.getElementById('hidden-excluir-os-id').value;
  const motivo = document.getElementById('input-motivo-exclusao').value.trim();

  if (!motivo) {
    alert('Por favor, preencha o motivo da exclusão da O.S.');
    document.getElementById('input-motivo-exclusao').focus();
    return;
  }

  idsEmExclusao.add(idOS);
  renderizarOrdens();

  const btn = document.getElementById('btn-confirmar-exclusao');
  btn.disabled = true;
  btn.textContent = 'Excluindo...';

  const { error } = await sb
    .from('ordens_servico')
    .update({
      status: 'Excluída',
      motivo_exclusao: motivo,
      excluida_em: new Date().toISOString(),
      excluida_por: usuarioLogado?.email || 'Manutenção'
    })
    .eq('id', idOS);

  idsEmExclusao.delete(idOS);
  btn.disabled = false;
  btn.textContent = 'Confirmar Exclusão';

  if (error) {
    renderizarOrdens();
    alert('Erro ao excluir a O.S.: ' + error.message);
    return;
  }

  fecharModalExcluir();
  await carregarOrdensServico();

  const termoAtual = (document.getElementById('input-busca')?.value || '').trim();
  if (termoAtual) {
    await consultarHistoricoGlobalSupabase(termoAtual);
  }
}

function abrirModalRestaurar(idOS) {
  if (!ehUsuarioMestre()) return;
  document.getElementById('hidden-restaurar-os-id').value = idOS;
  document.getElementById('restaurar-os-id-label').textContent = idOS;
  document.getElementById('modal-restaurar-os').style.display = 'flex';
}

function fecharModalRestaurar() {
  document.getElementById('modal-restaurar-os').style.display = 'none';
}

async function confirmarRestauracaoOS() {
  if (!ehUsuarioMestre()) return;
  const idOS = document.getElementById('hidden-restaurar-os-id').value;
  if (!idOS) return;

  const os = buscarOSPorId(idOS);
  const progAtual = Number(os?.progresso || 0);
  const statusRestaurado = progAtual >= 100 ? 'Em Andamento' : progAtual > 0 ? 'Em Andamento' : 'Em Aberto';
  const progRestaurado = progAtual >= 100 ? 75 : progAtual;

  const btn = document.getElementById('btn-confirmar-restauracao');
  btn.disabled = true;
  btn.textContent = 'Restaurando...';

  const { error } = await sb
    .from('ordens_servico')
    .update({
      status: statusRestaurado,
      progresso: progRestaurado,
      motivo_exclusao: null,
      excluida_em: null,
      excluida_por: null
    })
    .eq('id', idOS);

  btn.disabled = false;
  btn.textContent = 'Confirmar Restauração';

  if (error) {
    alert('Erro ao restaurar a O.S.: ' + error.message);
    return;
  }

  fecharModalRestaurar();
  await carregarOrdensServico();

  const termoAtual = (document.getElementById('input-busca')?.value || '').trim();
  if (termoAtual) {
    await consultarHistoricoGlobalSupabase(termoAtual);
  }
}

// =========================================================================
// EXCLUSÃO DEFINITIVA DA LIXEIRA (EXCLUSIVO SUPER ADMIN)
// =========================================================================
function abrirModalExcluirDefinitivo(idOS) {
  if (!ehSuperAdmin()) return;
  const os = buscarOSPorId(idOS);
  if (!os || os.status !== 'Excluída') return;

  document.getElementById('hidden-excluir-def-os-id').value = idOS;
  document.getElementById('excluir-def-os-id-label').textContent = idOS;
  document.getElementById('modal-excluir-definitivo').style.display = 'flex';
}

function fecharModalExcluirDefinitivo() {
  document.getElementById('modal-excluir-definitivo').style.display = 'none';
}

async function confirmarExclusaoDefinitivaOS() {
  if (!ehSuperAdmin()) return;
  const idOS = document.getElementById('hidden-excluir-def-os-id').value;
  if (!idOS) return;

  const os = buscarOSPorId(idOS);
  if (!os || os.status !== 'Excluída') {
    alert('Apenas O.S. que estão na Lixeira podem ser excluídas definitivamente.');
    return;
  }

  const btn = document.getElementById('btn-confirmar-exclusao-def');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Apagando...';
  }

  try {
    // 1. Remover arquivos do Storage (caminhos salvos + arquivos listados na pasta da O.S.)
    const caminhosParaRemover = new Set();
    if (Array.isArray(os.anexos)) {
      os.anexos.forEach((item) => {
        if (item && typeof item === 'object' && item.caminho) {
          caminhosParaRemover.add(item.caminho);
        }
      });
    }

    try {
      const { data: arqPasta } = await sb.storage.from('anexo-os').list(idOS, { limit: 100 });
      if (Array.isArray(arqPasta)) {
        arqPasta.forEach((f) => {
          if (f && f.name && f.name !== '.emptyFolderPlaceholder') {
            caminhosParaRemover.add(`${idOS}/${f.name}`);
          }
        });
      }
    } catch (_e) {}

    if (caminhosParaRemover.size > 0) {
      await sb.storage.from('anexo-os').remove(Array.from(caminhosParaRemover));
    }

    // 2. Remover subtarefas vinculadas (evita erro de FK caso não haja CASCADE)
    await sb.from('sub_tarefas').delete().eq('os_id', idOS);
    cacheSubtarefasPorOS.delete(idOS);

    // 3. Remover fisicamente a O.S. da tabela ordens_servico
    const { error } = await sb
      .from('ordens_servico')
      .delete()
      .eq('id', idOS);

    if (error) {
      alert('Erro ao excluir definitivamente a O.S.: ' + error.message);
      return;
    }

    fecharModalExcluirDefinitivo();
    await carregarOrdensServico();

    const termoAtual = (document.getElementById('input-busca')?.value || '').trim();
    if (termoAtual) {
      await consultarHistoricoGlobalSupabase(termoAtual);
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Excluir Definitivamente';
    }
  }
}

function atualizarContadorExcluidas() {
  if (!ehUsuarioMestre()) {
    const badge = document.getElementById('badge-qtd-excluidas');
    if (badge) badge.textContent = '0';
    return;
  }
  const excluidas = todasAsOrdens.filter((o) => o.status === 'Excluída');
  const badge = document.getElementById('badge-qtd-excluidas');
  if (badge) badge.textContent = excluidas.length;

  const container = document.getElementById('container-os-excluidas');
  if (container && container.style.display !== 'none') {
    renderizarListaExcluidas();
  }
}

function alternarListaExcluidas() {
  if (!ehUsuarioMestre()) return;
  const container = document.getElementById('container-os-excluidas');
  const estaAberta = container.style.display !== 'none';
  if (estaAberta) {
    fecharListaExcluidas();
  } else {
    abrirListaExcluidas();
  }
}

function abrirListaExcluidas() {
  if (!ehUsuarioMestre()) return;
  const container = document.getElementById('container-os-excluidas');
  const card = document.getElementById('card-config-excluidas');
  container.style.display = 'block';
  card?.classList.add('card-aberto');
  renderizarListaExcluidas();
}

function fecharListaExcluidas() {
  const container = document.getElementById('container-os-excluidas');
  const card = document.getElementById('card-config-excluidas');
  if (container) container.style.display = 'none';
  card?.classList.remove('card-aberto');
}

function aoDigitarBuscaExcluidas() {
  const input = document.getElementById('input-busca-excluidas');
  const btnLimpar = document.getElementById('btn-limpar-busca-excluidas');
  if (btnLimpar) {
    btnLimpar.style.display = input.value.trim() ? 'flex' : 'none';
  }
  renderizarListaExcluidas();
}

function limparBuscaExcluidas() {
  const input = document.getElementById('input-busca-excluidas');
  input.value = '';
  document.getElementById('btn-limpar-busca-excluidas').style.display = 'none';
  input.focus();
  renderizarListaExcluidas();
}

function renderizarListaExcluidas() {
  if (!ehUsuarioMestre()) return;
  const listaEl = document.getElementById('lista-os-excluidas');
  const termoBusca = (document.getElementById('input-busca-excluidas')?.value || '').trim();
  const todasExcluidas = todasAsOrdens.filter((o) => o.status === 'Excluída');

  if (todasExcluidas.length === 0) {
    listaEl.innerHTML = `<div class="empty-state">Nenhuma O.S. excluída até o momento.</div>`;
    return;
  }

  const pontuacoes = new Map();
  let filtradas = todasExcluidas.filter((os) => {
    if (!termoBusca) return true;
    const score = calcularRelevanciaOS(os, termoBusca);
    if (score <= 0) return false;
    pontuacoes.set(os.id, score);
    return true;
  });

  if (termoBusca) {
    filtradas.sort((a, b) => (pontuacoes.get(b.id) || 0) - (pontuacoes.get(a.id) || 0));
  }

  if (filtradas.length === 0) {
    listaEl.innerHTML = `<div class="empty-state">Nenhuma O.S. excluída encontrada para "${escaparHTML(termoBusca)}".</div>`;
    return;
  }

  listaEl.innerHTML = filtradas.map((os) => gerarHTMLCardOS(os, true)).join('');
}

// =========================================================================
// CRIAÇÃO DE NOVA O.S. E UPLOAD DE ANEXOS
// =========================================================================
function limparFilaAnexos(fila) {
  if (!fila) return;
  [...(fila.fotos || []), ...(fila.documentos || [])].forEach((item) => {
    if (item && item.previewUrl) {
      try {
        URL.revokeObjectURL(item.previewUrl);
      } catch (_e) {}
    }
  });
  fila.fotos = [];
  fila.documentos = [];
}

function atualizarUIModoOSTeste() {
  const superAdmin = ehSuperAdmin();
  const ativo = superAdmin && modoOSTesteAtivo;

  const btnTeste = document.getElementById('btn-toggle-os-teste');
  const avisoTeste = document.getElementById('aviso-os-teste');
  const btnSubmit = document.getElementById('btn-submit-nova-os');

  if (btnTeste) {
    btnTeste.style.display = superAdmin ? 'inline-flex' : 'none';
    btnTeste.classList.toggle('active', ativo);
    btnTeste.textContent = ativo ? '✓ OS Teste (999.99)' : 'OS Teste';
  }
  if (avisoTeste) {
    avisoTeste.style.display = ativo ? 'block' : 'none';
  }
  if (btnSubmit && !btnSubmit.disabled) {
    btnSubmit.textContent = ativo ? 'Salvar O.S. Teste' : 'Salvar O.S.';
  }
}

function alternarModoOSTeste() {
  if (!ehSuperAdmin()) return;
  modoOSTesteAtivo = !modoOSTesteAtivo;
  atualizarUIModoOSTeste();
}

function abrirModalNovaOS() {
  if (estadoManutencao.ativo && !ehSuperAdmin()) {
    atualizarInterfaceModoManutencao();
    return;
  }
  document.getElementById('form-nova-os').reset();
  limparFilaAnexos(arquivosNovaOS);
  atualizarPreviewFilaAnexos('nova-os');

  // Reseta modo O.S. de Teste sempre ao abrir o modal
  modoOSTesteAtivo = false;
  atualizarUIModoOSTeste();

  // Apenas o Usuário Mestre (Líder) pode escolher a prioridade ao abrir uma O.S.
  const grupoPrio = document.getElementById('grupo-nova-prioridade');
  if (grupoPrio) {
    grupoPrio.style.display = ehUsuarioMestre() ? 'block' : 'none';
  }
  const selectNovaPrio = document.getElementById('nova-prioridade');
  if (selectNovaPrio) {
    selectNovaPrio.value = 'Média';
  }

  document.getElementById('modal-nova-os').style.display = 'flex';

  if (usuarioLogado) {
    atualizarIndicadorDock('nova-os', false);
  }
}

function fecharModalNovaOS() {
  modoOSTesteAtivo = false;
  limparFilaAnexos(arquivosNovaOS);
  document.getElementById('modal-nova-os').style.display = 'none';

  if (usuarioLogado) {
    atualizarIndicadorDock(telaAtual, false);
  }
}

function fecharModalAoClicarFora(event, modalId) {
  if (event.target?.id !== modalId) return;
  if (modalId === 'modal-nova-os') {
    fecharModalNovaOS();
  } else if (modalId === 'modal-concluir-os') {
    fecharModalConcluirOS();
  } else if (modalId === 'modal-origem-foto') {
    fecharModalOrigemFoto();
  } else if (modalId === 'modal-direcionar-setor') {
    fecharModalDirecionarSetor();
  } else if (modalId === 'modal-editar-previsao') {
    fecharModalPrevisao();
  } else if (modalId === 'modal-editar-prioridade') {
    fecharModalPrioridade();
  } else if (modalId === 'modal-editar-progresso') {
    fecharModalProgresso();
  } else if (modalId === 'modal-manutencao-config') {
    fecharModalManutencaoConfig();
  } else if (modalId === 'modal-excluir-definitivo') {
    fecharModalExcluirDefinitivo();
  } else if (modalId === 'modal-instalar-app') {
    fecharModalInstalarApp();
  } else {
    document.getElementById(modalId).style.display = 'none';
  }
}

// =========================================================================
// GERENCIADOR UNIFICADO DE ANEXOS (CÂMERA vs GALERIA + ARQUIVO SEM CÂMERA)
// =========================================================================
function contarAnexosExistentesAbertura(os) {
  const lista = Array.isArray(os?.anexos) ? os.anexos : [];
  let fotos = 0;
  let documentos = 0;
  lista.forEach((item) => {
    if (item && typeof item === 'object' && item.origem === 'conclusao') return;
    if (ehArquivoImagem(item)) fotos++;
    else documentos++;
  });
  return { fotos, documentos };
}

function obterRestantesUpload(modo, osId) {
  if (modo === 'nova-os') {
    return {
      maxFotos: LIMITES_ANEXO.NOVA_OS_FOTOS,
      maxArquivos: LIMITES_ANEXO.NOVA_OS_ARQUIVOS,
      restFotos: Math.max(0, LIMITES_ANEXO.NOVA_OS_FOTOS - arquivosNovaOS.fotos.length),
      restArquivos: Math.max(0, LIMITES_ANEXO.NOVA_OS_ARQUIVOS - arquivosNovaOS.documentos.length)
    };
  }
  if (modo === 'conclusao') {
    return {
      maxFotos: LIMITES_ANEXO.CONCLUSAO_FOTOS,
      maxArquivos: LIMITES_ANEXO.CONCLUSAO_ARQUIVOS,
      restFotos: Math.max(0, LIMITES_ANEXO.CONCLUSAO_FOTOS - arquivosConclusaoOS.fotos.length),
      restArquivos: Math.max(0, LIMITES_ANEXO.CONCLUSAO_ARQUIVOS - arquivosConclusaoOS.documentos.length)
    };
  }
  const os = buscarOSPorId(osId);
  const cont = contarAnexosExistentesAbertura(os);
  return {
    maxFotos: LIMITES_ANEXO.NOVA_OS_FOTOS,
    maxArquivos: LIMITES_ANEXO.NOVA_OS_ARQUIVOS,
    restFotos: Math.max(0, LIMITES_ANEXO.NOVA_OS_FOTOS - cont.fotos),
    restArquivos: Math.max(0, LIMITES_ANEXO.NOVA_OS_ARQUIVOS - cont.documentos)
  };
}

function iniciarAnexoFoto(modo, osId = null) {
  if ((modo === 'detalhes' || modo === 'arquivos') && !ehUsuarioMestre()) return;

  const lim = obterRestantesUpload(modo, osId);
  if (lim.restFotos <= 0) {
    const rotulo = modo === 'conclusao' ? 'na conclusão' : 'por O.S.';
    alert(`Limite máximo de ${lim.maxFotos} fotos ${rotulo} atingido. Remova uma foto para adicionar outra.`);
    return;
  }

  contextoUploadAtivo = { modo, osId };
  const infoEl = document.getElementById('origem-foto-info');
  if (infoEl) {
    infoEl.textContent = `Você ainda pode adicionar até ${lim.restFotos} foto${lim.restFotos > 1 ? 's' : ''}. Escolha a origem:`;
  }
  document.getElementById('modal-origem-foto').style.display = 'flex';
}

function fecharModalOrigemFoto() {
  document.getElementById('modal-origem-foto').style.display = 'none';
}

function acionarInputCamera() {
  fecharModalOrigemFoto();
  const input = document.getElementById('input-global-camera');
  if (!input) return;
  input.value = '';
  input.click();
}

function acionarInputGaleria() {
  fecharModalOrigemFoto();
  const input = document.getElementById('input-global-galeria');
  if (!input) return;
  input.value = '';
  input.click();
}

function iniciarAnexoArquivo(modo, osId = null) {
  if ((modo === 'detalhes' || modo === 'arquivos') && !ehUsuarioMestre()) return;

  const lim = obterRestantesUpload(modo, osId);
  if (lim.restArquivos <= 0) {
    const rotulo = modo === 'conclusao' ? 'na conclusão' : 'por O.S.';
    alert(`Limite máximo de ${lim.maxArquivos} arquivo ${rotulo} atingido. Remova o arquivo atual para adicionar outro.`);
    return;
  }

  contextoUploadAtivo = { modo, osId };
  const input = document.getElementById('input-global-arquivo');
  if (!input) return;
  input.value = '';
  input.click();
}

async function aoSelecionarFotosGlobais(inputEl) {
  const selecionados = Array.from(inputEl?.files || []);
  if (inputEl) inputEl.value = '';
  if (selecionados.length === 0) return;

  const { modo, osId } = contextoUploadAtivo;
  if (!modo) return;

  const lim = obterRestantesUpload(modo, osId);
  const validos = [];
  let excedeuLimite = false;

  for (const arq of selecionados) {
    if (arq.size > 5 * 1024 * 1024) {
      alert(`A foto "${arq.name}" ultrapassa o limite de 5 MB e não foi adicionada.`);
      continue;
    }
    if (validos.length >= lim.restFotos) {
      excedeuLimite = true;
      continue;
    }
    validos.push(arq);
  }

  if (excedeuLimite) {
    const rotulo = modo === 'conclusao' ? 'na conclusão' : 'por O.S.';
    alert(`Limite máximo de ${lim.maxFotos} fotos ${rotulo}. Apenas ${lim.restFotos} foto(s) puderam ser adicionadas.`);
  }

  if (validos.length === 0) return;

  if (modo === 'nova-os' || modo === 'conclusao') {
    const fila = modo === 'nova-os' ? arquivosNovaOS : arquivosConclusaoOS;
    validos.forEach((file) => {
      let previewUrl = '';
      try {
        previewUrl = URL.createObjectURL(file);
      } catch (_e) {}
      fila.fotos.push({ file, previewUrl });
    });
    atualizarPreviewFilaAnexos(modo);
  } else if (osId) {
    await adicionarAnexosEmOSExistente(osId, validos, modo);
  }
}

async function aoSelecionarArquivoGlobal(inputEl) {
  const selecionados = Array.from(inputEl?.files || []);
  if (inputEl) inputEl.value = '';
  if (selecionados.length === 0) return;

  const { modo, osId } = contextoUploadAtivo;
  if (!modo) return;

  const lim = obterRestantesUpload(modo, osId);
  if (lim.restArquivos <= 0) {
    const rotulo = modo === 'conclusao' ? 'na conclusão' : 'por O.S.';
    alert(`Limite máximo de ${lim.maxArquivos} arquivo ${rotulo} atingido.`);
    return;
  }

  const arq = selecionados[0];
  if (arq.size > 5 * 1024 * 1024) {
    alert(`O arquivo "${arq.name}" ultrapassa o limite de 5 MB e não foi adicionado.`);
    return;
  }

  if (modo === 'nova-os' || modo === 'conclusao') {
    const fila = modo === 'nova-os' ? arquivosNovaOS : arquivosConclusaoOS;
    fila.documentos.push({ file: arq, previewUrl: '' });
    atualizarPreviewFilaAnexos(modo);
  } else if (osId) {
    await adicionarAnexosEmOSExistente(osId, [arq], modo);
  }
}

function removerArquivoPendente(modo, categoria, indice) {
  const fila = modo === 'nova-os' ? arquivosNovaOS : arquivosConclusaoOS;
  const lista = fila[categoria];
  if (!Array.isArray(lista) || indice < 0 || indice >= lista.length) return;

  const removido = lista[indice];
  if (removido?.previewUrl) {
    try {
      URL.revokeObjectURL(removido.previewUrl);
    } catch (_e) {}
  }

  fila[categoria] = lista.filter((_, i) => i !== indice);
  atualizarPreviewFilaAnexos(modo);
}

function atualizarPreviewFilaAnexos(modo) {
  const ehNova = modo === 'nova-os';
  const fila = ehNova ? arquivosNovaOS : arquivosConclusaoOS;
  const maxFotos = ehNova ? LIMITES_ANEXO.NOVA_OS_FOTOS : LIMITES_ANEXO.CONCLUSAO_FOTOS;
  const maxArq = ehNova ? LIMITES_ANEXO.NOVA_OS_ARQUIVOS : LIMITES_ANEXO.CONCLUSAO_ARQUIVOS;

  const labelFoto = document.getElementById(ehNova ? 'label-nova-foto-btn' : 'label-conclusao-foto-btn');
  const labelArq = document.getElementById(ehNova ? 'label-nova-arquivo-btn' : 'label-conclusao-arquivo-btn');
  const btnFoto = document.getElementById(ehNova ? 'btn-nova-anexar-foto' : 'btn-conclusao-anexar-foto');
  const btnArq = document.getElementById(ehNova ? 'btn-nova-anexar-arquivo' : 'btn-conclusao-anexar-arquivo');
  const preview = document.getElementById(ehNova ? 'preview-arquivos-selecionados' : 'preview-arquivos-conclusao');

  if (labelFoto) labelFoto.textContent = `Anexar Foto (${fila.fotos.length}/${maxFotos})`;
  if (labelArq) labelArq.textContent = `Adicionar Arquivo (${fila.documentos.length}/${maxArq})`;
  if (btnFoto) btnFoto.disabled = fila.fotos.length >= maxFotos;
  if (btnArq) btnArq.disabled = fila.documentos.length >= maxArq;

  if (!preview) return;

  if (fila.fotos.length === 0 && fila.documentos.length === 0) {
    preview.innerHTML = '';
    return;
  }

  const fotosHTML = fila.fotos
    .map((item, idx) => `
      <div class="preview-file-chip">
        ${
          item.previewUrl
            ? `<img src="${item.previewUrl}" alt="${escaparHTML(item.file.name)}" class="preview-file-thumb" />`
            : `<div class="preview-file-doc-badge">📷</div>`
        }
        <div class="preview-file-meta">
          <span class="preview-file-name" title="${escaparHTML(item.file.name)}">${escaparHTML(item.file.name)}</span>
          <span class="preview-file-size">Foto ${idx + 1} • ${(item.file.size / 1024 / 1024).toFixed(2)} MB</span>
        </div>
        <button type="button" class="btn-remove-preview" onclick="removerArquivoPendente('${modo}', 'fotos', ${idx})" title="Remover foto" aria-label="Remover foto">&times;</button>
      </div>
    `)
    .join('');

  const docsHTML = fila.documentos
    .map((item, idx) => `
      <div class="preview-file-chip">
        <div class="preview-file-doc-badge">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <div class="preview-file-meta">
          <span class="preview-file-name" title="${escaparHTML(item.file.name)}">${escaparHTML(item.file.name)}</span>
          <span class="preview-file-size">Arquivo • ${(item.file.size / 1024 / 1024).toFixed(2)} MB</span>
        </div>
        <button type="button" class="btn-remove-preview" onclick="removerArquivoPendente('${modo}', 'documentos', ${idx})" title="Remover arquivo" aria-label="Remover arquivo">&times;</button>
      </div>
    `)
    .join('');

  preview.innerHTML = `${fotosHTML}${docsHTML}`;
}

async function gerarProximoIdOS() {
  // Usa função segura no Supabase que considera todas as O.S. (inclusive excluídas e de outros setores)
  try {
    const { data: proximoRpc, error: errRpc } = await sb.rpc('gerar_proximo_id_os');
    if (!errRpc && proximoRpc && typeof proximoRpc === 'string') {
      return proximoRpc;
    }
  } catch (e) {
    console.warn('Fallback na geração de ID:', e);
  }

  const ano2Digitos = String(new Date().getFullYear()).slice(-2);
  let maiorSeq = 0;

  const { data } = await sb
    .from('ordens_servico')
    .select('id')
    .ilike('id', `%.${ano2Digitos}`);

  const idsLista = Array.isArray(data) && data.length > 0 ? data : todasAsOrdens;
  idsLista.forEach((os) => {
    const match = String(os.id || '').match(/^(\d+)\.(\d{2})$/);
    if (match && match[2] === ano2Digitos) {
      const num = parseInt(match[1], 10);
      if (num > maiorSeq) maiorSeq = num;
    }
  });

  const proximo = String(maiorSeq + 1).padStart(3, '0');
  return `${proximo}.${ano2Digitos}`;
}

async function gerarProximoIdOSTeste() {
  // Gera IDs no padrão 999.99 (ou 998.99, 997.99... se 999.99 já estiver em uso),
  // nunca interferindo na sequência real do ano atual (.26, .27, etc.)
  const existentes = new Set();
  todasAsOrdens.forEach((os) => {
    if (os?.id) existentes.add(String(os.id));
  });

  try {
    const { data } = await sb
      .from('ordens_servico')
      .select('id')
      .ilike('id', '%.99');
    if (Array.isArray(data)) {
      data.forEach((row) => {
        if (row?.id) existentes.add(String(row.id));
      });
    }
  } catch (_e) {}

  for (let num = 999; num >= 900; num--) {
    const candidato = `${String(num).padStart(3, '0')}.99`;
    if (!existentes.has(candidato)) {
      return candidato;
    }
  }

  return `999.${String(Date.now()).slice(-2)}`;
}

async function enviarArquivosParaOS(idOS, arquivos, origem = 'abertura') {
  const novosAnexosAdicionados = [];

  for (const arq of arquivos) {
    if (arq.size > 5 * 1024 * 1024) {
      alert(`O arquivo "${arq.name}" ultrapassa o limite de 5 MB.`);
      continue;
    }

    const nomeLimpo = arq.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const prefixoOrigem = origem === 'conclusao' ? 'conclusao_' : '';
    const sufixoUnico = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const caminho = `${idOS}/${prefixoOrigem}${sufixoUnico}_${nomeLimpo}`;

    const { error: upErr } = await sb.storage.from('anexo-os').upload(caminho, arq);
    if (upErr) {
      alert(`Erro ao enviar "${arq.name}": ${upErr.message}`);
      continue;
    }

    const { data: pubUrl } = sb.storage.from('anexo-os').getPublicUrl(caminho);
    const objAnexo = {
      nome: arq.name,
      url: pubUrl.publicUrl,
      tipo: arq.type || 'arquivo',
      caminho,
      origem
    };

    const { error: rpcErr } = await sb.rpc('adicionar_anexo_os', {
      p_os_id: idOS,
      p_anexo: objAnexo
    });

    if (rpcErr) {
      const osAtual = buscarOSPorId(idOS);
      const listaAtual = Array.isArray(osAtual?.anexos) ? [...osAtual.anexos, objAnexo] : [objAnexo];
      await sb.from('ordens_servico').update({ anexos: listaAtual }).eq('id', idOS);
    }

    novosAnexosAdicionados.push(objAnexo);
  }

  return novosAnexosAdicionados;
}

async function salvarNovaOS(event) {
  event.preventDefault();
  if (estadoManutencao.ativo && !ehSuperAdmin()) {
    alert('O aplicativo está em manutenção no momento. Tente novamente em breve.');
    atualizarInterfaceModoManutencao();
    return;
  }

  const matricula = document.getElementById('nova-matricula').value.trim();
  const solicitante = document.getElementById('nova-solicitante').value.trim();
  const setor = document.getElementById('nova-setor').value.trim();
  const prioridade = ehUsuarioMestre()
    ? document.getElementById('nova-prioridade').value
    : 'Média';
  const descricao = document.getElementById('nova-descricao').value.trim();

  const fotos = arquivosNovaOS.fotos.map((item) => item.file);
  const docs = arquivosNovaOS.documentos.map((item) => item.file);
  const arquivos = [...fotos, ...docs];

  for (const arq of arquivos) {
    if (arq.size > 5 * 1024 * 1024) {
      alert(`O arquivo "${arq.name}" ultrapassa o limite de 5 MB.`);
      return;
    }
  }

  const btnSubmit = document.getElementById('btn-submit-nova-os');
  btnSubmit.disabled = true;
  btnSubmit.textContent = 'Salvando...';

  try {
    const ehTeste = Boolean(ehSuperAdmin() && modoOSTesteAtivo);
    const novoId = ehTeste ? await gerarProximoIdOSTeste() : await gerarProximoIdOS();
    const hojeISO = obterHojeISO();

    const { error: insertError } = await sb.from('ordens_servico').insert([
      {
        id: novoId,
        matricula,
        solicitante,
        setor,
        prioridade,
        descricao,
        status: 'Em Aberto',
        progresso: 0,
        data_abertura: hojeISO,
        anexos: []
      }
    ]);

    if (insertError) throw insertError;

    if (arquivos.length > 0) {
      await enviarArquivosParaOS(novoId, arquivos);
    }

    fecharModalNovaOS();
    await carregarOrdensServico();
    if (ehUsuarioSetor()) {
      alert(`Ordem de Serviço ${novoId} criada com sucesso! Ela aparecerá na sua lista assim que o líder do predial direcioná-la para ${perfilUsuario.setor}.`);
    }
  } catch (err) {
    alert('Erro ao salvar solicitação: ' + (err.message || err));
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.textContent = 'Salvar O.S.';
  }
}

// =========================================================================
// VISUALIZAR SOLICITAÇÃO COMPLETA (OBSERVAÇÕES + ANEXOS + SUBTAREFAS)
// =========================================================================
async function carregarSubtarefasDaOS(idOS) {
  const { data, error } = await sb
    .from('sub_tarefas')
    .select('*')
    .eq('os_id', idOS);

  if (error) {
    console.warn('Aviso ao buscar sub_tarefas:', error.message);
    return cacheSubtarefasPorOS.get(idOS) || [];
  }

  const ordenadas = (data || []).sort((a, b) => {
    const ta = new Date(a.created_at || 0).getTime();
    const tb = new Date(b.created_at || 0).getTime();
    if (ta !== tb) return ta - tb;
    return String(a.id).localeCompare(String(b.id));
  });

  cacheSubtarefasPorOS.set(idOS, ordenadas);
  return ordenadas;
}

function renderizarBlocoAnexosHTML(os, contexto) {
  const idSeguro = escaparHTML(os.id);
  const lista = Array.isArray(os.anexos) ? os.anexos : [];
  // Usuários de setor só podem anexar arquivos ao criar uma nova O.S. (não em O.S. já criadas)
  const podeAdicionarAnexo = ehUsuarioMestre();
  const podeRemoverAnexo = ehUsuarioMestre();

  const contAbertura = contarAnexosExistentesAbertura(os);

  const cardsAnexos =
    lista.length === 0
      ? `<div class="empty-state" style="padding:16px;">Nenhum arquivo ou foto anexado nesta O.S.</div>`
      : `<div class="anexos-grid">
          ${lista
            .map((item, idx) => {
              const url = typeof item === 'string' ? item : item.url;
              const nome = typeof item === 'string' ? `Anexo ${idx + 1}` : item.nome || `Anexo ${idx + 1}`;
              const ehImg = ehArquivoImagem(item);
              const ehConclusao = Boolean(
                item && typeof item === 'object' && (item.origem === 'conclusao' || String(item.caminho || '').includes('/conclusao_'))
              );
              return `
                <div class="anexo-card">
                  ${ehConclusao ? `<span class="anexo-badge-conclusao">✓ Conclusão</span>` : ''}
                  ${
                    ehImg
                      ? `<a href="${escaparHTML(url)}" target="_blank" rel="noopener noreferrer">
                          <img src="${escaparHTML(url)}" alt="${escaparHTML(nome)}" class="anexo-thumb" loading="lazy" onerror="this.style.display='none'; this.parentElement.innerHTML='<div class=\'anexo-doc-icon\'>📄</div>';" />
                        </a>`
                      : `<div class="anexo-doc-icon">${SVG.doc}</div>`
                  }
                  <div class="anexo-info">
                    <span class="anexo-nome" title="${escaparHTML(nome)}">${escaparHTML(nome)}</span>
                    <div class="anexo-actions">
                      <a href="${escaparHTML(url)}" target="_blank" rel="noopener noreferrer">Abrir</a>
                      ${
                        podeRemoverAnexo
                          ? `<button type="button" class="btn-inline-icon danger" onclick="removerAnexoOS('${idSeguro}', ${idx}, '${contexto}')" title="Remover anexo">${SVG.trash}</button>`
                          : ''
                      }
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>`;

  const barraUpload = podeAdicionarAnexo
    ? `
      <div class="upload-actions" style="margin-top: 10px; margin-bottom: 0;">
        <button type="button" class="btn-upload-outline" ${contAbertura.fotos >= LIMITES_ANEXO.NOVA_OS_FOTOS ? 'disabled' : ''} onclick="iniciarAnexoFoto('${contexto}', '${idSeguro}')">
          Anexar Foto (${Math.min(contAbertura.fotos, LIMITES_ANEXO.NOVA_OS_FOTOS)}/${LIMITES_ANEXO.NOVA_OS_FOTOS})
        </button>
        <button type="button" class="btn-upload-outline" ${contAbertura.documentos >= LIMITES_ANEXO.NOVA_OS_ARQUIVOS ? 'disabled' : ''} onclick="iniciarAnexoArquivo('${contexto}', '${idSeguro}')">
          Adicionar Arquivo (${Math.min(contAbertura.documentos, LIMITES_ANEXO.NOVA_OS_ARQUIVOS)}/${LIMITES_ANEXO.NOVA_OS_ARQUIVOS})
        </button>
      </div>
    `
    : '';

  return `${cardsAnexos}${barraUpload}`;
}

function obterArrayComentariosSub(sub) {
  if (!sub) return [];
  if (Array.isArray(sub.comentarios)) return [...sub.comentarios];
  if (typeof sub.comentarios === 'string' && sub.comentarios.trim()) {
    try {
      const parsed = JSON.parse(sub.comentarios);
      return Array.isArray(parsed)
        ? parsed
        : [{ id: '0', autor: 'Manutenção', texto: sub.comentarios, data: '' }];
    } catch {
      return [{ id: '0', autor: 'Manutenção', texto: sub.comentarios, data: '' }];
    }
  }
  return [];
}

function renderizarBlocoSubtarefasHTML(idOS, subtarefas) {
  const idSeguro = escaparHTML(idOS);
  const total = subtarefas.length;
  const concluidas = subtarefas.filter((s) => Boolean(s.concluida)).length;

  const podeCriarOuGerenciarSub = ehUsuarioMestre();
  const podeConcluirEComentar = ehUsuarioMestre() || ehUsuarioSetor();

  // Somente Usuário Mestre pode criar novas subtarefas
  const formNovaSubtarefa = podeCriarOuGerenciarSub
    ? `
      <form class="subtarefa-add-form" onsubmit="criarSubtarefaOS(event, '${idSeguro}')">
        <input
          type="text"
          id="input-nova-subtarefa-${idSeguro}"
          placeholder="Adicionar nova etapa / subtarefa..."
          required
        />
        <button type="submit" class="btn-primary btn-sm">+ Adicionar</button>
      </form>
    `
    : '';

  const itensHTML =
    total === 0
      ? `<p style="font-size:13px; color:#64748b;">Nenhuma subtarefa cadastrada para esta O.S.</p>`
      : `<div class="subtarefas-lista">
          ${subtarefas
            .map((sub) => {
              const subIdSeguro = escaparHTML(sub.id);
              const tituloSub = sub.titulo || sub.descricao || 'Etapa sem título';
              const estaConcluida = Boolean(sub.concluida);
              const comentarios = obterArrayComentariosSub(sub);

              const comentariosHTML = comentarios
                .map((c, idx) => {
                  const ehObj = c && typeof c === 'object';
                  const comId = ehObj && c.id ? String(c.id) : String(idx);
                  const autor = escaparHTML((ehObj && c.autor) || 'Manutenção');
                  const dataFmt = ehObj && c.data ? ` • ${formatarDataHoraBR(c.data)}` : '';
                  const texto = escaparHTML(ehObj ? c.texto || c.mensagem || '' : String(c));

                  return `
                    <div class="comentario-item">
                      <div class="comentario-conteudo">
                        <div class="comentario-meta">${autor}${dataFmt}</div>
                        <div class="comentario-texto">${texto}</div>
                      </div>
                      ${
                        podeConcluirEComentar
                          ? `<div class="comentario-acoes">
                              <button type="button" class="btn-inline-icon" onclick="editarComentarioSubtarefa('${idSeguro}', '${subIdSeguro}', '${escaparHTML(comId)}', ${idx})" title="Editar comentário" aria-label="Editar comentário">
                                ${SVG.pencil}
                              </button>
                              <button type="button" class="btn-inline-icon danger" onclick="excluirComentarioSubtarefa('${idSeguro}', '${subIdSeguro}', '${escaparHTML(comId)}', ${idx})" title="Excluir comentário" aria-label="Excluir comentário">
                                ${SVG.trash}
                              </button>
                            </div>`
                          : ''
                      }
                    </div>
                  `;
                })
                .join('');

              const formComentario = podeConcluirEComentar
                ? `
                  <form class="comentario-form" onsubmit="adicionarComentarioSubtarefa(event, '${idSeguro}', '${subIdSeguro}')">
                    <input
                      type="text"
                      id="input-comentario-${subIdSeguro}"
                      placeholder="Adicionar comentário / apontamento..."
                      required
                    />
                    <button type="submit" class="btn-outline btn-sm">Comentar</button>
                  </form>
                `
                : '';

              return `
                <div class="subtarefa-item ${estaConcluida ? 'concluida' : ''}">
                  <div class="subtarefa-top-row">
                    <label class="subtarefa-check-label">
                      ${
                        podeConcluirEComentar
                          ? `<input type="checkbox" ${estaConcluida ? 'checked' : ''} onchange="alternarConclusaoSubtarefa('${idSeguro}', '${subIdSeguro}', this.checked)" />`
                          : `<span>${estaConcluida ? '✓' : '○'}</span>`
                      }
                      <span class="subtarefa-titulo">${escaparHTML(tituloSub)}</span>
                    </label>
                    ${
                      podeCriarOuGerenciarSub
                        ? `<div class="subtarefa-actions-inline">
                            <button type="button" class="btn-inline-icon" onclick="editarSubtarefa('${idSeguro}', '${subIdSeguro}')" title="Editar subtarefa" aria-label="Editar subtarefa">${SVG.pencil}</button>
                            <button type="button" class="btn-inline-icon danger" onclick="excluirSubtarefa('${idSeguro}', '${subIdSeguro}')" title="Excluir subtarefa" aria-label="Excluir subtarefa">${SVG.trash}</button>
                          </div>`
                        : ''
                    }
                  </div>
                  ${
                    comentarios.length > 0 || podeConcluirEComentar
                      ? `<div class="subtarefa-comentarios">
                          ${comentariosHTML}
                          ${formComentario}
                        </div>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>`;

  return `
    <div class="subtarefas-box">
      <div class="detalhes-section-title">
        <span>Subtarefas e Apontamentos</span>
        <span class="subtarefas-badge">${concluidas}/${total} concluídas</span>
      </div>
      ${formNovaSubtarefa}
      ${itensHTML}
    </div>
  `;
}

async function abrirDetalhesOS(idOS) {
  const os = buscarOSPorId(idOS);
  if (!os) return;
  if (ehUsuarioSetor() && (os.status === 'Excluída' || os.setor_responsavel !== perfilUsuario.setor)) return;

  const idSeguro = escaparHTML(os.id);
  const setorRespTexto = os.setor_responsavel
    ? escaparHTML(os.setor_responsavel)
    : 'Ainda não direcionado';
  const ehConcluida = ehStatusConcluido(os.status);
  const progresso = ehConcluida ? 100 : Number(os.progresso || 0);
  const prio = os.prioridade || 'Média';
  const dataConclusao = formatarDataBR(obterDataConclusaoOS(os));

  document.getElementById('detalhes-titulo').textContent = `O.S. ${os.id} — Solicitação Completa`;
  const conteudoEl = document.getElementById('detalhes-conteudo');

  conteudoEl.innerHTML = `<p class="loading-text">Carregando detalhes completos da O.S....</p>`;
  document.getElementById('modal-detalhes-os').style.display = 'flex';

  await sincronizarAnexosDoStorageSeVazio(os);
  const subtarefas = await carregarSubtarefasDaOS(os.id);

  const obsLimpa = limparAnexosLegadosObservacao(os.observacoes);
  const textoObsFormatadoHTML = formatarObservacaoComAutorHTML(obsLimpa);
  const textoObsSemPrefixo = removerPrefixoAutorObservacao(obsLimpa);

  const blocoObservacoes = ehUsuarioMestre()
    ? `
      <div class="detalhes-box-parecer">
        <div class="detalhes-section-title" style="color:var(--primary);">
          <span>Observações / Orientações</span>
        </div>
        ${obsLimpa ? `<div class="obs-preview-salva" id="obs-preview-salva">${textoObsFormatadoHTML}</div>` : '<div class="obs-preview-salva" id="obs-preview-salva" style="display:none;"></div>'}
        <textarea
          id="detalhes-observacoes-edit"
          rows="3"
          style="width:100%; padding:10px; border:1.5px solid #93c5fd; border-radius:9px; font-family:inherit; font-size:13.5px; background:#ffffff;"
          placeholder="Escreva a observação ou orientação (seu usuário será identificado automaticamente)..."
        >${escaparHTML(textoObsSemPrefixo)}</textarea>
        <div style="display:flex; justify-content:flex-end; margin-top:8px;">
          <button type="button" id="btn-salvar-parecer-detalhes" class="btn-primary btn-sm" onclick="salvarObservacoesDetalhes('${idSeguro}')">
            Salvar Observações
          </button>
        </div>
      </div>
    `
    : `
      <div class="detalhes-box-parecer">
        <strong style="color:var(--primary);">Observações / Orientações</strong>
        <div style="margin-top:5px; white-space:pre-line; color:var(--text-main);">
          ${obsLimpa ? textoObsFormatadoHTML : '<span style="color:#64748b; font-style:italic;">Nenhuma observação ou orientação cadastrada.</span>'}
        </div>
      </div>
    `;

  conteudoEl.innerHTML = `
    <div class="detalhes-badges-row">
      <span class="detalhes-status-pill"><strong>Etapa:</strong> ${escaparHTML(os.status || 'Em Aberto')} • <strong>Progresso:</strong> ${progresso}%</span>
      <span class="badge-prioridade ${obterClassePrioridade(prio)}">
        <strong>Prioridade:</strong> ${escaparHTML(formatarTextoPrioridade(prio))}
      </span>
      <span class="setor-resp-highlight">Setor Responsável: ${setorRespTexto}</span>
    </div>

    <div class="detalhes-grid">
      <div class="detalhes-info-card">
        <span>Solicitante</span>
        <strong>${escaparHTML(os.solicitante)} (Mat: ${escaparHTML(os.matricula)})</strong>
      </div>
      <div class="detalhes-info-card">
        <span>Setor / Local de Origem</span>
        <strong>${escaparHTML(os.setor)}</strong>
      </div>
      <div class="detalhes-info-card">
        <span>Data de Abertura</span>
        <strong>${formatarDataBR(os.data_abertura || os.created_at)}</strong>
      </div>
      <div class="detalhes-info-card">
        <span>Previsão de Conclusão</span>
        <strong>${formatarDataBR(os.data_previsao)}</strong>
      </div>
      ${ehConcluida ? `
        <div class="detalhes-info-card" style="grid-column: 1 / -1; background:#f0fdf4; border-color:#bbf7d0;">
          <span style="color:#15803d;">Data de Conclusão</span>
          <strong style="color:#15803d;">${dataConclusao}</strong>
        </div>
      ` : ''}
    </div>

    <div class="detalhes-box-texto">
      <strong>Solicitação:</strong>
      <div style="margin-top:5px; white-space:pre-line;">${escaparHTML(os.descricao)}</div>
    </div>

    ${blocoObservacoes}

    ${
      os.status === 'Excluída'
        ? `<div class="box-motivo-exclusao">
            <strong>Motivo da exclusão:</strong> ${escaparHTML(os.motivo_exclusao || 'Não informado')}
          </div>`
        : ''
    }

    <div>
      <div class="detalhes-section-title">
        <span>Fotos e Documentos Anexados</span>
      </div>
      ${renderizarBlocoAnexosHTML(os, 'detalhes')}
    </div>

    ${renderizarBlocoSubtarefasHTML(os.id, subtarefas)}
  `;
}

function fecharModalDetalhes() {
  document.getElementById('modal-detalhes-os').style.display = 'none';
}

function limparAnexosLegadosObservacao(texto) {
  const bruto = String(texto || '');
  if (!bruto.trim()) return '';
  // Remove registros legados "[Anexo - arquivo]: https://..." salvos em observacoes na versão anterior
  const semLegado = bruto
    .replace(/\[Anexo[^\]]*\]:?\s*(?:https?:\/\/\S+)?/gi, '')
    .replace(/https?:\/\/[^\s]*supabase\.co\/storage\/v1\/object\/public\/anexo-os\/\S+/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return semLegado;
}

function formatarObservacaoComAutorHTML(texto) {
  const bruto = limparAnexosLegadosObservacao(texto);
  if (!bruto) return '';
  const match = bruto.match(/^([^:\n]{2,50}):\s*([\s\S]*)$/);
  if (match) {
    return `<strong>${escaparHTML(match[1].trim())}:</strong> ${escaparHTML(match[2].trim())}`;
  }
  return escaparHTML(bruto);
}

function removerPrefixoAutorObservacao(texto) {
  const bruto = String(texto || '').trim();
  if (!bruto) return '';
  const match = bruto.match(/^([^:\n]{2,50}):\s*([\s\S]*)$/);
  return match ? match[2].trim() : bruto;
}

async function salvarObservacoesDetalhes(idOS) {
  if (!ehUsuarioMestre()) return;
  const textarea = document.getElementById('detalhes-observacoes-edit');
  const btn = document.getElementById('btn-salvar-parecer-detalhes');
  if (!textarea) return;

  const textoLimpo = textarea.value.trim();
  const autor = obterNomeExibicaoUsuario() || 'Manutenção';

  let observacoes = '';
  if (textoLimpo) {
    const jaTemAutor = /^[^:\n]{2,50}:\s*/.test(textoLimpo);
    observacoes = jaTemAutor ? textoLimpo : `${autor}: ${textoLimpo}`;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Salvando...';
  }

  const { error } = await sb
    .from('ordens_servico')
    .update({ observacoes: observacoes || null })
    .eq('id', idOS);

  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Salvar Observações';
  }

  if (error) {
    alert('Erro ao salvar observações: ' + error.message);
    return;
  }

  sincronizarOSNaMemoria(idOS, { observacoes: observacoes || null });

  const previewEl = document.getElementById('obs-preview-salva');
  if (previewEl) {
    if (observacoes) {
      previewEl.innerHTML = formatarObservacaoComAutorHTML(observacoes);
      previewEl.style.display = 'block';
    } else {
      previewEl.innerHTML = '';
      previewEl.style.display = 'none';
    }
  }

  if (btn) {
    btn.textContent = '✓ Salvo!';
    setTimeout(() => {
      if (btn) btn.textContent = 'Salvar Observações';
    }, 1800);
  }
}

// =========================================================================
// GERENCIAMENTO DE ANEXOS
// =========================================================================
async function sincronizarAnexosDoStorageSeVazio(os) {
  if (!os || !os.id) return [];
  const atuais = Array.isArray(os.anexos) ? os.anexos : [];
  if (atuais.length > 0) return atuais;

  try {
    const { data: arquivosBucket, error } = await sb.storage
      .from('anexo-os')
      .list(os.id, { limit: 50 });

    if (error || !Array.isArray(arquivosBucket) || arquivosBucket.length === 0) {
      return atuais;
    }

    const validos = arquivosBucket.filter(
      (f) => f && f.name && f.name !== '.emptyFolderPlaceholder'
    );
    if (validos.length === 0) return atuais;

    const recuperados = validos.map((f) => {
      const caminho = `${os.id}/${f.name}`;
      const { data: pub } = sb.storage.from('anexo-os').getPublicUrl(caminho);
      return {
        nome: f.name,
        url: pub.publicUrl,
        tipo: f.metadata?.mimetype || 'arquivo',
        caminho,
        origem: String(f.name || '').startsWith('conclusao_') ? 'conclusao' : 'abertura'
      };
    });

    sincronizarOSNaMemoria(os.id, { anexos: recuperados });
    renderizarOrdens();
    return recuperados;
  } catch (e) {
    console.warn('Aviso ao verificar anexos no Storage:', e);
    return atuais;
  }
}

async function abrirArquivosOS(idOS) {
  const os = buscarOSPorId(idOS);
  if (!os) return;
  if (ehUsuarioSetor() && (os.status === 'Excluída' || os.setor_responsavel !== perfilUsuario.setor)) return;

  document.getElementById('arquivos-titulo').textContent = `Arquivos da O.S. ${os.id}`;
  const corpo = document.getElementById('arquivos-conteudo');
  corpo.innerHTML = `<p class="loading-text">Carregando anexos...</p>`;
  document.getElementById('modal-arquivos-os').style.display = 'flex';

  await sincronizarAnexosDoStorageSeVazio(os);
  corpo.innerHTML = renderizarBlocoAnexosHTML(os, 'arquivos');
}

function fecharModalArquivos() {
  document.getElementById('modal-arquivos-os').style.display = 'none';
}

async function adicionarAnexosEmOSExistente(idOS, fileList, contexto) {
  if (!ehUsuarioMestre() || !fileList || fileList.length === 0) return;
  const arquivos = Array.from(fileList);

  const adicionados = await enviarArquivosParaOS(idOS, arquivos);
  if (adicionados.length === 0) return;

  const os = buscarOSPorId(idOS);
  const listaAtualizada = Array.isArray(os?.anexos) ? [...os.anexos, ...adicionados] : adicionados;
  sincronizarOSNaMemoria(idOS, { anexos: listaAtualizada });

  renderizarOrdens();
  if (contexto === 'detalhes') {
    await abrirDetalhesOS(idOS);
  } else {
    abrirArquivosOS(idOS);
  }
}

async function removerAnexoOS(idOS, indiceAnexo, contexto) {
  if (!ehUsuarioMestre()) return;
  const os = buscarOSPorId(idOS);
  if (!os || !Array.isArray(os.anexos)) return;

  if (!confirm('Deseja realmente remover este anexo da O.S.?')) return;

  const anexoAlvo = os.anexos[indiceAnexo];
  const novaLista = os.anexos.filter((_, i) => i !== indiceAnexo);

  const { error } = await sb
    .from('ordens_servico')
    .update({ anexos: novaLista })
    .eq('id', idOS);

  if (error) {
    alert('Erro ao remover anexo: ' + error.message);
    return;
  }

  if (anexoAlvo && typeof anexoAlvo === 'object' && anexoAlvo.caminho) {
    await sb.storage.from('anexo-os').remove([anexoAlvo.caminho]);
  }

  sincronizarOSNaMemoria(idOS, { anexos: novaLista });
  renderizarOrdens();

  if (contexto === 'detalhes') {
    await abrirDetalhesOS(idOS);
  } else {
    abrirArquivosOS(idOS);
  }
}

// =========================================================================
// CRUD DE SUBTAREFAS E COMENTÁRIOS
// - Mestre: cria, edita, exclui, conclui subtarefas e gerencia comentários
// - Setor: somente conclui subtarefas e adiciona/edita/exclui comentários
// =========================================================================
async function criarSubtarefaOS(event, idOS) {
  event.preventDefault();
  if (!ehUsuarioMestre()) return;

  const input = document.getElementById(`input-nova-subtarefa-${idOS}`);
  const titulo = (input?.value || '').trim();
  if (!titulo) return;

  input.disabled = true;

  let { error } = await sb.from('sub_tarefas').insert([
    {
      os_id: idOS,
      titulo,
      concluida: false,
      comentarios: []
    }
  ]);

  if (error && /titulo/i.test(error.message)) {
    const resFallback = await sb.from('sub_tarefas').insert([
      {
        os_id: idOS,
        descricao: titulo,
        concluida: false,
        comentarios: []
      }
    ]);
    error = resFallback.error;
  }

  input.disabled = false;

  if (error) {
    alert('Erro ao adicionar subtarefa: ' + error.message);
    return;
  }

  await abrirDetalhesOS(idOS);
}

async function editarSubtarefa(idOS, subId) {
  if (!ehUsuarioMestre()) return;
  const listaAtual = cacheSubtarefasPorOS.get(idOS) || [];
  const sub = listaAtual.find((s) => String(s.id) === String(subId));
  if (!sub) return;

  const valorAtual = sub.titulo || sub.descricao || '';
  const novoTexto = prompt('Editar descrição da subtarefa:', valorAtual);
  if (novoTexto === null) return;

  const limpo = novoTexto.trim();
  if (!limpo) {
    alert('A descrição da subtarefa não pode ficar vazia.');
    return;
  }

  const campo = Object.prototype.hasOwnProperty.call(sub, 'titulo') ? 'titulo' : 'descricao';
  const { error } = await sb
    .from('sub_tarefas')
    .update({ [campo]: limpo })
    .eq('id', subId);

  if (error) {
    alert('Erro ao editar subtarefa: ' + error.message);
    return;
  }

  await abrirDetalhesOS(idOS);
}

async function alternarConclusaoSubtarefa(idOS, subId, concluida) {
  if (!ehUsuarioMestre() && !ehUsuarioSetor()) return;

  const { error } = await sb
    .from('sub_tarefas')
    .update({ concluida })
    .eq('id', subId);

  if (error) {
    alert('Erro ao atualizar subtarefa: ' + error.message);
    return;
  }

  await abrirDetalhesOS(idOS);
}

async function adicionarComentarioSubtarefa(event, idOS, subId) {
  event.preventDefault();
  if (!ehUsuarioMestre() && !ehUsuarioSetor()) return;

  const input = document.getElementById(`input-comentario-${subId}`);
  const texto = (input?.value || '').trim();
  if (!texto) return;

  const listaAtual = cacheSubtarefasPorOS.get(idOS) || [];
  const sub = listaAtual.find((s) => String(s.id) === String(subId));
  const comentariosAtuais = obterArrayComentariosSub(sub);

  comentariosAtuais.push({
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    autor: obterNomeExibicaoUsuario(),
    texto,
    data: new Date().toISOString()
  });

  input.disabled = true;

  const { error } = await sb
    .from('sub_tarefas')
    .update({ comentarios: comentariosAtuais })
    .eq('id', subId);

  input.disabled = false;

  if (error) {
    alert('Erro ao salvar comentário: ' + error.message);
    return;
  }

  await abrirDetalhesOS(idOS);
}

async function editarComentarioSubtarefa(idOS, subId, comentarioId, indiceFallback) {
  if (!ehUsuarioMestre() && !ehUsuarioSetor()) return;
  const listaAtual = cacheSubtarefasPorOS.get(idOS) || [];
  const sub = listaAtual.find((s) => String(s.id) === String(subId));
  if (!sub) return;

  const comentarios = obterArrayComentariosSub(sub);
  let idx = comentarios.findIndex((c) => c && typeof c === 'object' && String(c.id) === String(comentarioId));
  if (idx === -1) idx = indiceFallback;
  if (idx < 0 || idx >= comentarios.length) return;

  const itemAtual = comentarios[idx];
  const textoAtual = typeof itemAtual === 'object' ? itemAtual.texto || itemAtual.mensagem || '' : String(itemAtual);
  const novoTexto = prompt('Editar comentário:', textoAtual);
  if (novoTexto === null) return;

  const limpo = novoTexto.trim();
  if (!limpo) {
    alert('O comentário não pode ficar vazio.');
    return;
  }

  if (typeof itemAtual === 'object') {
    comentarios[idx] = { ...itemAtual, texto: limpo };
  } else {
    comentarios[idx] = {
      id: `${Date.now()}`,
      autor: obterNomeExibicaoUsuario(),
      texto: limpo,
      data: new Date().toISOString()
    };
  }

  const { error } = await sb
    .from('sub_tarefas')
    .update({ comentarios })
    .eq('id', subId);

  if (error) {
    alert('Erro ao editar comentário: ' + error.message);
    return;
  }

  await abrirDetalhesOS(idOS);
}

async function excluirComentarioSubtarefa(idOS, subId, comentarioId, indiceFallback) {
  if (!ehUsuarioMestre() && !ehUsuarioSetor()) return;
  if (!confirm('Deseja excluir este comentário?')) return;

  const listaAtual = cacheSubtarefasPorOS.get(idOS) || [];
  const sub = listaAtual.find((s) => String(s.id) === String(subId));
  if (!sub) return;

  const comentarios = obterArrayComentariosSub(sub);
  let idx = comentarios.findIndex((c) => c && typeof c === 'object' && String(c.id) === String(comentarioId));
  if (idx === -1) idx = indiceFallback;
  if (idx < 0 || idx >= comentarios.length) return;

  const atualizados = comentarios.filter((_, i) => i !== idx);

  const { error } = await sb
    .from('sub_tarefas')
    .update({ comentarios: atualizados })
    .eq('id', subId);

  if (error) {
    alert('Erro ao excluir comentário: ' + error.message);
    return;
  }

  await abrirDetalhesOS(idOS);
}

async function excluirSubtarefa(idOS, subId) {
  if (!ehUsuarioMestre()) return;
  if (!confirm('Deseja excluir esta subtarefa?')) return;

  const { error } = await sb
    .from('sub_tarefas')
    .delete()
    .eq('id', subId);

  if (error) {
    alert('Erro ao excluir subtarefa: ' + error.message);
    return;
  }

  await abrirDetalhesOS(idOS);
}

// =========================================================================
// LOGIN E LOGOUT
// =========================================================================
function abrirModalLogin() {
  document.getElementById('login-erro').style.display = 'none';
  document.getElementById('modal-login').style.display = 'flex';
}

function fecharModalLogin() {
  document.getElementById('modal-login').style.display = 'none';
}

async function realizarLogin(event) {
  event.preventDefault();
  const entrada = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-senha').value;
  const erroEl = document.getElementById('login-erro');
  const btn = document.getElementById('btn-submit-login');

  const email = entrada.includes('@') ? entrada : `${entrada.toLowerCase()}@cilextechmetals.com`;

  btn.disabled = true;
  btn.textContent = 'Entrando...';
  erroEl.style.display = 'none';

  const { error } = await sb.auth.signInWithPassword({ email, password });

  btn.disabled = false;
  btn.textContent = 'Entrar';

  if (error) {
    erroEl.textContent = 'Usuário ou senha inválidos.';
    erroEl.style.display = 'block';
    return;
  }

  const { data: { session } } = await sb.auth.getSession();
  const perfil = detectarPerfilUsuario(session?.user || null);
  if (session?.user && perfil.tipo === 'nao_autorizado') {
    await sb.auth.signOut();
    erroEl.textContent = 'Esta conta foi desativada. Utilize seu novo usuário de setor ou conta administrativa.';
    erroEl.style.display = 'block';
    return;
  }

  fecharModalLogin();
  await atualizarEstadoAuth(session?.user || null);
  await verificarStatusManutencao(false);
  await carregarOrdensServico();
}

async function realizarLogout() {
  await sb.auth.signOut();
  resultadosBuscaGlobal = null;
  filtroStatusAtual = 'Todas';
  await carregarOrdensServico();
}

// =========================================================================
// PWA — INSTALAÇÃO NATIVA (ANDROID, IPHONE E COMPUTADOR)
// =========================================================================
let eventoInstalacaoPWA = null;

function appEstaInstaladoPWA() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

function ehDispositivoIOS() {
  const ua = window.navigator.userAgent || '';
  const iOSPadrao = /iPad|iPhone|iPod/.test(ua);
  const iPadDesktopUA = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return iOSPadrao || iPadDesktopUA;
}

function atualizarBotaoInstalarPWA() {
  const btn = document.getElementById('btn-instalar-app');
  const txt = document.getElementById('btn-instalar-texto');
  if (!btn) return;

  if (appEstaInstaladoPWA()) {
    btn.style.display = 'none';
    return;
  }

  // Exibe o botão no celular/navegador (Android com prompt nativo, iPhone ou desktop compatível)
  btn.style.display = 'inline-flex';
  if (txt) {
    txt.textContent = window.innerWidth <= 480 ? 'Instalar' : 'Instalar App';
  }
}

function inicializarPWA() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Aviso ao registrar Service Worker:', err);
    });
  }

  atualizarBotaoInstalarPWA();

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    eventoInstalacaoPWA = e;
    atualizarBotaoInstalarPWA();
  });

  window.addEventListener('appinstalled', () => {
    eventoInstalacaoPWA = null;
    atualizarBotaoInstalarPWA();
    fecharModalInstalarApp();
  });

  window.addEventListener(
    'resize',
    () => {
      atualizarBotaoInstalarPWA();
    },
    { passive: true }
  );
}

async function instalarAplicativoPWA() {
  if (appEstaInstaladoPWA()) {
    atualizarBotaoInstalarPWA();
    return;
  }

  // Android / Chrome / Edge: abre o diálogo nativo de instalação em 1 clique
  if (eventoInstalacaoPWA) {
    try {
      eventoInstalacaoPWA.prompt();
      const escolha = await eventoInstalacaoPWA.userChoice;
      if (escolha?.outcome === 'accepted') {
        eventoInstalacaoPWA = null;
        atualizarBotaoInstalarPWA();
      }
      return;
    } catch (err) {
      console.warn('Aviso ao abrir prompt nativo PWA:', err);
    }
  }

  // iPhone / iPad (Safari) ou navegadores sem prompt automático: abre guia rápido
  const guiaIOS = document.getElementById('install-guide-ios');
  const guiaGenerico = document.getElementById('install-guide-generic');
  const isIOS = ehDispositivoIOS();

  if (guiaIOS) guiaIOS.style.display = isIOS ? 'block' : 'none';
  if (guiaGenerico) guiaGenerico.style.display = isIOS ? 'none' : 'block';

  const modal = document.getElementById('modal-instalar-app');
  if (modal) modal.style.display = 'flex';
}

function fecharModalInstalarApp() {
  const modal = document.getElementById('modal-instalar-app');
  if (modal) modal.style.display = 'none';
}
