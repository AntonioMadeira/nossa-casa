/// <reference path="../pb_data/types.d.ts" />

// Apagar os dados de uma casa — a operação mais destrutiva desta app.
//
// ── Porque é que existe ──────────────────────────────────────────────────────
//
// O «Começar de Zero» do Perfil só apagava o `AsyncStorage`: a casa no servidor
// ficava intacta e o `lerDoServidor()` trazia-a de volta na entrada seguinte.
// O botão prometia mais do que fazia.
//
// ── O que apaga, e o que NÃO apaga ───────────────────────────────────────────
//
// Apaga os dados: eventos, tarefas, despesas, cofres, equipamentos, listas,
// preços, saúde. FICAM a casa, os membros e os papéis — «começar de zero» é
// recomeçar a vida da família, não dissolver a família. Quem tem de sair de uma
// casa sai pela Gestão, um membro de cada vez, com o histórico a ser tratado.
//
// Fica também a `credenciais_agenda`: é a autorização da agenda de cada pessoa,
// não um dado desta casa. Apagá-la obrigaria a religar a Google por causa de
// uma limpeza de dados, o que ninguém esperaria.
//
// ── Quem pode ───────────────────────────────────────────────────────────────
//
// Só um administrador, e só na SUA casa — e com TODOS os administradores de
// acordo (30/11/2026).
//
// ⚠ Este comentário dizia que «a app exige por cima disso a confirmação de
// todos os administradores». Não exigia: não havia essa confirmação em lado
// nenhum, e um só administrador apagava a casa inteira, fichas de saúde
// incluídas. Achado no exame de segurança desse dia.
//
// Agora é o servidor que a exige. A app já recolhia, no mesmo aparelho, a
// palavra-passe de cada administrador (`ConfirmarAdministradores`); agora cada
// uma dessas verificações REGISTA a confirmação aqui, com a sessão desse
// administrador e `?so_confirmar=1`, que confirma sem apagar. O pedido final só
// apaga se todos tiverem confirmado; senão nada se apaga, e a resposta é 409
// com quem falta. Também se pode confirmar cada um no seu aparelho. As
// confirmações valem trinta minutos e vivem em `$app.store()` como texto
// («ids|desde») — reiniciar o servidor limpa-as, e recomeça-se. Uma casa com um
// só administrador apaga à primeira, como sempre.
//
// ── O pedido no telemóvel de cada um (23/12/2026, 1.46.0) ────────────────────
//
// `design/comecar-de-zero-no-telemovel-de-cada-um.dc.html`, opção A. Quem entra
// pela Google pode não ter palavra-passe, e escrever a de outra pessoa no seu
// telemóvel nunca foi boa ideia. Agora quem pede confirma com a sua sessão, e o
// pedido aparece no Início dos outros administradores, que o confirmam ou
// recusam no SEU aparelho. Para isso há duas rotas a mais, em baixo:
//   GET  /api/casa/limpar          — o pedido em curso: quem pediu (o primeiro
//                                    da lista), quem já confirmou, quem falta,
//                                    até quando; e como acabou o último
//   POST /api/casa/limpar/recusar  — recusa (ou cancela, se for quem pediu):
//                                    as confirmações saem e nada se apaga
// E o `?pedido=<desde>` na confirmação: quem confirma a partir do Início diz A
// QUE pedido diz que sim. Se esse pedido expirou ou foi recusado entretanto, a
// confirmação é recusada em vez de abrir um pedido novo em nome dele.
//
// ⚠ Cada handler corre num contexto ISOLADO no JSVM: a lista de coleções vive
// DENTRO do handler. Fora dele dá `ReferenceError` em cada pedido — já
// aconteceu duas vezes neste projeto, uma delas a derrubar o servidor inteiro.

routerAdd('POST', '/api/casa/limpar', (e) => {
  const membro = e.auth;
  if (!membro) throw new UnauthorizedError('Entre primeiro.');

  if (membro.get('papel') !== 'admin') {
    throw new ForbiddenError('Só um administrador da casa pode fazer isto.');
  }
  const casa = membro.get('casa');
  if (!casa) throw new BadRequestError('Este membro não tem casa.');

  // ── Todos os administradores, dentro de trinta minutos ──────────────────────
  const VALIDADE = 30 * 60 * 1000;
  const soConfirmar = String(e.request.url.query().get('so_confirmar') || '') === '1';
  const administradores = $app.findRecordsByFilter(
    'membros', 'casa = {:c} && papel = "admin"', '', 0, 0, { c: casa });
  if (soConfirmar && administradores.length <= 1) {
    return e.json(200, { confirmado: true, faltam: [] });
  }
  if (administradores.length > 1) {
    const chave = 'limpar:' + casa;
    const agora = Date.now();
    const guardado = String($app.store().get(chave) || '');
    const [lista, desdeTxt] = guardado.split('|');
    const desde = Number(desdeTxt) || 0;
    const valido = desde && agora - desde < VALIDADE;
    const pedidoDito = Number(e.request.url.query().get('pedido') || 0);
    if (pedidoDito && (!valido || pedidoDito !== desde)) {
      return e.json(409, { message: 'Este pedido já não está em curso. Nada foi apagado.', expirado: true });
    }
    // Um pedido novo apaga o desfecho do anterior («recusado», «apagado»).
    if (!valido) $app.store().remove('limpar-fim:' + casa);
    const confirmados = new Set(valido && lista ? lista.split(',') : []);
    confirmados.add(membro.id);

    const faltam = administradores.filter(a => !confirmados.has(a.id));
    // Só confirmar: regista e responde, MESMO que já estejam todos. Quem apaga é
    // o pedido final, de propósito — uma verificação de palavra-passe a meio da
    // folha não pode ser ela a disparar a limpeza.
    if (soConfirmar) {
      $app.store().set(chave, `${[...confirmados].join(',')}|${valido ? desde : agora}`);
      return e.json(200, { confirmado: true, faltam: faltam.map(a => a.get('nome')) });
    }
    if (faltam.length) {
      $app.store().set(chave, `${[...confirmados].join(',')}|${valido ? desde : agora}`);
      const nomes = faltam.map(a => a.get('nome'));
      return e.json(409, {
        message: `A sua confirmação ficou registada. Para apagar os dados da casa falta `
          + `a confirmação de ${nomes.join(' e ')}, no seu aparelho, nos próximos 30 minutos. `
          + `Ainda nada foi apagado.`,
        faltam: nomes,
      });
    }
    // Todos confirmaram: a limpeza segue, e o registo sai.
    $app.store().remove(chave);
  }

  // A ORDEM importa: primeiro o que aponta para outras linhas, depois as
  // apontadas. Ao contrário, o servidor recusa por causa das relações — e uma
  // recusa a meio deixava a casa meio apagada, que é pior do que não apagar.
  //
  // É a mesma ordem que a limpeza das provas usa, e por a mesma razão.
  const PELA_ORDEM = [
    // ⚠ As ALERGIAS têm de estar aqui pelo nome, e ficaram de fora até
    // 29/09/2026.
    //
    // As outras coleções de saúde caem por arrasto: as notas, as receitas, as
    // decisões e os anexos apontam para o `episodio`, e as tomas apontam para a
    // receita. Apagar os episódios leva-as a todas.
    //
    // As alergias não. Elas apontam para a `casa` e para o `membro` — e o
    // «Começar de Zero» não apaga nem a casa nem os membros, que é o que o faz
    // ser «começar de zero» e não «ir embora». Ficavam para trás, em silêncio:
    // as alergias dos filhos sobreviviam a quem pediu para apagar tudo.
    //
    // É a mesma forma do que aconteceu aos pedidos por voz na primeira versão
    // desta lista. Uma coleção que não cascateia tem de ser nomeada.
    'alergias_saude',
    'anexos', 'episodios_saude',
    'tarefas_feitas', 'artigos', 'listas_compras',
    // As confirmações no e-Fatura (21/12/2026) caíam com as despesas, por
    // cascata; vão pelo nome à mesma, e ANTES delas, para a contagem dizer o que
    // saiu em vez de as esconder dentro do número das despesas.
    'irs_confirmadas',
    'cofre_movimentos', 'despesas', 'transferencias', 'acertos',
    // «Começar de Zero» é apagar TUDO o que a família escreveu. Estas ficavam
    // para trás: nenhuma cascateia da casa nem dos membros, que ficam.
    'trocas_tarefas', 'partilhas_lista', 'ementa', 'pratos',
    'meta_movimentos', 'objetivos_cofre', 'contas_fixas', 'contratos',
    'registo', 'seccoes',
    'manutencoes', 'eventos', 'tarefas', 'equipamentos',
    'envelopes', 'metas', 'meses',
    'lojas', 'categorias_equip', 'especialidades', 'preferencias',
    // Com quem cada adulto partilhava a ficha de saúde (30/11/2026): a casa
    // recomeça com as fichas privadas, como nasceram.
    'partilhas_saude',
    // ⚠ O NIF de cada um (21/12/2026) NÃO cascateia de nada que esta limpeza
    // apague: aponta à `casa` e ao `membro`, e os dois ficam. É a forma das
    // alergias — uma coleção que não cascateia tem de ser nomeada, senão os NIF
    // sobreviviam a quem pediu para apagar tudo.
    'nifs_membros',
    // O calendário escolar de cada ano (21/12/2026), pela mesma razão: aponta à
    // `casa` e a quem o escreveu (`por`), e nada disso se apaga aqui.
    'anos_letivos',
    // O catálogo de produtos e os preços observados (21/12/2026), pela mesma
    // razão: apontam à `casa` e a quem os escreveu, e nada disso se apaga aqui.
    'produtos', 'precos',
    // Os aniversários e os contactos (21/12/2026), pela mesma razão: apontam à
    // `casa` e aos membros (quem avisar, quem escreveu), e nada disso se apaga
    // aqui. Os `equipamentos` (que apontam aos contactos) já saíram acima.
    'aniversarios', 'contactos',
  ];

  const apagadas = {};
  let total = 0;

  for (const nome of PELA_ORDEM) {
    let linhas;
    try {
      linhas = $app.findRecordsByFilter(nome, 'casa = {:c}', '', 0, 0, { c: casa });
    } catch (err) {
      continue;                 // a coleção pode não existir neste servidor
    }
    let n = 0;
    for (const linha of linhas) {
      try { $app.delete(linha); n++; } catch (err) { /* segue: contamos o que saiu */ }
    }
    if (n) { apagadas[nome] = n; total += n; }
  }

  // O CARIMBO do «Começar de Zero». Os outros aparelhos da casa guardam uma
  // cópia local, e sem isto a cópia deles sobrevivia ao botão: o telemóvel
  // continuava a mostrar o que o browser tinha apagado. Cada aparelho compara
  // este carimbo com o que viu da última vez, e se é novo apaga a sua cópia.
  // Texto e não `date`: só se compara com igualdade, e o texto vai e volta sem
  // ninguém o reformatar.
  let zeradoEm = '';
  try {
    const linhaDaCasa = $app.findRecordById('casas', casa);
    zeradoEm = new Date().toISOString();
    linhaDaCasa.set('zerado_em', zeradoEm);
    $app.save(linhaDaCasa);
  } catch (err) { zeradoEm = ''; }   // servidor sem o campo: apaga na mesma, sem carimbo

  // Diz o que fez, coleção a coleção. Uma operação destas não deve responder
  // «pronto»: quem a pediu tem de poder ver que o que saiu foi o que esperava.
  $app.logger().info('Dados da casa apagados',
    'casa', casa, 'por', membro.get('nome'), 'linhas', total);

  // Os outros administradores, que estavam à espera, ficam a saber como acabou.
  $app.store().set('limpar-fim:' + casa,
    JSON.stringify({ como: 'apagado', por: membro.get('nome'), em: Date.now() }));

  return e.json(200, { casa, total, apagadas, zerado_em: zeradoEm });
}, $apis.requireAuth('membros'));

// ── O pedido em curso ─────────────────────────────────────────────────────────
// Só para administradores, e só da sua casa. Um adulto ou uma criança não
// sabem que alguém pediu para apagar — não é deles a decisão.
// ⚠ Contexto isolado: tudo o que se usa vive DENTRO do handler.
routerAdd('GET', '/api/casa/limpar', (e) => {
  const membro = e.auth;
  if (!membro) throw new UnauthorizedError('Entre primeiro.');
  if (membro.get('papel') !== 'admin') {
    throw new ForbiddenError('Só um administrador da casa pode fazer isto.');
  }
  const casa = membro.get('casa');
  if (!casa) throw new BadRequestError('Este membro não tem casa.');

  const VALIDADE = 30 * 60 * 1000;
  const agora = Date.now();
  const administradores = $app.findRecordsByFilter(
    'membros', 'casa = {:c} && papel = "admin"', '', 0, 0, { c: casa });
  const nomeDe = (id) => {
    const a = administradores.find(x => x.id === id);
    return a ? a.get('nome') : null;
  };

  let pedido = null;
  const guardado = String($app.store().get('limpar:' + casa) || '');
  const partes = guardado.split('|');
  const ids = (partes[0] || '').split(',').filter(Boolean);
  const desde = Number(partes[1]) || 0;
  if (administradores.length > 1 && desde && agora - desde < VALIDADE && ids.length) {
    pedido = {
      por: nomeDe(ids[0]),
      desde,
      ate: desde + VALIDADE,
      confirmados: ids.map(nomeDe).filter(Boolean),
      faltam: administradores.filter(a => !ids.includes(a.id)).map(a => a.get('nome')),
    };
  }

  let fim = null;
  try {
    const f = JSON.parse(String($app.store().get('limpar-fim:' + casa) || 'null'));
    if (f && agora - Number(f.em) < VALIDADE) fim = f;
  } catch (err) { fim = null; }

  return e.json(200, { pedido, fim });
}, $apis.requireAuth('membros'));

// ── Recusar, ou cancelar quem pediu ───────────────────────────────────────────
routerAdd('POST', '/api/casa/limpar/recusar', (e) => {
  const membro = e.auth;
  if (!membro) throw new UnauthorizedError('Entre primeiro.');
  if (membro.get('papel') !== 'admin') {
    throw new ForbiddenError('Só um administrador da casa pode fazer isto.');
  }
  const casa = membro.get('casa');
  if (!casa) throw new BadRequestError('Este membro não tem casa.');

  const VALIDADE = 30 * 60 * 1000;
  const chave = 'limpar:' + casa;
  const guardado = String($app.store().get(chave) || '');
  const partes = guardado.split('|');
  const ids = (partes[0] || '').split(',').filter(Boolean);
  const desde = Number(partes[1]) || 0;
  $app.store().remove(chave);
  if (!desde || Date.now() - desde >= VALIDADE || !ids.length) {
    return e.json(200, { recusado: false });
  }
  $app.store().set('limpar-fim:' + casa, JSON.stringify({
    como: ids[0] === membro.id ? 'cancelado' : 'recusado',
    por: membro.get('nome'),
    em: Date.now(),
  }));
  return e.json(200, { recusado: true });
}, $apis.requireAuth('membros'));
