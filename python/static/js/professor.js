const tabelaPresencas = document.getElementById("tabela-presencas");
const erroPresencas = document.getElementById("erro-presencas");
const erroConfirmacao = document.getElementById("erro-confirmacao-presenca");
let dadosPresencas = null;
let alunoConfirmando = null;
const turmaSelecionada = new URLSearchParams(window.location.search).get("turma") || "";

// Explica respostas HTML ou texto que chegam no lugar do JSON esperado pela tela.
async function lerRespostaJson(resposta) {
  try {
    return await resposta.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida (HTTP ${resposta.status}). Confira se a aplicação foi reiniciada e se a migração de presença foi executada.`);
  }
}

// Atualiza elementos de estatística sem quebrar páginas abertas com HTML antigo.
function atualizarTexto(id, texto, idLegado = null) {
  const elemento = document.getElementById(id) ||
    (idLegado ? document.getElementById(idLegado) : null);
  if (elemento) elemento.textContent = texto;
}

// Atualiza os indicadores e a tabela com acessos e confirmações de sala.
function desenharPresencas() {
  if (!dadosPresencas) return;
  const alunos = dadosPresencas.alunos;
  atualizarTexto("total-presentes-sala", alunos.filter(aluno => aluno.presenca_status === "PRESENTE").length, "total-presentes");
  atualizarTexto("total-faltas-sala", alunos.filter(aluno => aluno.presenca_status === "FALTOU").length, "total-atrasados");
  atualizarTexto("total-pendentes-sala", alunos.filter(aluno => !aluno.presenca_status).length, "total-nao-chegaram");
  atualizarTexto("total-alunos", `${alunos.length} aluno(s) nas turmas selecionadas`);
  if (!tabelaPresencas) return;
  tabelaPresencas.replaceChildren();

  if (!alunos.length) {
    const linha = document.createElement("tr");
    const celula = document.createElement("td");
    celula.className = "empty-state";
    celula.colSpan = 7;
    celula.textContent = "Não há alunos nas turmas vinculadas.";
    linha.append(celula);
    tabelaPresencas.append(linha);
    return;
  }

  alunos.forEach(aluno => {
    const linha = document.createElement("tr");
    const presente = aluno.tipo === "ENTRADA";
    const chegouAtrasado = aluno.status_entrada === "ATRASADO";
    const status = !aluno.status_entrada ? "Ainda não chegou" : presente
      ? chegouAtrasado ? "Presente — atrasado" : "Presente"
      : chegouAtrasado ? "Saiu — chegou atrasado" : "Saiu";
    const classe = !aluno.status_entrada ? "" : chegouAtrasado
      ? "laranja" : presente ? "verde" : "azul";
    [aluno.nome, aluno.turma, status, aluno.data_hora_entrada || "—", aluno.data_hora_saida || "—"]
      .forEach((valor, indice) => {
        const celula = document.createElement("td");
        celula.textContent = valor || "—";
        if (indice === 2) celula.className = classe;
        linha.append(celula);
      });

    const celulaChamada = document.createElement("td");
    if (!dadosPresencas.dia_escolar) {
      celulaChamada.textContent = "Sem aula hoje";
    } else {
      const acoes = document.createElement("div");
      acoes.className = "attendance-actions";
      [["PRESENTE", "Presente", "button-success"], ["FALTOU", "Faltou", "button-danger"]]
        .forEach(([statusPresenca, texto, classeBotao]) => {
          const botao = document.createElement("button");
          botao.type = "button";
          botao.className = `mini ${classeBotao}`;
          botao.textContent = alunoConfirmando === aluno.matricula ? "Salvando…" : texto;
          botao.disabled = alunoConfirmando === aluno.matricula ||
            (statusPresenca === "PRESENTE" && aluno.tipo !== "ENTRADA");
          botao.setAttribute("aria-pressed", String(aluno.presenca_status === statusPresenca));
          botao.addEventListener("click", () => definirPresencaAluno(aluno, statusPresenca));
          acoes.append(botao);
        });
      celulaChamada.append(acoes);
    }
    linha.append(celulaChamada);

    const celulaAno = document.createElement("td");
    celulaAno.textContent = `${aluno.presencas_ano} / ${aluno.faltas_ano}`;
    celulaAno.title = "Presenças / faltas registradas desde 1º de janeiro";
    linha.append(celulaAno);
    tabelaPresencas.append(linha);
  });
}

// Salva a opção de chamada selecionada para o aluno no dia atual.
async function definirPresencaAluno(aluno, status) {
  if (!dadosPresencas.dia_escolar || alunoConfirmando || aluno.presenca_status === status) return;
  if (status === "PRESENTE" && aluno.tipo !== "ENTRADA") return;
  alunoConfirmando = aluno.matricula;
  if (erroConfirmacao) erroConfirmacao.hidden = true;
  desenharPresencas();
  try {
    const resposta = await fetch(`/api/professor/alunos/${aluno.id}/presenca`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ turma: aluno.turma, status })
    });
    const resultado = await lerRespostaJson(resposta);
    if (!resposta.ok) throw new Error(resultado.msg || "Não foi possível confirmar a presença do aluno.");
    const alunoAtual = dadosPresencas.alunos.find(item => item.id === aluno.id);
    if (alunoAtual) {
      alunoAtual.presenca_status = resultado.presenca.status;
      alunoAtual.presencas_ano = resultado.presenca.presencas_ano;
      alunoAtual.faltas_ano = resultado.presenca.faltas_ano;
    }
  } catch (erro) {
    if (erroConfirmacao) {
      erroConfirmacao.textContent = erro.message;
      erroConfirmacao.hidden = false;
    } else {
      console.error(erro.message);
    }
  } finally {
    alunoConfirmando = null;
    desenharPresencas();
  }
}

// Consulta a API para as turmas autorizadas e apresenta erros na própria tela.
async function carregarPresencas() {
  try {
    const query = turmaSelecionada ? `?turma=${encodeURIComponent(turmaSelecionada)}` : "";
    const resposta = await fetch(`/api/professor/presencas${query}`);
    const dados = await lerRespostaJson(resposta);
    if (!resposta.ok) throw new Error(dados.msg || "Não foi possível carregar as presenças.");
    dadosPresencas = dados;
    if (erroPresencas) erroPresencas.hidden = true;
    desenharPresencas();
  } catch (erro) {
    if (erroPresencas) {
      erroPresencas.textContent = erro.message;
      erroPresencas.hidden = false;
    } else {
      console.error(erro.message);
    }
  }
}

// Mantém o painel docente atualizado sem exigir recarga manual.
carregarPresencas();
window.setInterval(carregarPresencas, 10000);
