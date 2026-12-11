
const listaDesafios = document.querySelector("#lista-desafios");
const tituloPagina = document.querySelector("#titulo-pagina");
const informacaoPagina = document.querySelector("#informacao-pagina");

// Recuperar ano e disciplina enviados pela página inicial
const parametros = new URLSearchParams(window.location.search);

const ano = parametros.get("ano");
const disciplina = parametros.get("disciplina");

// Retornar ícone para o cartão de desafio
function obterIconeDesafio() {
    return "🧩";
}

// Carregar os desafios da API
async function carregarDesafios() {
    try {
         const token = localStorage.getItem("token");

        if (!token) {
            window.location.href = "login.html";
            return;
        }

        if (!ano || !disciplina) {
            listaDesafios.textContent =
                "Selecione um ano escolar e uma disciplina.";
            return;
        }

        const resposta = await fetch(
            `/api/desafios?ano=${ano}&disciplina=${disciplina}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (!resposta.ok) {
            throw new Error("Erro ao buscar desafios.");
        }

        const desafios = await resposta.json();

        if (desafios.length === 0) {
            listaDesafios.textContent =
                "Ainda não existem desafios disponíveis para esta seleção.";
            return;
        }

        tituloPagina.textContent = "Desafios disponíveis";

        informacaoPagina.textContent =
            `${desafios[0].ano_escolar} - ${desafios[0].disciplina}`;

        listaDesafios.innerHTML = "";

        desafios.forEach((desafio) => {
            const card = document.createElement("article");
            card.classList.add("card");

            const icone = document.createElement("span");
            icone.classList.add("icone-desafio");
            icone.textContent = obterIconeDesafio();

            const titulo = document.createElement("h3");
            titulo.textContent = desafio.titulo;

            const contexto = document.createElement("p");
            contexto.textContent = desafio.contexto;

            const botao = document.createElement("button");
            botao.type = "button";
            botao.classList.add("botao");
            botao.textContent = "Começar desafio";

            botao.addEventListener("click", () => {
                window.location.href =
                    `quiz.html?desafio=${desafio.id}&ano=${ano}&disciplina=${disciplina}`;
            });

            card.appendChild(icone);
            card.appendChild(titulo);
            card.appendChild(contexto);
            card.appendChild(botao);

            listaDesafios.appendChild(card);
        });

    } catch (erro) {
        console.error(erro);

        listaDesafios.textContent =
            "Não foi possível carregar os desafios.";
    }
}

// Inicializar página
carregarDesafios();
