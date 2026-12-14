
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

vi.mock("../src/config/database.js", () => ({
    default: {
        query: vi.fn()
    }
}));

import app from "../app.js";
import pool from "../src/config/database.js";

process.env.JWT_SECRET = "chave-de-teste-desafio-saber";
const tokenAdministrador = jwt.sign(
    {
        id: 1,
        perfil: "administrador"
    },
    process.env.JWT_SECRET
);

beforeEach(() => {
    vi.clearAllMocks();
});

describe("Testes de acesso administrativo", () => {

    it("deve bloquear acesso sem token", async () => {
        const resposta = await request(app)
            .get("/api/admin/desafios");

        expect(resposta.status).toBe(401);
        expect(resposta.body.mensagem).toBe(
            "Acesso não autorizado. Faça login."
        );
    });

    it("deve bloquear acesso de estudante", async () => {
        const token = jwt.sign(
            { id: 10, perfil: "estudante" },
            process.env.JWT_SECRET
        );

        const resposta = await request(app)
            .get("/api/admin/desafios")
            .set("Authorization", `Bearer ${token}`);

        expect(resposta.status).toBe(403);
        expect(resposta.body.mensagem).toBe(
            "Acesso permitido somente para administradores."
        );
    });

    it("deve permitir acesso de administrador", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query.mockResolvedValueOnce({
            rows: []
        });

        const resposta = await request(app)
            .get("/api/admin/desafios")
            .set("Authorization", `Bearer ${token}`);

        expect(resposta.status).toBe(200);
        expect(resposta.body).toEqual([]);
    });


    it("deve cadastrar um desafio com dados válidos", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query.mockResolvedValueOnce({
            rows: [{
                id: 10,
                titulo: "Desafio da adição",
                contexto: "João tinha 5 carrinhos e ganhou mais 3.",
                ano_escolar_id: 1,
                disciplina_id: 1,
                status: "pendente",
                criado_por: 1
            }]
        });

        const resposta = await request(app)
            .post("/api/admin/desafios")
            .set("Authorization", `Bearer ${token}`)
            .send({
                titulo: "Desafio da adição",
                contexto: "João tinha 5 carrinhos e ganhou mais 3.",
                ano_escolar_id: 1,
                disciplina_id: 1
            });

        expect(resposta.status).toBe(201);
        expect(resposta.body.mensagem).toBe(
            "Desafio cadastrado e enviado para revisão."
        );
        expect(resposta.body.desafio.status).toBe("pendente");
    });

    it("deve consultar a lista de desafios", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query.mockResolvedValueOnce({
            rows: [{
                id: 10,
                titulo: "Desafio da adição",
                contexto: "João tinha 5 carrinhos e ganhou mais 3.",
                status: "pendente",
                ano_escolar: "1º ano",
                disciplina: "Matemática"
            }]
        });

        const resposta = await request(app)
            .get("/api/admin/desafios")
            .set("Authorization", `Bearer ${token}`);

        expect(resposta.status).toBe(200);
        expect(resposta.body).toHaveLength(1);
        expect(resposta.body[0].titulo).toBe("Desafio da adição");
    });
     
    
    it("deve editar um desafio existente", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query.mockResolvedValueOnce({
            rows: [{
                id: 10,
                titulo: "Desafio da subtração",
                contexto: "Maria tinha 8 maçãs e deu 3.",
                ano_escolar_id: 1,
                disciplina_id: 1,
                status: "pendente"
            }]
        });

        const resposta = await request(app)
            .put("/api/admin/desafios/10")
            .set("Authorization", `Bearer ${token}`)
            .send({
                titulo: "Desafio da subtração",
                contexto: "Maria tinha 8 maçãs e deu 3.",
                ano_escolar_id: 1,
                disciplina_id: 1
            });

        expect(resposta.status).toBe(200);
        expect(resposta.body.mensagem).toBe(
            "Desafio atualizado com sucesso."
        );
    });

    it("deve aprovar um desafio", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query.mockResolvedValueOnce({
            rows: [{
                id: 10,
                status: "aprovado"
            }]
        });

        const resposta = await request(app)
            .put("/api/admin/desafios/10/status")
            .set("Authorization", `Bearer ${token}`)
            .send({ status: "aprovado" });

        expect(resposta.status).toBe(200);
        expect(resposta.body.desafio.status).toBe("aprovado");
    });

    it("deve rejeitar um desafio", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query.mockResolvedValueOnce({
            rows: [{
                id: 10,
                status: "rejeitado"
            }]
        });

        const resposta = await request(app)
            .put("/api/admin/desafios/10/status")
            .set("Authorization", `Bearer ${token}`)
            .send({ status: "rejeitado" });

        expect(resposta.status).toBe(200);
        expect(resposta.body.desafio.status).toBe("rejeitado");
    });


    it("deve excluir um desafio sem tentativas registradas", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query
            .mockResolvedValueOnce({
                rows: []
            })
            .mockResolvedValueOnce({
                rows: [{ id: 10 }]
            });

        const resposta = await request(app)
            .delete("/api/admin/desafios/10")
            .set("Authorization", `Bearer ${token}`);

        expect(resposta.status).toBe(200);
        expect(resposta.body.mensagem).toBe(
            "Desafio excluído com sucesso."
        );
    });

    it("deve impedir exclusão de desafio com tentativas registradas", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query.mockResolvedValueOnce({
            rows: [{ id: 5 }]
        });

        const resposta = await request(app)
            .delete("/api/admin/desafios/10")
            .set("Authorization", `Bearer ${token}`);

        expect(resposta.status).toBe(409);
        expect(resposta.body.mensagem).toBe(
            "Este desafio possui tentativas registradas e não pode ser excluído."
        );
    });

    
    it("deve cadastrar uma questão com dados válidos", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query
            .mockResolvedValueOnce({
                rows: [{ id: 10 }]
            })
            .mockResolvedValueOnce({
                rows: [{
                    id: 20,
                    desafio_id: 10,
                    enunciado: "Quanto é 5 + 3?",
                    alternativas: [
                        { id: "A", texto: "6" },
                        { id: "B", texto: "8" },
                        { id: "C", texto: "9" },
                        { id: "D", texto: "10" }
                    ],
                    resposta_correta: "B",
                    explicacao: "5 mais 3 é igual a 8.",
                    ordem: 1
                }]
            });

        const resposta = await request(app)
            .post("/api/admin/desafios/10/questoes")
            .set("Authorization", `Bearer ${token}`)
            .send({
                enunciado: "Quanto é 5 + 3?",
                alternativas: [
                    { id: "A", texto: "6" },
                    { id: "B", texto: "8" },
                    { id: "C", texto: "9" },
                    { id: "D", texto: "10" }
                ],
                resposta_correta: "B",
                explicacao: "5 mais 3 é igual a 8.",
                ordem: 1
            });

        expect(resposta.status).toBe(201);
        expect(resposta.body.mensagem).toBe(
            "Questão cadastrada com sucesso."
        );
        expect(resposta.body.questao.resposta_correta).toBe("B");
    });


    it("deve rejeitar questão com alternativas inválidas", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        const resposta = await request(app)
            .post("/api/admin/desafios/10/questoes")
            .set("Authorization", `Bearer ${token}`)
            .send({
                enunciado: "Quanto é 5 + 3?",
                alternativas: [
                    { id: "A", texto: "6" },
                    { id: "B", texto: "8" },
                    { id: "B", texto: "9" }
                ],
                resposta_correta: "B",
                explicacao: "5 mais 3 é igual a 8.",
                ordem: 1
            });

        expect(resposta.status).toBe(400);
    });


    it("deve consultar as questões de um desafio", async () => {
        pool.query.mockResolvedValueOnce({
            rows: [
                {
                    id: 1,
                    desafio_id: 1,
                    enunciado: "Quanto é 2 + 2?",
                    alternativas: [
                        { id: "a", texto: "3" },
                        { id: "b", texto: "4" }
                    ],
                    resposta_correta: "b",
                    explicacao: "A soma é igual a 4.",
                    ordem: 1
                }
            ]
        });

        const resposta = await request(app)
            .get("/api/admin/desafios/1/questoes")
            .set("Authorization", `Bearer ${tokenAdministrador}`);

        expect(resposta.status).toBe(200);
        expect(resposta.body).toHaveLength(1);
        expect(resposta.body[0].enunciado).toBe("Quanto é 2 + 2?");
    });


    it("deve editar uma questão existente", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query
            .mockResolvedValueOnce({
                rows: [{
                    id: 20,
                    desafio_id: 10
                }]
            })
            .mockResolvedValueOnce({
                rows: []
            })
            .mockResolvedValueOnce({
                rows: [{
                    id: 20,
                    desafio_id: 10,
                    enunciado: "Quanto é 10 + 5?",
                    alternativas: [
                        { id: "A", texto: "10" },
                        { id: "B", texto: "15" },
                        { id: "C", texto: "20" },
                        { id: "D", texto: "25" }
                    ],
                    resposta_correta: "B",
                    explicacao: "10 mais 5 é igual a 15.",
                    ordem: 1
                }]
            });

        const resposta = await request(app)
            .put("/api/admin/questoes/20")
            .set("Authorization", `Bearer ${token}`)
            .send({
                enunciado: "Quanto é 10 + 5?",
                alternativas: [
                    { id: "A", texto: "10" },
                    { id: "B", texto: "15" },
                    { id: "C", texto: "20" },
                    { id: "D", texto: "25" }
                ],
                resposta_correta: "B",
                explicacao: "10 mais 5 é igual a 15.",
                ordem: 1
            });

        expect(resposta.status).toBe(200);
        expect(resposta.body.mensagem).toBe(
            "Questão atualizada com sucesso."
        );
        expect(resposta.body.questao.enunciado).toBe(
            "Quanto é 10 + 5?"
        );
    });


    it("deve impedir edição de questão quando existem tentativas registradas", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query
            .mockResolvedValueOnce({
                rows: [{
                    id: 20,
                    desafio_id: 10
                }]
            })
            .mockResolvedValueOnce({
                rows: [{ id: 5 }]
            });

        const resposta = await request(app)
            .put("/api/admin/questoes/20")
            .set("Authorization", `Bearer ${token}`)
            .send({
                enunciado: "Quanto é 10 + 5?",
                alternativas: [
                    { id: "A", texto: "10" },
                    { id: "B", texto: "15" },
                    { id: "C", texto: "20" },
                    { id: "D", texto: "25" }
                ],
                resposta_correta: "B",
                explicacao: "10 mais 5 é igual a 15.",
                ordem: 1
            });

        expect(resposta.status).toBe(409);
        expect(resposta.body.mensagem).toBe(
            "As questões deste desafio não podem ser alteradas porque já existem tentativas registradas."
        );
    });

    it("deve excluir uma questão existente sem tentativas registradas", async () => {
        const token = jwt.sign(
            { id: 1, perfil: "administrador" },
            process.env.JWT_SECRET
        );

        pool.query
            .mockResolvedValueOnce({
                rows: [{
                    id: 20,
                    desafio_id: 10
                }]
            })
            .mockResolvedValueOnce({
                rows: []
            })
            .mockResolvedValueOnce({
                rows: []
            });

        const resposta = await request(app)
            .delete("/api/admin/questoes/20")
            .set("Authorization", `Bearer ${token}`);

        expect(resposta.status).toBe(200);
        expect(resposta.body.mensagem).toBe(
            "Questão excluída com sucesso."
        );
    });


it("deve impedir exclusão de questão quando existem tentativas registradas", async () => {
    const token = jwt.sign(
        { id: 1, perfil: "administrador" },
        process.env.JWT_SECRET
    );

    pool.query
        .mockResolvedValueOnce({
            rows: [{
                id: 20,
                desafio_id: 10
            }]
        })
        .mockResolvedValueOnce({
            rows: [{ id: 5 }]
        });

    const resposta = await request(app)
        .delete("/api/admin/questoes/20")
        .set("Authorization", `Bearer ${token}`);

    expect(resposta.status).toBe(409);
    expect(resposta.body.mensagem).toBe(
        "Esta questão não pode ser excluída porque o desafio possui tentativas registradas."
    );
});


it("deve retornar erro ao tentar editar uma questão inexistente", async () => {
    const token = jwt.sign(
        { id: 1, perfil: "administrador" },
        process.env.JWT_SECRET
    );

    pool.query.mockResolvedValueOnce({
        rows: []
    });

    const resposta = await request(app)
        .put("/api/admin/questoes/999")
        .set("Authorization", `Bearer ${token}`)
        .send({
            enunciado: "Quanto é 10 + 5?",
            alternativas: [
                { id: "A", texto: "10" },
                { id: "B", texto: "15" }
            ],
            resposta_correta: "B",
            explicacao: "A resposta é 15.",
            ordem: 1
        });

    expect(resposta.status).toBe(404);
    expect(resposta.body.mensagem).toBe(
        "Questão não encontrada."
    );
});

});
