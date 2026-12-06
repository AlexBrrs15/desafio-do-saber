
const token = localStorage.getItem("token");

const listaPendentes = document.querySelector("#lista-pendentes");
const listaAprovados = document.querySelector("#lista-aprovados");
const listaRejeitados = document.querySelector("#lista-rejeitados");

if (!token) {
    window.location.href = "login.html";
}

function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}

// Criar cartão de cada desafio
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

            ${desafio.status === "pendente" ? `
                <button
                    type="button"
                    class="btn-aprovar"
                    data-id="${Number(desafio.id)}">
                    Aprovar
                </button>

                <button
                    type="button"
                    class="btn-rejeitar"
                    data-id="${Number(desafio.id)}">
                    Rejeitar
                </button>
            ` : ""}
        </article>
    `;
}

// Carregar e organizar os desafios
async function carregarDesafios() {
    try {
        const resposta = await fetch("/api/admin/desafios", {
            headers: {
                Authorization: "Bearer " + token
            }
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

        const pendentes = desafios.filter(
            desafio => desafio.status === "pendente"
        );

        const aprovados = desafios.filter(
            desafio => desafio.status === "aprovado"
        );

        const rejeitados = desafios.filter(
            desafio => desafio.status === "rejeitado"
        );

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

// Configurar botões administrativos
function configurarBotoes() {
    document.querySelectorAll(".btn-aprovar").forEach(botao => {
        botao.addEventListener("click", () => {
            atualizarStatus(botao.dataset.id, "aprovado");
        });
    });

    document.querySelectorAll(".btn-rejeitar").forEach(botao => {
        botao.addEventListener("click", () => {
            atualizarStatus(botao.dataset.id, "rejeitado");
        });
    });
}

// Alterar status
async function atualizarStatus(id, status) {
    if (!confirm(`Deseja realmente ${status} este desafio?`)) {
        return;
    }

    try {
        const resposta = await fetch(
            `/api/admin/desafios/${id}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + token
                },
                body: JSON.stringify({ status })
            }
        );

        const dados = await resposta.json();

        if (!resposta.ok) {
            alert(dados.mensagem || "Não foi possível atualizar.");
            return;
        }

        alert(dados.mensagem);

        await carregarDesafios();

    } catch (erro) {
        console.error(erro);
        alert("Erro ao atualizar o desafio.");
    }
}

carregarDesafios();
