
const tituloDesafio = document.querySelector("#titulo-desafio");
const contextoDesafio = document.querySelector("#contexto-desafio");
const progresso = document.querySelector("#progresso");
const enunciado = document.querySelector("#enunciado");
const alternativas = document.querySelector("#alternativas");
const feedback = document.querySelector("#feedback");
const confirmar = document.querySelector("#confirmar");
const proxima = document.querySelector("#proxima");

const parametros = new URLSearchParams(window.location.search);
const desafioId = parametros.get("desafio");
const ano = parametros.get("ano");
const disciplina = parametros.get("disciplina");
const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "login.html";
}

let questoes = [];
let indiceAtual = 0;
let respostaSelecionada = null;
let tentativaId = null;


async function iniciarTentativa() {
    const resposta = await fetch(
        `/api/desafios/${desafioId}/iniciar`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(
            dados.mensagem || "Não foi possível iniciar a tentativa."
        );
    }

    tentativaId = dados.tentativaId;
}

// Finalizar tentativa no banco de dados
async function finalizarTentativa() {
    const resposta = await fetch(
        `/api/tentativas/${tentativaId}/finalizar`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(
            dados.mensagem || "Não foi possível finalizar o desafio."
        );
    }

    return dados;
}


// Carregar os dados do desafio
async function carregarDesafio() {
    try {
        const resposta = await fetch(
            `/api/desafios?ano=${ano}&disciplina=${disciplina}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (!resposta.ok) {
            throw new Error("Erro ao carregar o desafio.");
        }

        const desafios = await resposta.json();

        const desafio = desafios.find(
            item => String(item.id) === desafioId
        );

        if (!desafio) {
            throw new Error("Desafio não encontrado.");
        }

        tituloDesafio.textContent = desafio.titulo;
        contextoDesafio.textContent = desafio.contexto;

        await iniciarTentativa();

        await carregarQuestoes();

    } catch (erro) {
        console.error(erro);
        tituloDesafio.textContent = "Não foi possível carregar o desafio.";
    }
}

// Carregar as questões
async function carregarQuestoes() {
    try {
        const resposta = await fetch(
            `/api/desafios/${desafioId}/questoes`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (!resposta.ok) {
            throw new Error("Erro ao carregar questões.");
        }

        questoes = await resposta.json();

        if (questoes.length === 0) {
            enunciado.textContent = "Este desafio ainda não possui questões.";
            return;
        }

        mostrarQuestao();

    } catch (erro) {
        console.error(erro);
        enunciado.textContent = "Não foi possível carregar as questões.";
    }
}

// Exibir a questão atual
function mostrarQuestao() {
    respostaSelecionada = null;
    const questao = questoes[indiceAtual];

    confirmar.disabled = false;
    feedback.textContent = "";
    feedback.classList.remove(
    "feedback-correto",
    "feedback-incorreto",
    "feedback-aviso"
    );
    alternativas.innerHTML = "";

    progresso.textContent =
        `Questão ${indiceAtual + 1} de ${questoes.length}`;

    enunciado.textContent = questao.enunciado;

    questao.alternativas.forEach((alternativa) => {
        const label = document.createElement("label");
        const radio = document.createElement("input");

        radio.type = "radio";
        radio.name = "resposta";
        radio.value = alternativa.id;

        radio.addEventListener("change", () => {
            respostaSelecionada = alternativa.id;
        });

        label.appendChild(radio);
        label.appendChild(
            document.createTextNode(" " + alternativa.texto)
        );

        alternativas.appendChild(label);
        alternativas.appendChild(document.createElement("br"));
    });

    confirmar.hidden = false;
    proxima.hidden = true;
}

// Confirmar seleção

// Confirmar e corrigir resposta
confirmar.addEventListener("click", async () => {
    if (!respostaSelecionada) {
        feedback.textContent = "Selecione uma alternativa.";
        return;
    }

    try {
        confirmar.disabled = true;
        feedback.textContent = "Corrigindo resposta...";

        const resposta = await fetch(
            `/api/questoes/${questoes[indiceAtual].id}/responder`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    resposta: respostaSelecionada,
                    tentativaId: tentativaId
                })
            }
        );

        if (!resposta.ok) {
            throw new Error("Não foi possível corrigir a resposta.");
        }

        const resultado = await resposta.json();

        feedback.textContent =
            `${resultado.mensagem} ${resultado.explicacao} Pontos: ${resultado.pontos}`;

        feedback.classList.remove(
            "feedback-correto",
            "feedback-incorreto",
            "feedback-aviso"
        );

        feedback.classList.add(
            resultado.correta ? "feedback-correto" : "feedback-incorreto"
        );

        // Impedir alteração da resposta após a correção
        document.querySelectorAll('input[name="resposta"]')
            .forEach((radio) => {
                radio.disabled = true;
            });

        confirmar.hidden = true;

        if (indiceAtual < questoes.length - 1) {
            proxima.textContent = "Próxima questão";
        } else {
            proxima.textContent = "Finalizar desafio";
        }

        proxima.hidden = false;

    } catch (erro) {
        console.error(erro);
        feedback.textContent = "Erro ao corrigir sua resposta.";
        confirmar.disabled = false;
    }
});


// Avançar ou finalizar o desafio
proxima.addEventListener("click", async () => {
    if (indiceAtual < questoes.length - 1) {
        indiceAtual++;
        proxima.textContent = "Próxima questão";
        mostrarQuestao();
    } else {
        try {
            proxima.disabled = true;
            proxima.textContent = "Finalizando...";

            const resultado = await finalizarTentativa();

           enunciado.textContent =
                "🏆 Você chegou ao final do desafio!";

            document.querySelector("#area-quiz")
                .classList.add("quiz-concluido");

            alternativas.innerHTML = "";
            progresso.textContent = "Desafio concluído";

            feedback.textContent =
                `Você conquistou ${resultado.pontosObtidos} de ${resultado.pontuacao} pontos!`;

            confirmar.hidden = true;
            proxima.hidden = true;

        } catch (erro) {
            console.error(erro);
            feedback.textContent = erro.message;
            proxima.disabled = false;
            proxima.textContent = "Tentar finalizar novamente";
        }
    }
});

// Inicializar
if (desafioId && ano && disciplina) {
    carregarDesafio();
} else {
    tituloDesafio.textContent = "Informações do desafio não encontradas.";
}
