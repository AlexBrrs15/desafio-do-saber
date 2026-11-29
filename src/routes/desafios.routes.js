
import express from "express";
import pool from "../config/database.js";
import autenticar from "../middleware/auth.middleware.js";


const router = express.Router();

// Consultar desafios por ano escolar e disciplina
router.get("/desafios", autenticar, async (req, res) => {
    try {
        const { ano, disciplina } = req.query;

        if (!ano || !disciplina) {
            return res.status(400).json({
                mensagem: "Informe o ano escolar e a disciplina."
            });
        }

        const resultado = await pool.query(
            `SELECT
                d.id,
                d.titulo,
                d.contexto,
                a.nome AS ano_escolar,
                dis.nome AS disciplina
             FROM desafios d
             INNER JOIN anos_escolares a
                ON d.ano_escolar_id = a.id
             INNER JOIN disciplinas dis
                ON d.disciplina_id = dis.id
             WHERE d.ano_escolar_id = $1
               AND d.disciplina_id = $2
               AND d.status = 'aprovado'
             ORDER BY d.id`,
            [ano, disciplina]
        );

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar desafios:", erro.message);

        res.status(500).json({
            mensagem: "Erro ao consultar os desafios."
        });
    }
});


// Consultar questões de um desafio
router.get("/desafios/:id/questoes", autenticar, async (req, res) => {
    try {
        const { id } = req.params;

        const resultado = await pool.query(
            `SELECT
                id,
                enunciado,
                alternativas,
                ordem
             FROM questoes
             WHERE desafio_id = $1
             ORDER BY ordem`,
            [id]
        );

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar questões:", erro.message);

        res.status(500).json({
            mensagem: "Erro ao consultar as questões."
        });
    }
});

// Corrigir resposta de uma questão
router.post("/questoes/:id/responder", autenticar, async (req, res) => {
    try {
        const { id } = req.params;
        const { resposta } = req.body;

        if (!resposta) {
            return res.status(400).json({
                mensagem: "Selecione uma alternativa."
            });
        }

        const resultado = await pool.query(
            `SELECT resposta_correta, explicacao
             FROM questoes
             WHERE id = $1`,
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Questão não encontrada."
            });
        }

        const questao = resultado.rows[0];
        const correta = resposta === questao.resposta_correta;

        res.json({
            correta,
            mensagem: correta
                ? "Parabéns! Você acertou!"
                : "Não foi dessa vez. Continue tentando!",
            explicacao: questao.explicacao,
            pontos: correta ? 10 : 0
        });

    } catch (erro) {
        console.error("Erro ao corrigir resposta:", erro.message);

        res.status(500).json({
            mensagem: "Erro ao corrigir a resposta."
        });
    }
});

export default router;
