// Versão para iPhone: só lê os arquivos ao lado da página. Nada sai do aparelho.
const $ = s => document.querySelector(s), todos = s => [...document.querySelectorAll(s)];
const R = JSON.parse($('#resumo').textContent), LOTE = 30, BASE = document.currentScript?.dataset.base || '';
function novo(tag, texto = '', classe = '') { const e = document.createElement(tag); e.textContent = texto; e.className = classe; return e; }
const simples = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plural = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
const reais = v => v.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
const diaMes = iso => iso.slice(0, 10).split('-').reverse().join('/');
const brasilia = (dias = 0) => new Date(Date.now() + dias * 864e5).toLocaleString('sv-SE', {timeZone: 'America/Sao_Paulo'}).replace(' ', 'T');
const faltam = iso => Math.round((new Date(iso.slice(0, 10) + 'T12:00Z') - new Date(brasilia().slice(0, 10) + 'T12:00Z')) / 864e5);
const emDias = n => n === 0 ? 'termina hoje' : n === 1 ? 'falta 1 dia' : `faltam ${n} dias`;
const lidaEm = s => new Date(s * 1000).toLocaleString('pt-BR', {timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short'});
function ligacao(url, texto, classe = 'botao') { if (!/^https?:\/\//.test(url || '')) return novo('p', 'Sem link oficial nesta lista.', 'nota'); const a = novo('a', texto, classe); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
function detalhe(nome, texto, trecho) { const d = novo('div', '', 'campo'); d.append(novo('strong', nome), novo('span', texto)); if (trecho && trecho !== texto) d.append(novo('q', trecho)); return d; }

// Salvos: só neste aparelho. Cada item guarda uma cópia curta, para continuar aqui mesmo se sair da lista.
const SITUACOES = ['Analisando', 'Preparando documentos', 'Enviado', 'Ganhou', 'Perdeu', 'Desisti'], CHAVE = 'fomento-salvos';
let salvos = {}, guardou = true;
try { const lido = JSON.parse(localStorage.getItem(CHAVE)); if (lido && typeof lido === 'object' && !Array.isArray(lido)) salvos = lido; } catch {}
function guardar() { try { localStorage.setItem(CHAVE, JSON.stringify(salvos)); guardou = true; } catch { guardou = false; } return guardou; }
const chave = (tipo, id) => tipo + '|' + id;
function botaoSalvar(tipo, id, copia) {
  const b = novo('button', '', 'leve'), k = chave(tipo, id), texto = () => { b.textContent = salvos[k] ? 'Tirar dos salvos' : 'Salvar neste aparelho'; }; b.type = 'button'; texto();
  b.onclick = () => {
    if (!salvos[k]) { salvos[k] = {tipo, id, ...copia(), situacao: 'Analisando', nota: '', em: Date.now()}; if (!guardar()) { delete salvos[k]; b.textContent = 'O navegador não deixou salvar'; return; } }
    else if ((salvos[k].nota || salvos[k].situacao !== 'Analisando') && !b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Tirar e apagar a anotação?'; setTimeout(() => { delete b.dataset.certeza; texto(); }, 5000); return; }
    else { delete b.dataset.certeza; delete salvos[k]; guardar(); }
    texto();
  };
  return b;
}
function mostrarSalvos() {
  const lista = Object.values(salvos).sort((a, b) => (a.prazo || '9999') < (b.prazo || '9999') ? -1 : 1), acabou = s => s.prazo && (s.prazo.length > 10 ? s.prazo < brasilia() : faltam(s.prazo) < 0);
  $('#salvos .conta').textContent = lista.length ? plural(lista.length, 'item salvo', 'itens salvos') : 'Nada salvo ainda. Abra um item das outras abas e toque em “Salvar neste aparelho”.';
  $('#salvos .lista').replaceChildren(...lista.map(s => {
    const c = novo('details', '', 'item'), r = novo('summary'), selos = novo('span', '', 'selos'), corpo = novo('div', '', 'corpo'), sit = novo('select'), nota = novo('textarea'), l1 = novo('label', 'Situação'), l2 = novo('label', 'Anotação'), estado = novo('p', '', 'nota'); estado.setAttribute('role', 'status');
    const situ = novo('span', s.situacao, 'selo bom'); selos.append(situ, novo('span', {licitacao: 'Licitação', nacional: 'Fomento no Brasil', internacional: 'Fomento internacional'}[s.tipo], 'selo')); if (acabou(s)) selos.append(novo('span', 'Prazo encerrado', 'selo fim'));
    const n = novo('span', '', 'numeros'), p = novo('span', s.prazoTexto, !acabou(s) && s.prazo && faltam(s.prazo) <= 3 ? 'perto' : ''); n.append(novo('span', s.valor, 'valor'), p);
    r.append(novo('span', s.titulo, 'titulo'), novo('span', s.de, 'nota'), selos, n);
    const grava = m => { if (!salvos[chave(s.tipo, s.id)]) return; Object.assign(s, m); estado.textContent = guardar() ? 'Guardado neste aparelho.' : 'O navegador não deixou guardar.'; };
    sit.append(...SITUACOES.map(x => new Option(x, x))); sit.value = s.situacao; sit.onchange = () => { grava({situacao: sit.value}); situ.textContent = sit.value; }; nota.rows = 3; nota.maxLength = 2000; nota.value = s.nota; nota.oninput = () => grava({nota: nota.value});
    l1.append(sit); l2.append(nota); const tirar = botaoSalvar(s.tipo, s.id), clique = tirar.onclick; tirar.onclick = () => { clique(); if (!salvos[chave(s.tipo, s.id)]) { mostrarSalvos(); $('#salvos h2').focus(); } };
    corpo.append(novo('p', `Dados de ${s.dados}. O prazo pode ter mudado: confira na página oficial.`, 'nota'), ligacao(s.url, 'Abrir a página oficial'), l1, l2, estado, tirar); c.append(r, corpo); return c;
  }));
}

/** Desenha por partes: 30 cartões, e mais 30 quando a pessoa chega perto do fim. */
const vigias = new Map();
function desenhar(aba, itens, cartao) {
  const caixa = $(`#${aba} .lista`); let feitos = 0; vigias.get(aba)?.disconnect(); $(`#${aba} .mais`)?.remove();
  const mais = novo('button', '', 'leve mais'); mais.type = 'button';
  const por = foco => { const antes = feitos; const partes = itens.slice(feitos, feitos += LOTE).map(cartao); if (antes) caixa.append(...partes); else caixa.replaceChildren(...partes); if (feitos >= itens.length) { mais.remove(); vigias.get(aba)?.disconnect(); } else mais.textContent = `Mostrar mais (faltam ${(itens.length - feitos).toLocaleString('pt-BR')})`; if (foco) partes[0]?.querySelector('summary').focus(); };
  if (itens.length > LOTE) caixa.after(mais); mais.onclick = () => por(true); por();
  if (itens.length > LOTE) { const v = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) por(); }, {rootMargin: '600px'}); v.observe(mais); vigias.set(aba, v); }
}
function abrivel(c, corpo) { c.ontoggle = () => { if (c.open && c.children.length < 2) { const d = novo('div', '', 'corpo'); d.append(...corpo()); c.append(d); } }; return c; }
function cartaoBase(titulo, de, selos, valor, prazo, perto) {
  const c = novo('details', '', 'item'), s = novo('summary'), l = novo('span', '', 'selos'), n = novo('span', '', 'numeros');
  l.append(...selos.filter(Boolean).map(([t, k]) => novo('span', t, 'selo ' + (k || '')))); n.append(novo('span', valor, 'valor'), novo('span', prazo, perto ? 'perto' : ''));
  s.append(novo('span', titulo, 'titulo'), novo('span', de, 'nota'), l, n); c.append(s); return c;
}

// Fomento
const valor = id => $('#' + id).value;
const CONFERIR = 'Ainda não conferida à mão', PEDIDO = CONFERIR + '. Compare o valor e o prazo com a página oficial antes de contar com eles.';
function prazoTexto(p) { if (!p) return 'Prazo não informado'; if (p.continuo) return 'Sem prazo final'; const n = faltam(p.data); return `Até ${diaMes(p.data)}` + (n < 0 ? ', encerrado' : n <= 60 ? ', ' + emDias(n) : ''); }
const vivo = o => !(o.prazo?.data && faltam(o.prazo.data) < 0);
const passaPrazo = (p, v) => !v || (v === 'continuo' ? p?.continuo : v === 'vazio' ? !p : p?.data && faltam(p.data) <= +v);
const lembrete = (o, tipo, de) => () => ({titulo: o.titulo, de, valor: o.valor?.texto || 'Valor não informado', prazo: o.prazo?.data || '', prazoTexto: o.prazo?.data ? 'Até ' + diaMes(o.prazo.data) : prazoTexto(o.prazo), url: o.url, dados: R.fomento});
const marcadas = caixa => new Set(todos(`#${caixa} input:checked`).map(i => i.value));
const temTexto = (o, t) => simples(t).split(/\s+/).filter(Boolean).every(x => o.onde.includes(x));
let nacional = [], fora = [];
function cartaoNac(o) {
  const exige = o.sede && (o.sede.empresa ? 'Exige empresa em ' : 'Exige vínculo com ') + o.sede.uf, dif = o.ilegivel ? 'O app não consegue ler esta página' : o.dificuldade ? `Dificuldade ${o.dificuldade.nivel} de 5` : 'Dificuldade não informada';
  const c = cartaoBase(o.titulo, o.fonte, [[o.dinheiro, 'bom'], [o.grupo], [o.ufs.map(u => u === 'nacional' ? 'Nacional' : u).join(', ')], exige && [exige, 'alerta'], o.publico?.tipo !== 'empresa' && [o.publico ? 'Não é para empresas' : 'Público não informado'], [dif], o.nao_abrir && [o.nao_abrir, 'fim'], !o.conferida && [CONFERIR, 'alerta']],
    o.valor?.texto || 'Valor não informado', prazoTexto(o.prazo), o.prazo?.data && faltam(o.prazo.data) <= 15);
  return abrivel(c, () => [...(o.nao_abrir ? [novo('p', o.nao_abrir, 'faixa')] : o.conferida ? [] : [novo('p', PEDIDO, 'faixa')]), detalhe('Valor', o.valor?.texto || 'Não informado', o.valor?.trecho), detalhe('Prazo', prazoTexto(o.prazo), o.prazo?.trecho), detalhe('Quem pode participar', o.quem?.texto || 'Não informado', o.quem?.trecho),
    ...(exige ? [detalhe('Exigência de local', exige, o.sede.trecho)] : []), detalhe('Dificuldade', o.dificuldade ? `${o.dificuldade.nivel} de 5. ${o.dificuldade.motivo}` : dif, o.dificuldade?.trecho), ...(o.abertas ? [detalhe('Exigências que o app não interpretou', `${plural(o.abertas, 'frase', 'frases')} da página.`), ...o.exemplos.map(x => novo('q', x))] : []),
    acoes(o.nao_abrir ? novo('p', 'O app não abre esta página por segurança.', 'nota') : ligacao(o.url, 'Abrir a página oficial'), botaoSalvar('nacional', o.id, lembrete(o, 'nacional', o.fonte))), novo('p', `Lida em ${lidaEm(o.lida_em)}. Confira na página oficial antes de se inscrever.`, 'nota')]);
}
function acoes(...b) { const d = novo('div', '', 'acoes'); d.append(...b); return d; }
function filtrarNac() {
  const ufs = marcadas('ufs-nac'), abertos = nacional.filter(vivo), base = abertos.filter(o => $('#nac-outros').checked || o.publico?.tipo !== 'outros');
  const lista = base.filter(o => temTexto(o, valor('nac-texto')) && (!valor('nac-dinheiro') || o.dinheiro === valor('nac-dinheiro')) && (!valor('nac-grupo') || o.grupo === valor('nac-grupo')) && passaPrazo(o.prazo, valor('nac-prazo')) && (!ufs.size || o.ufs.some(u => ufs.has(u))));
  $('#fomento .conta').textContent = (lista.length ? lista.length === base.length ? plural(lista.length, 'oportunidade aberta', 'oportunidades abertas') : `${lista.length} de ${base.length} oportunidades` : 'Nenhuma oportunidade com esses filtros.') + (base.length < abertos.length ? `${lista.length ? '.' : ''} Outras ${abertos.length - base.length} não são para empresas e estão escondidas.` : '');
  desenhar('fomento', lista, cartaoNac);
}
const COR = {'Inscreve-se direto': 'bom', 'Precisa de parceiro estrangeiro': 'alerta', 'Exige abrir empresa ou morar fora': 'alerta'};
const comLink = (nome, c, url, texto = c?.texto) => { const d = detalhe(nome, texto || 'Não informado', c?.trecho); if (c?.url && c.url !== url) d.append(ligacao(c.url, 'Página oficial deste trecho', '')); return d; };
function cartaoInt(o) {
  const nao = (t, vazio) => t === 'Não informado' ? vazio : t, p = o.prazo;
  const c = cartaoBase(o.titulo, o.origem, [[nao(o.condicao.tipo, 'Condição para o Brasil não informada'), COR[o.condicao.tipo]], [nao(o.dinheiro, 'Tipo de dinheiro não informado')], [nao(o.idioma.texto, 'Idioma não informado')], !o.conferida && [CONFERIR, 'alerta']], o.valor?.texto || 'Valor não informado', prazoTexto(p), p?.data && faltam(p.data) <= 15);
  return abrivel(c, () => [...(o.conferida ? [] : [novo('p', PEDIDO.replace('o valor', 'a condição, o valor'), 'faixa')]), ...(o.nota ? [novo('p', o.nota)] : []), comLink('Condição para empresa do Brasil', o.condicao, o.url, o.condicao.tipo), comLink('Valor', o.valor, o.url), comLink('Prazo', p, o.url, prazoTexto(p) + (p?.data ? (p.hora ? `, às ${p.hora}, ${p.fuso}` : '. A hora e o fuso não estão na página') + (p.etapa ? `, ${p.etapa}` : '') : '')), comLink('Idioma da inscrição', o.idioma, o.url),
    acoes(ligacao(o.url, 'Abrir a página oficial'), botaoSalvar('internacional', o.id, lembrete(o, 'internacional', o.origem))), novo('p', `Lida em ${lidaEm(o.lida_em)}. Confira na página oficial antes de se inscrever.`, 'nota')]);
}
const LUGAR = {'Inscreve-se direto': 0, 'Precisa de parceiro estrangeiro': 1, 'Exige abrir empresa ou morar fora': 2, 'Não informado': 3, 'Participa sem receber dinheiro': 4};
function filtrarInt() {
  const base = fora.filter(vivo), igual = (id, x) => !valor(id) || x === valor(id), lista = base.filter(o => temTexto(o, valor('int-texto')) && igual('int-condicao', o.condicao.tipo) && igual('int-dinheiro', o.dinheiro) && igual('int-idioma', o.idioma.texto) && igual('int-origem', o.origem) && passaPrazo(o.prazo, valor('int-prazo')));
  $('#internacional .conta').textContent = lista.length ? lista.length === base.length ? plural(lista.length, 'programa aberto', 'programas abertos') : `${lista.length} de ${base.length} programas` : 'Nenhum programa com esses filtros.';
  desenhar('internacional', lista, cartaoInt);
}

// Licitações. Cada linha do arquivo é uma lista de valores, na ordem de COLUNAS; nomes repetidos são números das tabelas.
const COLUNAS = {cnpj: 0, ano: 1, seq: 2, uf: 3, cidade: 4, orgao: 5, unidade: 6, tipo: 7, modalidade: 8, esfera: 9, valor: 10, estado: 11, prazo: 12, numero: 13, objeto: 14, extra: 15, lida: 16, sumiu: 17}, K = COLUNAS;
const ESFERA = {M: 'Municipal', E: 'Estadual', F: 'Federal', D: 'Distrital', N: 'Esfera não informada'};
let lic = null, buscaDe = [], tab = null, baixa = null;
const idLic = l => `${l[K.cnpj]}-1-${String(l[K.seq]).padStart(6, '0')}/${l[K.ano]}`;
const limpo = t => simples(t).replace(/[^a-z0-9]+/g, ' ').trim().replaceAll('mao de obra', 'maodeobra');
const respirar = () => new Promise(ok => setTimeout(ok));
const pegar = async nome => { const r = await fetch(BASE + 'dados/' + nome); if (!r.ok) throw Error(nome); return r.json(); };
function baixarLic() {
  return baixa ||= (async () => {
    const caixa = $('#baixando'), texto = caixa.querySelector('p'), barra = caixa.querySelector('progress'); caixa.hidden = false; $('#de-novo').hidden = true;
    try {
      const juntas = [], busca = []; texto.textContent = `Baixando ${plural(R.licitacoes, 'licitação', 'licitações')}, cerca de ${R.mega} MB…`; tab = Object.fromEntries(await pegar('tabelas.json'));
      const partes = Array.from({length: R.partes}, (_, i) => pegar(`licitacoes-${i + 1}.json`)); partes.forEach(p => p.catch(() => {}));
      for (let i = 0; i < partes.length; i++) {
        const linhas = await partes[i];
        for (let j = 0; j < linhas.length; j++) { juntas.push(linhas[j]); busca.push(limpo(linhas[j][K.objeto] + ' ' + linhas[j][K.extra])); if (j % 1500 === 1499) await respirar(); }
        barra.value = (i + 1) / partes.length * 100;
      }
      if (juntas.length !== R.licitacoes) throw Error('contagem'); lic = juntas; buscaDe = busca; tab.simples = tab.cidade.map(limpo); caixa.hidden = true; await filtrarLic();
    } catch { baixa = null; texto.textContent = 'A lista não baixou inteira. Confira a internet e tente de novo.'; $('#de-novo').hidden = false; }
  })();
}
$('#de-novo').onclick = baixarLic;
const VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'as', 'os', 'em', 'para', 'com', 'por', 'no', 'na']);
function palavra(p) {
  if (p.length < 4 || /^\d+$/.test(p)) return p + 's?';
  const raiz = p.replace(/(?:oes|aes|aos|ao)$/, ''); let m;
  if (raiz !== p && raiz.length >= 3) return raiz + '(?:ao|oes|aes|aos)';
  if (m = /^(\w+[aeou])(?:is|l)$/.exec(p)) return m[1] + '(?:l|is)';
  if (m = /^(\w+)(?:ns|m)$/.exec(p)) return m[1] + '(?:m|ns)';
  if (m = /^(\w+[rz])(?:es)?$/.exec(p)) return m[1] + '(?:es)?';
  return p.replace(/s$/, '') + 's?';
}
const frase = t => '\\b' + t.split(' ').filter(p => !VAZIAS.has(p)).map(palavra).join('\\s+(?:(?:de|da|do|das|dos|e|em|para)\\s+)?') + '\\b';
function interpretar(consulta) {
  let resto = limpo(consulta); const grupos = [];
  for (const g of R.sinonimos) for (const termo of [...g].sort((a, b) => b.length - a.length)) { const m = new RegExp(frase(termo)).exec(resto); if (m) { grupos.push(g); resto = (resto.slice(0, m.index) + ' ' + resto.slice(m.index + m[0].length)).trim(); break; } }
  return [...grupos, ...resto.split(/\s+/).filter(p => p && !VAZIAS.has(p)).map(p => [p])];
}
function dinheiro(t) { t = t.replace(/r\$|\s/gi, ''); if (!t) return null; if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(t)) throw Error('Escreva o valor como 10.000 ou 10.000,00.'); return +t.replace(/\./g, '').replace(',', '.'); }
let pedido = 0;
async function filtrarLic() {
  if (!lic) return; const meu = ++pedido; let min, max; $('#lic-erro').textContent = '';
  try { min = dinheiro(valor('lic-minimo')); max = dinheiro(valor('lic-maximo')); } catch (x) { $('#lic-erro').textContent = x.message; return; }
  const agora = brasilia(), v = {esf: valor('lic-esfera'), mod: valor('lic-modalidade'), ordem: valor('lic-ordem')}, ufs = marcadas('ufs-lic'), limite = valor('lic-prazo') === '' ? '' : brasilia(+valor('lic-prazo')).slice(0, 10) + 'T23:59:59';
  const grupos = interpretar(valor('lic-texto')), padroes = grupos.map(g => new RegExp(g.map(frase).join('|'))), pedidas = valor('lic-cidade').split(',').map(limpo).filter(Boolean), nomes = new Set(tab.simples);
  const cidades = pedidas.length ? new Set(tab.simples.flatMap((n, i) => pedidas.some(c => nomes.has(c) ? n === c : n.startsWith(c)) ? [i] : [])) : null, mod = v.mod ? tab.modalidade.indexOf(v.mod) : -1;
  const lista = []; let semValor = 0, abertas = 0, relogio = performance.now();
  for (let i = 0; i < lic.length; i++) {
    if (i % 200 === 199 && performance.now() - relogio > 12) { await respirar(); if (meu !== pedido) return; relogio = performance.now(); }
    const l = lic[i]; if (l[K.prazo] < agora) continue; abertas++;
    if (ufs.size && !ufs.has(l[K.uf]) || cidades && !cidades.has(l[K.cidade]) || v.esf && l[K.esfera] !== v.esf || mod >= 0 && l[K.modalidade] !== mod || limite && l[K.prazo] > limite || !padroes.every(p => p.test(buscaDe[i]))) continue;
    if ((min !== null || max !== null) && !l[K.estado]) { if (l[K.valor] === null) { semValor++; continue; } if (min !== null && l[K.valor] < min || max !== null && l[K.valor] > max) continue; }
    lista.push(l);
  }
  const certo = l => l[K.estado] ? 0 : l[K.valor] || 0; lista.sort((a, b) => (v.ordem ? certo(b) - certo(a) : 0) || (a[K.prazo] < b[K.prazo] ? -1 : a[K.prazo] > b[K.prazo] ? 1 : 0));
  $('#licitacoes .conta').textContent = lista.length ? lista.length === abertas ? plural(abertas, 'licitação aberta', 'licitações abertas') : `${lista.length.toLocaleString('pt-BR')} de ${plural(abertas, 'licitação aberta', 'licitações abertas')}` : 'Nenhuma licitação com esses filtros.';
  $('#parecidas').textContent = grupos.some(g => g.length > 1) ? 'Procurando também por: ' + grupos.filter(g => g.length > 1).map(g => g.join(', ')).join('; ') + '.' : '';
  $('#sem-valor').textContent = semValor ? `${plural(semValor, 'licitação ficou', 'licitações ficaram')} de fora porque o PNCP não informa o valor.` : '';
  desenhar('licitacoes', lista, cartaoLic);
}
function cartaoLic(l) {
  const d = n => l[K[n]], n = n => tab[n][d(n)], prazo = d('prazo'), falta = faltam(prazo), quanto = d('valor') === null ? 'Valor não informado' : d('estado') === 1 ? `Valor não informado (${reais(d('valor'))} no PNCP)` : reais(d('valor')), ate = `Até ${diaMes(prazo)}, às ${prazo.slice(11, 16)}`, url = `https://pncp.gov.br/app/editais/${d('cnpj')}/${d('ano')}/${d('seq')}`;
  const c = cartaoBase(d('objeto'), n('orgao'), [[`${n('cidade')}, ${d('uf')}`, 'bom'], [ESFERA[d('esfera')]], [n('modalidade')], [n('tipo')], d('estado') === 2 && ['Valor a conferir no edital', 'alerta'], d('sumiu') && ['Não apareceu na última busca', 'alerta']], quanto, ate + (falta <= 60 ? ', ' + emDias(falta) : ''), falta <= 3);
  return abrivel(c, () => [detalhe('Órgão', d('unidade') !== d('orgao') && n('unidade') !== n('orgao') ? `${n('orgao')}. Unidade: ${n('unidade')}` : n('orgao')), detalhe('Valor total estimado', d('valor') === null ? 'Não informado, ou R$ 0,00 no PNCP' : d('estado') === 2 ? `${quanto}. Está assim no PNCP, mas é muito acima do normal para este tipo de órgão. Confira no edital.` : quanto), detalhe('Fim do recebimento de propostas', ate + ', horário de Brasília'),
    detalhe('Compra', `${n('modalidade')}, número ${d('numero')}.`), ...(d('extra') ? [detalhe('Informação complementar', d('extra'))] : []),
    acoes(ligacao(url, 'Abrir a licitação no PNCP'), botaoSalvar('licitacao', idLic(l), () => ({titulo: d('objeto').slice(0, 400), de: `${n('orgao')}, ${n('cidade')}, ${d('uf')}`, valor: quanto, prazo, prazoTexto: ate, url, dados: R.quando}))), novo('p', `Lida em ${lidaEm(d('lida') * 60)}. Confira o edital no PNCP antes de enviar proposta.`, 'nota')]);
}

// Abas, filtros e começo
const FILTRAR = {fomento: filtrarNac, internacional: filtrarInt, licitacoes: filtrarLic};
const rolagem = {};
let atual = '';
function abrirAba(foco) {
  const pedida = location.hash.slice(1), nome = todos('main').some(m => m.id === pedida) ? pedida : 'fomento'; if (nome === atual) return;
  if (atual) rolagem[atual] = scrollY; atual = nome; for (const m of todos('main')) m.hidden = m.id !== nome;
  for (const a of todos('nav a')) if (a.hash === '#' + nome) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  document.title = $(`#${nome} h2`).textContent + ' | Fomento e licitações'; $('#pular').hash = nome;
  if (nome === 'licitacoes') baixarLic(); if (nome === 'salvos') mostrarSalvos(); scrollTo(0, rolagem[nome] || 0); if (foco) $(`#${nome} h2`).focus({preventScroll: true});
}
for (const a of todos('nav a')) a.onclick = e => { e.preventDefault(); if (a.hash === '#' + atual) { scrollTo({top: 0}); return; } try { history.pushState(null, '', a.hash); } catch { location.hash = a.hash; } abrirAba(true); };
$('#pular').onclick = e => { e.preventDefault(); $(`#${atual} h2`).focus(); };
addEventListener('popstate', () => abrirAba()); addEventListener('hashchange', () => abrirAba());
for (const caixa of ['ufs-nac', 'ufs-lic']) $('#' + caixa).append(...R.ufs.map(uf => { const l = novo('label', uf, 'uf'), i = novo('input'); i.type = 'checkbox'; i.value = uf; i.id = `${caixa}-${uf}`; l.append(i); return l; }));
for (const [id, lista] of Object.entries(R.opcoes)) $('#' + id).append(...lista.map(x => new Option(x, x)));
for (const aba of Object.keys(FILTRAR)) {
  const f = $(`#${aba} form`); let espera; const contar = () => { const n = [...f.querySelectorAll('.campos input:not([type=checkbox]), .campos select')].filter(e => e.value).length + f.querySelectorAll('.campos input:checked').length; f.querySelector('.quantos').textContent = n ? ` (${n})` : ''; };
  f.onsubmit = e => { e.preventDefault(); document.activeElement.blur(); };
  f.oninput = e => { contar(); clearTimeout(espera); espera = setTimeout(FILTRAR[aba], /text|search/.test(e.target.type) ? 300 : 0); };
  f.querySelector('.limpar').onclick = () => { f.reset(); contar(); FILTRAR[aba](); };
}
$('#atualizado').textContent = `Licitações: ${R.quando}. Fomento: ${R.fomento}.`;
const idade = Math.floor((Date.now() / 1000 - R.em) / 86400);
if (idade >= 8) { $('#velho').hidden = false; $('#velho').textContent = `Estes dados têm ${idade} dias. Licitações novas não estão aqui: peça uma nova versão ou use o app no computador.`; }
abrirAba();
(async () => {
  for (const [nome, aba, por] of [['nacional.json', 'fomento', d => { nacional = d.map(o => ({...o, onde: simples([o.titulo, o.fonte, o.grupo, o.dinheiro, o.quem?.texto].join(' '))})); }], ['internacional.json', 'internacional', d => { fora = d.map(o => ({...o, onde: simples([o.titulo, o.origem, o.fonte, o.dinheiro, o.condicao.tipo, o.busca, o.nota].join(' '))})).sort((a, b) => LUGAR[a.condicao.tipo] - LUGAR[b.condicao.tipo] || ((a.prazo?.data || '9999') < (b.prazo?.data || '9999') ? -1 : 1)); }]]) {
    const conta = $(`#${aba} .conta`); conta.textContent = 'Carregando…';
    try { por(await pegar(nome)); FILTRAR[aba](); } catch { conta.textContent = 'A lista não carregou. Confira a internet e abra a página de novo.'; }
  }
})();
