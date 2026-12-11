
import express from "express";
import pool from "../config/database.js";
import autenticar from "../middleware/auth.middleware.js";
import administrador from "../middleware/administrador.middleware.js";

const router = express.Router();

// Todas as rotas deste arquivo exigem autenticação de administrador.
router.use("/admin", autenticar, administrador);

// Validar identificadores numéricos positivos.
function idValido(valor) {
    return Number.isInteger(Number(valor)) && Number(valor) > 0;
}

// Validar alternativas e resposta correta.
function validarAlternativas(alternativas, respostaCorreta) {
    if (!Array.isArray(alternativas) || alternativas.length < 2) {
        return false;
    }

    const ids = alternativas.map(alternativa => alternativa.id);

    const alternativasValidas = alternativas.every(alternativa =>
        alternativa &&
        typeof alternativa.id === "string" &&
        alternativa.id.trim() !== "" &&
        typeof alternativa.texto === "string" &&
        alternativa.texto.trim() !== ""
    );

    return (
        alternativasValidas &&
        new Set(ids).size === ids.length &&
        ids.includes(respostaCorreta)
    );
}

// Consultar todos os desafios.
router.get("/admin/desafios", async (req, res) => {
    try {
        const resultado = await pool.query(
            `SELECT
                d.id,
                d.titulo,
                d.contexto,
                d.status,
                a.nome AS ano_escolar,
                di.nome AS disciplina,
                d.ano_escolar_id,
                d.disciplina_id
             FROM desafios d
             INNER JOIN anos_escolares a
                ON a.id = d.ano_escolar_id
             INNER JOIN disciplinas di
                ON di.id = d.disciplina_id
             ORDER BY d.criado_em DESC`
        );

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar desafios:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível consultar os desafios."
        });
    }
});

// Cadastrar novo desafio.
router.post("/admin/desafios", async (req, res) => {
    try {
        const {
            titulo,
            contexto,
            ano_escolar_id,
            disciplina_id
        } = req.body;

        if (
            typeof titulo !== "string" ||
            !titulo.trim() ||
            typeof contexto !== "string" ||
            !contexto.trim() ||
            !idValido(ano_escolar_id) ||
            !idValido(disciplina_id)
        ) {
            return res.status(400).json({
                mensagem: "Preencha corretamente todos os campos."
            });
        }

        const resultado = await pool.query(
            `INSERT INTO desafios
                (titulo, contexto, ano_escolar_id, disciplina_id, status, criado_por)
             VALUES ($1, $2, $3, $4, 'pendente', $5)
             RETURNING *`,
            [
                titulo.trim(),
                contexto.trim(),
                Number(ano_escolar_id),
                Number(disciplina_id),
                req.usuario.id
            ]
        );

        res.status(201).json({
            mensagem: "Desafio cadastrado e enviado para revisão.",
            desafio: resultado.rows[0]
        });

    } catch (erro) {
        console.error("Erro ao cadastrar desafio:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível cadastrar o desafio."
        });
    }
});

// Editar um desafio.
router.put("/admin/desafios/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const {
            titulo,
            contexto,
            ano_escolar_id,
            disciplina_id
        } = req.body;

        if (!idValido(id)) {
            return res.status(400).json({
                mensagem: "Identificador do desafio inválido."
            });
        }

        if (
            typeof titulo !== "string" ||
            !titulo.trim() ||
            typeof contexto !== "string" ||
            !contexto.trim() ||
            !idValido(ano_escolar_id) ||
            !idValido(disciplina_id)
        ) {
            return res.status(400).json({
                mensagem: "Preencha corretamente todos os campos."
            });
        }

        const resultado = await pool.query(
            `UPDATE desafios
             SET titulo = $1,
                 contexto = $2,
                 ano_escolar_id = $3,
                 disciplina_id = $4
             WHERE id = $5
             RETURNING *`,
            [
                titulo.trim(),
                contexto.trim(),
                Number(ano_escolar_id),
                Number(disciplina_id),
                id
            ]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Desafio não encontrado."
            });
        }

        res.json({
            mensagem: "Desafio atualizado com sucesso.",
            desafio: resultado.rows[0]
        });

    } catch (erro) {
        console.error("Erro ao editar desafio:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível editar o desafio."
        });
    }
});

// Excluir um desafio.
router.delete("/admin/desafios/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!idValido(id)) {
            return res.status(400).json({
                mensagem: "Identificador do desafio inválido."
            });
        }

        const tentativas = await pool.query(
            `SELECT id
             FROM tentativas
             WHERE desafio_id = $1
             LIMIT 1`,
            [id]
        );

        if (tentativas.rows.length > 0) {
            return res.status(409).json({
                mensagem: "Este desafio possui tentativas registradas e não pode ser excluído."
            });
        }

        const resultado = await pool.query(
            `DELETE FROM desafios
             WHERE id = $1
             RETURNING id`,
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Desafio não encontrado."
            });
        }

        res.json({
            mensagem: "Desafio excluído com sucesso."
        });

    } catch (erro) {
        console.error("Erro ao excluir desafio:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível excluir o desafio."
        });
    }
});

// Aprovar ou rejeitar um desafio.
router.put("/admin/desafios/:id/status", async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!idValido(id)) {
            return res.status(400).json({
                mensagem: "Identificador do desafio inválido."
            });
        }

        if (!["aprovado", "rejeitado"].includes(status)) {
            return res.status(400).json({
                mensagem: "Status inválido."
            });
        }

        const resultado = await pool.query(
            `UPDATE desafios
             SET status = $1
             WHERE id = $2
             RETURNING *`,
            [status, id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Desafio não encontrado."
            });
        }

        res.json({
            mensagem: `Desafio ${status} com sucesso.`,
            desafio: resultado.rows[0]
        });

    } catch (erro) {
        console.error("Erro ao atualizar desafio:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível atualizar o desafio."
        });
    }
});

// Consultar questões de um desafio para administração.
router.get("/admin/desafios/:id/questoes", async (req, res) => {
    try {
        const { id } = req.params;

        if (!idValido(id)) {
            return res.status(400).json({
                mensagem: "Identificador do desafio inválido."
            });
        }

        const resultado = await pool.query(
            `SELECT
                id,
                desafio_id,
                enunciado,
                alternativas,
                resposta_correta,
                explicacao,
                ordem
             FROM questoes
             WHERE desafio_id = $1
             ORDER BY ordem, id`,
            [id]
        );

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar questões:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível consultar as questões."
        });
    }
});

// Cadastrar questão em um desafio.
router.post("/admin/desafios/:id/questoes", async (req, res) => {
    try {
        const { id } = req.params;
        const {
            enunciado,
            alternativas,
            resposta_correta,
            explicacao,
            ordem
        } = req.body;

        if (!idValido(id)) {
            return res.status(400).json({
                mensagem: "Identificador do desafio inválido."
            });
        }

        if (
            typeof enunciado !== "string" ||
            !enunciado.trim() ||
            typeof resposta_correta !== "string" ||
            !validarAlternativas(alternativas, resposta_correta)
        ) {
            return res.status(400).json({
                mensagem: "Informe o enunciado, as alternativas e a resposta correta."
            });
        }

        const desafio = await pool.query(
            "SELECT id FROM desafios WHERE id = $1",
            [id]
        );

        if (desafio.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Desafio não encontrado."
            });
        }

        let ordemFinal = Number(ordem);

        if (!Number.isInteger(ordemFinal) || ordemFinal < 1) {
            const ultimaOrdem = await pool.query(
                `SELECT COALESCE(MAX(ordem), 0) + 1 AS proxima_ordem
                 FROM questoes
                 WHERE desafio_id = $1`,
                [id]
            );

            ordemFinal = Number(ultimaOrdem.rows[0].proxima_ordem);
        }

        const resultado = await pool.query(
            `INSERT INTO questoes
                (desafio_id, enunciado, alternativas, resposta_correta, explicacao, ordem)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                id,
                enunciado.trim(),
                JSON.stringify(alternativas),
                resposta_correta,
                typeof explicacao === "string" ? explicacao.trim() : "",
                ordemFinal
            ]
        );

        res.status(201).json({
            mensagem: "Questão cadastrada com sucesso.",
            questao: resultado.rows[0]
        });

    } catch (erro) {
        console.error("Erro ao cadastrar questão:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível cadastrar a questão."
        });
    }
});

// Editar questão.
router.put("/admin/questoes/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const {
            enunciado,
            alternativas,
            resposta_correta,
            explicacao,
            ordem
        } = req.body;

        if (!idValido(id)) {
            return res.status(400).json({
                mensagem: "Identificador da questão inválido."
            });
        }

        if (
            typeof enunciado !== "string" ||
            !enunciado.trim() ||
            typeof resposta_correta !== "string" ||
            !validarAlternativas(alternativas, resposta_correta)
        ) {
            return res.status(400).json({
                mensagem: "Informe o enunciado, as alternativas e a resposta correta."
            });
        }

        const questao = await pool.query(
            `SELECT q.id, q.desafio_id
             FROM questoes q
             WHERE q.id = $1`,
            [id]
        );

        if (questao.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Questão não encontrada."
            });
        }

        const tentativas = await pool.query(
            `SELECT t.id
             FROM tentativas t
             WHERE t.desafio_id = $1
             LIMIT 1`,
            [questao.rows[0].desafio_id]
        );

        if (tentativas.rows.length > 0) {
            return res.status(409).json({
                mensagem: "As questões deste desafio não podem ser alteradas porque já existem tentativas registradas."
            });
        }

        const ordemFinal = Number(ordem);

        if (!Number.isInteger(ordemFinal) || ordemFinal < 1) {
            return res.status(400).json({
                mensagem: "Informe uma ordem válida para a questão."
            });
        }

        const resultado = await pool.query(
            `UPDATE questoes
             SET enunciado = $1,
                 alternativas = $2,
                 resposta_correta = $3,
                 explicacao = $4,
                 ordem = $5
             WHERE id = $6
             RETURNING *`,
            [
                enunciado.trim(),
                JSON.stringify(alternativas),
                resposta_correta,
                typeof explicacao === "string" ? explicacao.trim() : "",
                ordemFinal,
                id
            ]
        );

        res.json({
            mensagem: "Questão atualizada com sucesso.",
            questao: resultado.rows[0]
        });

    } catch (erro) {
        console.error("Erro ao editar questão:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível editar a questão."
        });
    }
});

// Excluir questão.
router.delete("/admin/questoes/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!idValido(id)) {
            return res.status(400).json({
                mensagem: "Identificador da questão inválido."
            });
        }

        const questao = await pool.query(
            `SELECT id, desafio_id
             FROM questoes
             WHERE id = $1`,
            [id]
        );

        if (questao.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Questão não encontrada."
            });
        }

        const tentativas = await pool.query(
            `SELECT id
             FROM tentativas
             WHERE desafio_id = $1
             LIMIT 1`,
            [questao.rows[0].desafio_id]
        );

        if (tentativas.rows.length > 0) {
            return res.status(409).json({
                mensagem: "Esta questão não pode ser excluída porque o desafio possui tentativas registradas."
            });
        }

        await pool.query(
            "DELETE FROM questoes WHERE id = $1",
            [id]
        );

        res.json({
            mensagem: "Questão excluída com sucesso."
        });

    } catch (erro) {
        console.error("Erro ao excluir questão:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível excluir a questão."
        });
    }
});

export default router;
