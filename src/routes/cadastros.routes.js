
import express from "express";
import pool from "../config/database.js";

const router = express.Router();

// Listar anos escolares
router.get("/anos-escolares", async (req, res) => {
    try {
        const resultado = await pool.query(
            "SELECT * FROM anos_escolares ORDER BY id"
        );

        res.json(resultado.rows);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            mensagem: "Erro ao consultar anos escolares."
        });
    }
});

// Listar disciplinas
router.get("/disciplinas", async (req, res) => {
    try {
        const resultado = await pool.query(
            "SELECT * FROM disciplinas ORDER BY id"
        );

        res.json(resultado.rows);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            mensagem: "Erro ao consultar disciplinas."
        });
    }
});

// Listar níveis
router.get("/niveis", async (req, res) => {
    try {
        const resultado = await pool.query(
            "SELECT * FROM niveis ORDER BY pontos_minimos"
        );

        res.json(resultado.rows);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            mensagem: "Erro ao consultar níveis."
        });
    }
});

export default router;
