
const listaHistorico = document.querySelector("#lista-historico");
const totalPontos = document.querySelector("#total-pontos");
const nivelAtual = document.querySelector("#nivel-atual");

async function carregarHistorico() {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    try {
        // Buscar histórico de desafios
        const resposta = await fetch("/api/meu-historico", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível carregar o histórico.");
        }

        const historico = await resposta.json();

        listaHistorico.innerHTML = "";

        if (historico.length === 0) {
            listaHistorico.textContent = "Nenhum desafio realizado ainda.";
        } else {
            historico.forEach(item => {
                const card = document.createElement("article");
                card.classList.add("card-historico");

                const titulo = document.createElement("h4");
                titulo.textContent = item.desafio;

                const disciplina = document.createElement("p");
                disciplina.textContent = `Disciplina: ${item.disciplina}`;

                const ano = document.createElement("p");
                ano.textContent = `Ano escolar: ${item.ano_escolar}`;

                const pontos = document.createElement("p");
                pontos.textContent =
                    `⭐ Pontuação: ${item.pontos_obtidos} de ${item.pontuacao}`;

                const situacao = document.createElement("p");
                situacao.textContent = item.situacao === "Concluído"
                    ? "✅ Concluído"
                    : "⏳ Em andamento";

                situacao.classList.add(
                    item.situacao === "Concluído"
                        ? "status-concluido"
                        : "status-andamento"
                );

                card.append(
                    titulo,
                    disciplina,
                    ano,
                    pontos,
                    situacao
                );

                listaHistorico.appendChild(card);
            });
        }

        // Buscar pontuação e nível do estudante
        const respostaProgresso = await fetch("/api/meu-progresso", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!respostaProgresso.ok) {
            throw new Error("Não foi possível carregar o progresso.");
        }

        const progresso = await respostaProgresso.json();

        totalPontos.textContent =
            `Total de pontos: ${progresso.pontos_totais}`;

        nivelAtual.textContent =
            `Nível atual: ${progresso.nivel}`;

    } catch (erro) {
        console.error(erro);
        listaHistorico.textContent = erro.message;
    }
}

carregarHistorico();
