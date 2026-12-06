import express from "express";
import pool from "../config/database.js";
import autenticar from "../middleware/auth.middleware.js";
import administrador from "../middleware/administrador.middleware.js";

const router = express.Router();

// Consultar todos os desafios
router.get("/admin/desafios", autenticar, administrador, async (req, res) => {
    try {
        const resultado = await pool.query(
            `SELECT
                d.id,
                d.titulo,
                d.contexto,
                d.status,
                a.nome AS ano_escolar,
                di.nome AS disciplina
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

// Cadastrar novo desafio
router.post("/admin/desafios", autenticar, administrador, async (req, res) => {
    try {
        const {
            titulo,
            contexto,
            ano_escolar_id,
            disciplina_id
        } = req.body;

        if (!titulo || !contexto || !ano_escolar_id || !disciplina_id) {
            return res.status(400).json({
                mensagem: "Preencha todos os campos."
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
                ano_escolar_id,
                disciplina_id,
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

// Aprovar ou rejeitar um desafio
router.put("/admin/desafios/:id/status", autenticar, administrador, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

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

export default router;