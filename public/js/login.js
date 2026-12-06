
const formulario = document.querySelector("#form-login");
const mensagem = document.querySelector("#mensagem");

formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.querySelector("#email").value.trim();
    const senha = document.querySelector("#senha").value;

    try {
        mensagem.textContent = "Verificando acesso...";

        const resposta = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                senha
            })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.mensagem || "E-mail ou senha incorretos.");
        }

        localStorage.setItem("token", dados.token);

        // Salvar o perfil do usuário
        localStorage.setItem("perfil", dados.usuario.perfil);

        mensagem.textContent = "Login realizado com sucesso!";

        window.location.href = "index.html";

    } catch (erro) {
        mensagem.textContent = erro.message;
    }
});
