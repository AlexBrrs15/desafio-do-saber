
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


// Iniciar uma tentativa de desafio
router.post("/desafios/:id/iniciar", autenticar, async (req, res) => {
    try {
        const { id } = req.params;
        const usuarioId = req.usuario.id;

        const desafio = await pool.query(
            `SELECT id
             FROM desafios
             WHERE id = $1
               AND status = 'aprovado'`,
            [id]
        );

        if (desafio.rows.length === 0) {
            return res.status(404).json({
                mensagem: "Desafio não encontrado."
            });
        }

        const resultado = await pool.query(
            `INSERT INTO tentativas
                (usuario_id, desafio_id)
             VALUES ($1, $2)
             RETURNING id`,
            [usuarioId, id]
        );

        res.status(201).json({
            mensagem: "Tentativa iniciada com sucesso.",
            tentativaId: resultado.rows[0].id
        });

    } catch (erro) {
        console.error("Erro ao iniciar tentativa:", erro.message);

        res.status(500).json({
            mensagem: "Erro ao iniciar o desafio."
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
    const client = await pool.connect();

    try {
        const { id } = req.params;
        const { resposta, tentativaId } = req.body;
        const usuarioId = req.usuario.id;

        if (!resposta || !tentativaId) {
            return res.status(400).json({
                mensagem: "Informe a resposta e a tentativa."
            });
        }

        await client.query("BEGIN");

        // Verificar se a tentativa pertence ao estudante
        const tentativa = await client.query(
            `SELECT id
             FROM tentativas
             WHERE id = $1 AND usuario_id = $2
               AND concluida_em IS NULL`,
            [tentativaId, usuarioId]
        );

        if (tentativa.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                mensagem: "Tentativa não encontrada ou já finalizada."
            });
        }

        // Consultar a questão e verificar se pertence ao desafio
        const resultado = await client.query(
            `SELECT q.resposta_correta, q.explicacao
             FROM questoes q
             INNER JOIN tentativas t
                ON t.desafio_id = q.desafio_id
             WHERE q.id = $1 AND t.id = $2`,
            [id, tentativaId]
        );

        if (resultado.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                mensagem: "Questão não encontrada nesta tentativa."
            });
        }

        const questao = resultado.rows[0];
        const correta = resposta === questao.resposta_correta;
        const pontos = correta ? 10 : 0;

        // Registrar a resposta do estudante
        await client.query(
            `INSERT INTO respostas
                (tentativa_id, questao_id, resposta_selecionada, correta)
             VALUES ($1, $2, $3, $4)`,
            [tentativaId, id, resposta, correta]
        );

        // Atualizar a pontuação da tentativa
        await client.query(
            `UPDATE tentativas
             SET pontos_obtidos = pontos_obtidos + $1
             WHERE id = $2`,
            [pontos, tentativaId]
        );

        await client.query("COMMIT");

        res.json({
            correta,
            mensagem: correta
                ? "Parabéns! Você acertou!"
                : "Não foi dessa vez. Continue tentando!",
            explicacao: questao.explicacao,
            pontos
        });

    } catch (erro) {
        await client.query("ROLLBACK");

        console.error("Erro ao corrigir resposta:", erro.message);

        res.status(500).json({
            mensagem: "Erro ao corrigir a resposta."
        });

    } finally {
        client.release();
    }
});

// POST /tentativas/:id/finalizar
router.post("/tentativas/:id/finalizar", autenticar, async (req, res) => {
    const client = await pool.connect();

    try {
        const { id } = req.params;
        const usuarioId = req.usuario.id;

        await client.query("BEGIN");

        // Verificar se a tentativa pertence ao estudante
        const tentativa = await client.query(
            `SELECT id, desafio_id
             FROM tentativas
             WHERE id = $1
               AND usuario_id = $2
               AND concluida_em IS NULL
             FOR UPDATE`,
            [id, usuarioId]
        );

        if (tentativa.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                mensagem: "Tentativa não encontrada ou já finalizada."
            });
        }

        const desafioId = tentativa.rows[0].desafio_id;

        // Contar questões do desafio
        const totalQuestoes = await client.query(
            `SELECT COUNT(*) AS total
             FROM questoes
             WHERE desafio_id = $1`,
            [desafioId]
        );

        // Contar respostas registradas
        const totalRespostas = await client.query(
            `SELECT COUNT(*) AS total
             FROM respostas
             WHERE tentativa_id = $1`,
            [id]
        );

        const questoes = Number(totalQuestoes.rows[0].total);
        const respostas = Number(totalRespostas.rows[0].total);

        if (questoes === 0 || respostas < questoes) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                mensagem: "Ainda existem questões sem resposta."
            });
        }

        // Calcular a pontuação máxima possível
        const pontuacao = questoes * 10;

        // Registrar a conclusão
        const resultado = await client.query(
            `UPDATE tentativas
             SET pontuacao = $1,
                 concluida_em = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING pontos_obtidos, pontuacao, concluida_em`,
            [pontuacao, id]
        );

        // Acumular os pontos do estudante
        const progresso = await client.query(
            `INSERT INTO progresso_usuarios
                (usuario_id, pontos_totais)
            VALUES ($1, $2)
            ON CONFLICT (usuario_id)
            DO UPDATE SET
                pontos_totais = progresso_usuarios.pontos_totais
                            + EXCLUDED.pontos_totais
            RETURNING pontos_totais`,
            [usuarioId, resultado.rows[0].pontos_obtidos]
        );

        // Identificar o nível correspondente à pontuação total
        const nivel = await client.query(
            `SELECT id
            FROM niveis
            WHERE pontos_minimos <= $1
            ORDER BY pontos_minimos DESC
            LIMIT 1`,
            [progresso.rows[0].pontos_totais]
        );

        // Atualizar o nível do estudante
        await client.query(
            `UPDATE progresso_usuarios
            SET nivel_id = $1
            WHERE usuario_id = $2`,
            [nivel.rows[0].id, usuarioId]
        );

        await client.query("COMMIT");

        res.json({
            mensagem: "Desafio finalizado com sucesso!",
            pontosObtidos: resultado.rows[0].pontos_obtidos,
            pontuacao: resultado.rows[0].pontuacao,
            concluidaEm: resultado.rows[0].concluida_em
        });

    } catch (erro) {
        await client.query("ROLLBACK");

        console.error("Erro ao finalizar tentativa:", erro.message);

        res.status(500).json({
            mensagem: "Erro ao finalizar o desafio."
        });

    } finally {
        client.release();
    }
});

// GET /meu-historico
router.get("/meu-historico", autenticar, async (req, res) => {
    try {
        const usuarioId = req.usuario.id;

        const resultado = await pool.query(
            `SELECT
                t.id AS tentativa_id,
                d.titulo AS desafio,
                a.nome AS ano_escolar,
                di.nome AS disciplina,
                t.pontos_obtidos,
                CASE
                    WHEN t.concluida_em IS NOT NULL
                    THEN t.pontuacao
                    ELSE (
                        SELECT COUNT(*) * 10
                        FROM questoes q
                        WHERE q.desafio_id = t.desafio_id
                    )
                END AS pontuacao,
                t.iniciada_em,
                t.concluida_em,
                CASE
                    WHEN t.concluida_em IS NOT NULL
                    THEN 'Concluído'
                    ELSE 'Em andamento'
                END AS situacao
             FROM tentativas t
             INNER JOIN desafios d
                ON d.id = t.desafio_id
             INNER JOIN anos_escolares a
                ON a.id = d.ano_escolar_id
             INNER JOIN disciplinas di
                ON di.id = d.disciplina_id
             WHERE t.usuario_id = $1
             ORDER BY t.iniciada_em DESC`,
            [usuarioId]
        );

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar histórico:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível carregar o histórico."
        });
    }
});

// GET /meu-progresso
router.get("/meu-progresso", autenticar, async (req, res) => {
    try {
        const usuarioId = req.usuario.id;

        const resultado = await pool.query(
            `SELECT
                p.pontos_totais,
                n.nome AS nivel
             FROM progresso_usuarios p
             LEFT JOIN niveis n
                ON n.id = p.nivel_id
             WHERE p.usuario_id = $1`,
            [usuarioId]
        );

        if (resultado.rows.length === 0) {
            return res.json({
                pontos_totais: 0,
                nivel: "Iniciante"
            });
        }

        res.json(resultado.rows[0]);

    } catch (erro) {
        console.error("Erro ao consultar progresso:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível carregar o progresso."
        });
    }
});

export default router;
