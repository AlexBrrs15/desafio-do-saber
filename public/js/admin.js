
const token = localStorage.getItem("token");

const listaPendentes = document.querySelector("#lista-pendentes");
const listaAprovados = document.querySelector("#lista-aprovados");
const listaRejeitados = document.querySelector("#lista-rejeitados");

const botaoSair = document.querySelector("#botao-sair");

// Formulário de desafios
const formDesafio = document.querySelector("#form-desafio");
const desafioId = document.querySelector("#desafio-id");
const tituloDesafio = document.querySelector("#titulo-desafio");
const contextoDesafio = document.querySelector("#contexto-desafio");
const anoEscolar = document.querySelector("#ano-escolar");
const disciplina = document.querySelector("#disciplina");
const mensagemDesafio = document.querySelector("#mensagem-desafio");
const botaoSalvarDesafio = document.querySelector("#botao-salvar-desafio");
const cancelarEdicaoDesafio = document.querySelector("#cancelar-edicao-desafio");

// Formulário de questões
const secaoQuestoes = document.querySelector("#secao-questoes");
const formQuestao = document.querySelector("#form-questao");
const questaoId = document.querySelector("#questao-id");
const enunciadoQuestao = document.querySelector("#enunciado-questao");
const respostaCorreta = document.querySelector("#resposta-correta");
const explicacaoQuestao = document.querySelector("#explicacao-questao");
const ordemQuestao = document.querySelector("#ordem-questao");
const listaQuestoes = document.querySelector("#lista-questoes");
const mensagemQuestao = document.querySelector("#mensagem-questao");
const botaoSalvarQuestao = document.querySelector("#botao-salvar-questao");
const cancelarEdicaoQuestao = document.querySelector("#cancelar-edicao-questao");
const botaoFinalizarQuestoes = document.querySelector("#botao-finalizar-questoes");

let desafioSelecionado = null;

if (!token) {
    window.location.href = "login.html";
}

botaoSair.addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("perfil");
    window.location.href = "login.html";
});

// Escapar caracteres HTML
function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}

// Cabeçalho de autenticação
function cabecalhoAutenticado() {
    return {
        Authorization: "Bearer " + token
    };
}

// Carregar anos escolares e disciplinas
async function carregarOpcoes() {
    try {
        const [respostaAnos, respostaDisciplinas] = await Promise.all([
            fetch("/api/anos-escolares"),
            fetch("/api/disciplinas")
        ]);

        if (!respostaAnos.ok || !respostaDisciplinas.ok) {
            throw new Error("Erro ao carregar opções.");
        }

        const anos = await respostaAnos.json();
        const disciplinas = await respostaDisciplinas.json();

        anoEscolar.innerHTML =
            '<option value="">Selecione o ano escolar</option>';

        disciplina.innerHTML =
            '<option value="">Selecione a disciplina</option>';

        anos.forEach(ano => {
            const opcao = document.createElement("option");
            opcao.value = ano.id;
            opcao.textContent = ano.nome;
            anoEscolar.appendChild(opcao);
        });

        disciplinas.forEach(item => {
            const opcao = document.createElement("option");
            opcao.value = item.id;
            opcao.textContent = item.nome;
            disciplina.appendChild(opcao);
        });

    } catch (erro) {
        console.error(erro);
        mensagemDesafio.textContent =
            "Não foi possível carregar anos e disciplinas.";
    }
}

// Criar cartão de desafio
function criarCartao(desafio) {
    return `
        <article class="card-desafio">
            <h3>${escaparHTML(desafio.titulo)}</h3>

            <p>${escaparHTML(desafio.contexto)}</p>

            <p><strong>Ano:</strong>
                ${escaparHTML(desafio.ano_escolar)}
            </p>

            <p><strong>Disciplina:</strong>
                ${escaparHTML(desafio.disciplina)}
            </p>

            <p><strong>Status:</strong>
                ${escaparHTML(desafio.status)}
            </p>

            <button type="button"
                class="btn-editar-desafio"
                data-id="${Number(desafio.id)}">
                Editar
            </button>

            <button type="button"
                class="btn-gerenciar-questoes"
                data-id="${Number(desafio.id)}"
                data-titulo="${escaparHTML(desafio.titulo)}">
                Gerenciar questões
            </button>

            <button type="button"
                class="btn-excluir-desafio"
                data-id="${Number(desafio.id)}">
                Excluir
            </button>

            ${desafio.status === "pendente" ? `
                <button type="button"
                    class="btn-aprovar"
                    data-id="${Number(desafio.id)}">
                    Aprovar
                </button>

                <button type="button"
                    class="btn-rejeitar"
                    data-id="${Number(desafio.id)}">
                    Rejeitar
                </button>
            ` : ""}
        </article>
    `;
}

// Carregar desafios
async function carregarDesafios() {
    try {
        const resposta = await fetch("/api/admin/desafios", {
            headers: cabecalhoAutenticado()
        });

        if (resposta.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "login.html";
            return;
        }

        if (resposta.status === 403) {
            listaPendentes.textContent =
                "Acesso permitido somente para administradores.";
            return;
        }

        if (!resposta.ok) {
            throw new Error("Erro ao consultar desafios.");
        }

        const desafios = await resposta.json();

        const pendentes = desafios.filter(d => d.status === "pendente");
        const aprovados = desafios.filter(d => d.status === "aprovado");
        const rejeitados = desafios.filter(d => d.status === "rejeitado");

        listaPendentes.innerHTML = pendentes.length
            ? pendentes.map(criarCartao).join("")
            : "<p>Nenhum desafio pendente.</p>";

        listaAprovados.innerHTML = aprovados.length
            ? aprovados.map(criarCartao).join("")
            : "<p>Nenhum desafio aprovado.</p>";

        listaRejeitados.innerHTML = rejeitados.length
            ? rejeitados.map(criarCartao).join("")
            : "<p>Nenhum desafio rejeitado.</p>";

        configurarBotoes();

    } catch (erro) {
        console.error(erro);
        listaPendentes.textContent =
            "Não foi possível carregar os desafios.";
    }
}

// Configurar botões dos desafios
function configurarBotoes() {
    document.querySelectorAll(".btn-aprovar").forEach(botao => {
        botao.addEventListener("click", () =>
            atualizarStatus(botao.dataset.id, "aprovado")
        );
    });

    document.querySelectorAll(".btn-rejeitar").forEach(botao => {
        botao.addEventListener("click", () =>
            atualizarStatus(botao.dataset.id, "rejeitado")
        );
    });

    document.querySelectorAll(".btn-editar-desafio").forEach(botao => {
        botao.addEventListener("click", () =>
            prepararEdicaoDesafio(botao.dataset.id)
        );
    });

    document.querySelectorAll(".btn-gerenciar-questoes").forEach(botao => {
        botao.addEventListener("click", () =>
            carregarQuestoes(
                botao.dataset.id,
                botao.dataset.titulo
            )
        );
    });

    document.querySelectorAll(".btn-excluir-desafio").forEach(botao => {
        botao.addEventListener("click", () =>
            excluirDesafio(botao.dataset.id)
        );
    });
}

// Cadastrar ou editar desafio
formDesafio.addEventListener("submit", async evento => {
    evento.preventDefault();

    const dados = {
        titulo: tituloDesafio.value.trim(),
        contexto: contextoDesafio.value.trim(),
        ano_escolar_id: Number(anoEscolar.value),
        disciplina_id: Number(disciplina.value)
    };

    const editando = Boolean(desafioId.value);

    const url = editando
        ? `/api/admin/desafios/${desafioId.value}`
        : "/api/admin/desafios";

    try {
        const resposta = await fetch(url, {
            method: editando ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json",
                ...cabecalhoAutenticado()
            },
            body: JSON.stringify(dados)
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || "Erro ao salvar desafio.");
        }

        mensagemDesafio.textContent =
            resultado.mensagem || "Desafio salvo com sucesso!";

        limparFormularioDesafio();
        await carregarDesafios();

    } catch (erro) {
        mensagemDesafio.textContent = erro.message;
    }
});

// Preparar edição do desafio
async function prepararEdicaoDesafio(id) {
    try {
        const resposta = await fetch("/api/admin/desafios", {
            headers: cabecalhoAutenticado()
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar o desafio.");
        }

        const desafios = await resposta.json();
        const desafio = desafios.find(item => item.id === Number(id));

        if (!desafio) {
            throw new Error("Desafio não encontrado.");
        }

        desafioId.value = desafio.id;
        tituloDesafio.value = desafio.titulo;
        contextoDesafio.value = desafio.contexto;
        anoEscolar.value = desafio.ano_escolar_id;
        disciplina.value = desafio.disciplina_id;

        document.querySelector("#titulo-form-desafio").textContent =
            "Editar desafio";

        botaoSalvarDesafio.textContent = "Salvar alterações";
        cancelarEdicaoDesafio.hidden = false;

        formDesafio.scrollIntoView({ behavior: "smooth" });

    } catch (erro) {
        alert(erro.message);
    }
}

// Limpar formulário de desafio
function limparFormularioDesafio() {
    formDesafio.reset();
    desafioId.value = "";

    document.querySelector("#titulo-form-desafio").textContent =
        "Cadastrar desafio";

    botaoSalvarDesafio.textContent = "Cadastrar desafio";
    cancelarEdicaoDesafio.hidden = true;
}

cancelarEdicaoDesafio.addEventListener("click", () => {
    limparFormularioDesafio();
    mensagemDesafio.textContent = "";
});

// Excluir desafio
async function excluirDesafio(id) {
    if (!confirm("Deseja realmente excluir este desafio?")) return;

    try {
        const resposta = await fetch(`/api/admin/desafios/${id}`, {
            method: "DELETE",
            headers: cabecalhoAutenticado()
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || "Erro ao excluir.");
        }

        alert(resultado.mensagem || "Desafio excluído.");
        await carregarDesafios();

    } catch (erro) {
        alert(erro.message);
    }
}

// Aprovar ou rejeitar desafio
async function atualizarStatus(id, status) {
    if (!confirm(`Deseja realmente ${status} este desafio?`)) return;

    try {
        const resposta = await fetch(
            `/api/admin/desafios/${id}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    ...cabecalhoAutenticado()
                },
                body: JSON.stringify({ status })
            }
        );

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || "Erro ao atualizar.");
        }

        alert(resultado.mensagem || "Status atualizado.");
        await carregarDesafios();

    } catch (erro) {
        alert(erro.message);
    }
}

// Carregar questões de um desafio
async function carregarQuestoes(id, titulo) {
    desafioSelecionado = id;

    secaoQuestoes.hidden = false;

    document.querySelector("#titulo-gerenciar-questoes").textContent =
        `Questões: ${titulo}`;

    limparFormularioQuestao();

    listaQuestoes.innerHTML = "<p>Carregando questões...</p>";

    secaoQuestoes.scrollIntoView({ behavior: "smooth" });

    try {
        const resposta = await fetch(
            `/api/admin/desafios/${id}/questoes`,
            {
                headers: cabecalhoAutenticado()
            }
        );

        if (!resposta.ok) {
            throw new Error("Não foi possível carregar as questões.");
        }

        const questoes = await resposta.json();

        if (!questoes.length) {
            listaQuestoes.innerHTML =
                "<p>Este desafio ainda não possui questões.</p>";
            return;
        }

        listaQuestoes.innerHTML = questoes.map(criarCartaoQuestao).join("");

        configurarBotoesQuestoes();

    } catch (erro) {
        listaQuestoes.textContent = erro.message;
    }
}

// Criar cartão de questão
function criarCartaoQuestao(questao) {
    const alternativas = Array.isArray(questao.alternativas)
        ? questao.alternativas
        : [];

    return `
        <article class="card-desafio">
            <h4>Questão ${Number(questao.ordem)}</h4>

            <p>${escaparHTML(questao.enunciado)}</p>

            ${alternativas.map(alternativa => `
                <p>
                    <strong>${escaparHTML(alternativa.id)}:</strong>
                    ${escaparHTML(alternativa.texto)}
                </p>
            `).join("")}

            <p>
                <strong>Resposta correta:</strong>
                ${escaparHTML(questao.resposta_correta)}
            </p>

            <p>
                <strong>Explicação:</strong>
                ${escaparHTML(questao.explicacao || "Não informada")}
            </p>

            <button type="button"
                class="btn-editar-questao"
                data-id="${Number(questao.id)}">
                Editar questão
            </button>

            <button type="button"
                class="btn-excluir-questao"
                data-id="${Number(questao.id)}">
                Excluir questão
            </button>
        </article>
    `;
}

// Configurar botões de questões
function configurarBotoesQuestoes() {
    document.querySelectorAll(".btn-editar-questao").forEach(botao => {
        botao.addEventListener("click", () =>
            prepararEdicaoQuestao(botao.dataset.id)
        );
    });

    document.querySelectorAll(".btn-excluir-questao").forEach(botao => {
        botao.addEventListener("click", () =>
            excluirQuestao(botao.dataset.id)
        );
    });
}

// Cadastrar ou editar questão
formQuestao.addEventListener("submit", async evento => {
    evento.preventDefault();

    if (!desafioSelecionado) {
        mensagemQuestao.textContent =
            "Selecione um desafio primeiro.";
        return;
    }

    const alternativas = ["A", "B", "C", "D"].map(letra => ({
        id: letra,
        texto: document.querySelector(`#alternativa-${letra.toLowerCase()}`).value.trim()
    }));

    const dados = {
        enunciado: enunciadoQuestao.value.trim(),
        alternativas,
        resposta_correta: respostaCorreta.value,
        explicacao: explicacaoQuestao.value.trim(),
        ordem: Number(ordemQuestao.value)
    };

    const editando = Boolean(questaoId.value);

    const url = editando
        ? `/api/admin/questoes/${questaoId.value}`
        : `/api/admin/desafios/${desafioSelecionado}/questoes`;

    try {
        const resposta = await fetch(url, {
            method: editando ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json",
                ...cabecalhoAutenticado()
            },
            body: JSON.stringify(dados)
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || "Erro ao salvar questão.");
        }

        mensagemQuestao.textContent =
            resultado.mensagem || "Questão salva com sucesso!";

        await carregarQuestoes(
            desafioSelecionado,
            document.querySelector("#titulo-gerenciar-questoes").textContent
        );

    } catch (erro) {
        mensagemQuestao.textContent = erro.message;
    }
});

// Preparar edição da questão
async function prepararEdicaoQuestao(id) {
    try {
        const resposta = await fetch(
            `/api/admin/desafios/${desafioSelecionado}/questoes`,
            {
                headers: cabecalhoAutenticado()
            }
        );

        if (!resposta.ok) {
            throw new Error("Erro ao consultar questões.");
        }

        const questoes = await resposta.json();
        const questao = questoes.find(item => item.id === Number(id));

        if (!questao) {
            throw new Error("Questão não encontrada.");
        }

        questaoId.value = questao.id;
        enunciadoQuestao.value = questao.enunciado;
        respostaCorreta.value = questao.resposta_correta;
        explicacaoQuestao.value = questao.explicacao || "";
        ordemQuestao.value = questao.ordem;

        const alternativas = Array.isArray(questao.alternativas)
            ? questao.alternativas
            : [];

        alternativas.forEach(alternativa => {
            const campo = document.querySelector(
                `#alternativa-${alternativa.id.toLowerCase()}`
            );

            if (campo) {
                campo.value = alternativa.texto;
            }
        });

        document.querySelector("#titulo-form-questao").textContent =
            "Editar questão";

        botaoSalvarQuestao.textContent = "Salvar alterações";
        cancelarEdicaoQuestao.hidden = false;

        formQuestao.scrollIntoView({ behavior: "smooth" });

    } catch (erro) {
        alert(erro.message);
    }
}

// Limpar formulário de questão
function limparFormularioQuestao() {
    formQuestao.reset();
    questaoId.value = "";
    ordemQuestao.value = 1;

    document.querySelector("#titulo-form-questao").textContent =
        "Cadastrar questão";

    botaoSalvarQuestao.textContent = "Cadastrar questão";
    cancelarEdicaoQuestao.hidden = true;
}

cancelarEdicaoQuestao.addEventListener("click", () => {
    limparFormularioQuestao();
    mensagemQuestao.textContent = "";
});

// Finalizar inclusão de questões
botaoFinalizarQuestoes.addEventListener("click", () => {

    limparFormularioQuestao();

    mensagemQuestao.textContent = "";

    secaoQuestoes.hidden = true;

    desafioSelecionado = null;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});

// Excluir questão
async function excluirQuestao(id) {
    if (!confirm("Deseja realmente excluir esta questão?")) return;

    try {
        const resposta = await fetch(`/api/admin/questoes/${id}`, {
            method: "DELETE",
            headers: cabecalhoAutenticado()
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || "Erro ao excluir questão.");
        }

        alert(resultado.mensagem || "Questão excluída.");

        await carregarQuestoes(
            desafioSelecionado,
            document.querySelector("#titulo-gerenciar-questoes").textContent
        );

    } catch (erro) {
        alert(erro.message);
    }
}

// Inicialização
async function iniciarPainel() {
    await carregarOpcoes();
    await carregarDesafios();
}

iniciarPainel();
