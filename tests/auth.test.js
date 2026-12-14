
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";

// Simula o banco de dados
vi.mock("../src/config/database.js", () => ({
    default: {
        query: vi.fn()
    }
}));

import app from "../app.js";
import pool from "../src/config/database.js";

process.env.JWT_SECRET = "chave-de-teste-desafio-saber";

beforeEach(() => {
    vi.clearAllMocks();
});

describe("Testes de autenticação - Desafio do Saber", () => {

    it("deve rejeitar cadastro com campos vazios", async () => {
        const resposta = await request(app)
            .post("/api/auth/cadastro")
            .send({});

        expect(resposta.status).toBe(400);
        expect(resposta.body.mensagem).toBe("Preencha todos os campos.");
    });

    it("deve rejeitar senha com menos de 8 caracteres", async () => {
        const resposta = await request(app)
            .post("/api/auth/cadastro")
            .send({
                nome: "Estudante Teste",
                email: "teste@email.com",
                senha: "123"
            });

        expect(resposta.status).toBe(400);
        expect(resposta.body.mensagem).toBe(
            "A senha deve ter pelo menos 8 caracteres."
        );
    });

    it("deve rejeitar e-mail já cadastrado", async () => {
        pool.query.mockResolvedValueOnce({
            rows: [{ id: 1 }]
        });

        const resposta = await request(app)
            .post("/api/auth/cadastro")
            .send({
                nome: "Estudante Teste",
                email: "teste@email.com",
                senha: "senha123"
            });

        expect(resposta.status).toBe(409);
        expect(resposta.body.mensagem).toBe(
            "Este e-mail já está cadastrado."
        );
    });

    it("deve rejeitar login com e-mail inexistente", async () => {
        pool.query.mockResolvedValueOnce({
            rows: []
        });

        const resposta = await request(app)
            .post("/api/auth/login")
            .send({
                email: "inexistente@email.com",
                senha: "senha123"
            });

        expect(resposta.status).toBe(401);
        expect(resposta.body.mensagem).toBe(
            "E-mail ou senha incorretos."
        );
    });

    it("deve rejeitar login com senha incorreta", async () => {
        const senhaHash = await bcrypt.hash("senhaCorreta123", 10);

        pool.query.mockResolvedValueOnce({
            rows: [{
                id: 1,
                nome: "Estudante Teste",
                email: "teste@email.com",
                senha_hash: senhaHash,
                perfil: "estudante"
            }]
        });

        const resposta = await request(app)
            .post("/api/auth/login")
            .send({
                email: "teste@email.com",
                senha: "senhaErrada123"
            });

        expect(resposta.status).toBe(401);
        expect(resposta.body.mensagem).toBe(
            "E-mail ou senha incorretos."
        );
    });


    it("deve cadastrar um estudante com dados válidos", async () => {
        pool.query
            .mockResolvedValueOnce({
                rows: []
            })
            .mockResolvedValueOnce({
                rows: [{
                    id: 2,
                    nome: "Estudante Teste",
                    email: "novo@email.com",
                    perfil: "estudante"
                }]
            });

        const resposta = await request(app)
            .post("/api/auth/cadastro")
            .send({
                nome: "Estudante Teste",
                email: "novo@email.com",
                senha: "senha12345"
            });

        expect(resposta.status).toBe(201);
        expect(resposta.body.mensagem).toBe(
            "Cadastro realizado com sucesso!"
        );
        expect(resposta.body.usuario.perfil).toBe("estudante");
    });

    it("deve realizar login com credenciais válidas", async () => {
        const senhaHash = await bcrypt.hash("senha12345", 10);

        pool.query.mockResolvedValueOnce({
            rows: [{
                id: 2,
                nome: "Estudante Teste",
                email: "novo@email.com",
                senha_hash: senhaHash,
                perfil: "estudante"
            }]
        });

        const resposta = await request(app)
            .post("/api/auth/login")
            .send({
                email: "novo@email.com",
                senha: "senha12345"
            });

        expect(resposta.status).toBe(200);
        expect(resposta.body.mensagem).toBe(
            "Login realizado com sucesso!"
        );
        expect(resposta.body.token).toBeDefined();
        expect(resposta.body.usuario.email).toBe("novo@email.com");
        expect(resposta.body.usuario.perfil).toBe("estudante");
    });


});
