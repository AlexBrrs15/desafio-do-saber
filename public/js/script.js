
const selecaoAno = document.querySelector("#ano-escolar");
const areaDisciplinas = document.querySelector("#area-disciplinas");
const gradeDisciplinas = document.querySelector("#grade-disciplinas");

// Carregar anos escolares do banco de dados
async function carregarAnosEscolares() {
    try {
        const resposta = await fetch("/api/anos-escolares");

        if (!resposta.ok) {
            throw new Error("Erro ao buscar anos escolares.");
        }

        const anos = await resposta.json();

        anos.forEach((ano) => {
            const opcao = document.createElement("option");

            opcao.value = ano.id;
            opcao.textContent = ano.nome;

            selecaoAno.appendChild(opcao);
        });

    } catch (erro) {
        console.error(erro);
        selecaoAno.innerHTML =
            '<option value="">Erro ao carregar os anos escolares</option>';
    }
}

// Identificar ícone de cada disciplina
function obterIconeDisciplina(nome) {
    const disciplina = nome.toLowerCase();

    if (disciplina.includes("matemática")) return "🧮";
    if (disciplina.includes("português")) return "📚";
    if (disciplina.includes("língua portuguesa")) return "📚";
    if (disciplina.includes("ciências")) return "🔬";
    if (disciplina.includes("história")) return "🏛️";
    if (disciplina.includes("geografia")) return "🌎";
    if (disciplina.includes("arte")) return "🎨";
    if (disciplina.includes("educação física")) return "⚽";
    if (disciplina.includes("inglês")) return "🌍";

    return "📖";
}

// Carregar disciplinas do banco de dados
async function carregarDisciplinas() {
    try {
        const resposta = await fetch("/api/disciplinas");

        if (!resposta.ok) {
            throw new Error("Erro ao buscar disciplinas.");
        }

        const disciplinas = await resposta.json();

        gradeDisciplinas.innerHTML = "";

        disciplinas.forEach((disciplina) => {
            const card = document.createElement("article");
            card.classList.add("card");

            const icone = document.createElement("span");
            icone.classList.add("icone-disciplina");
            icone.textContent = obterIconeDisciplina(disciplina.nome);

            const titulo = document.createElement("h3");
            titulo.textContent = disciplina.nome;

            const descricao = document.createElement("p");
            descricao.textContent = disciplina.descricao || "";

            const botao = document.createElement("button");
            botao.type = "button";
            botao.classList.add("botao");
            botao.textContent = "Explorar";

            botao.addEventListener("click", () => {
                const anoEscolarId = selecaoAno.value;

                window.location.href =
                    `desafios.html?ano=${anoEscolarId}&disciplina=${disciplina.id}`;
            });

            card.appendChild(icone);
            card.appendChild(titulo);
            card.appendChild(descricao);
            card.appendChild(botao);

            gradeDisciplinas.appendChild(card);
        });

    } catch (erro) {
        console.error(erro);

        gradeDisciplinas.textContent =
            "Não foi possível carregar as disciplinas.";
    }
}

// Mostrar disciplinas após a seleção do ano
selecaoAno.addEventListener("change", () => {
    if (selecaoAno.value) {
        areaDisciplinas.hidden = false;
        carregarDisciplinas();
    } else {
        areaDisciplinas.hidden = true;
    }
});

// Inicializar página
carregarAnosEscolares();

// Exibir link de administração somente para administradores
const linkAdministracao = document.querySelector("#link-administracao");

if (localStorage.getItem("perfil") === "administrador") {
    linkAdministracao.hidden = false;
}

// Encerrar sessão
const botaoSair = document.querySelector("#botao-sair");

botaoSair.addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("perfil");

    window.location.href = "login.html";
});
