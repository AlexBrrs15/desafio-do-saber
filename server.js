
import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./src/config/database.js";
import cadastrosRoutes from "./src/routes/cadastros.routes.js";
import desafiosRoutes from "./src/routes/desafios.routes.js";
import authRoutes from "./src/routes/auth.routes.js";
import adminRoutes from "./src/routes/admin.routes.js";


const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use("/api", cadastrosRoutes);
app.use("/api", desafiosRoutes);
app.use("/api", adminRoutes);
app.use("/api/auth", authRoutes);

app.use(express.static(path.join(__dirname, "public")));

// Verificar servidor
app.get("/api/status", (req, res) => {
    res.json({
        mensagem: "Servidor do Desafio do Saber funcionando!"
    });
});

// Testar conexão com PostgreSQL
app.get("/api/teste-banco", async (req, res) => {
    try {
        const resultado = await pool.query("SELECT NOW() AS horario");

        res.json({
            mensagem: "Conexão com PostgreSQL realizada com sucesso!",
            horario: resultado.rows[0].horario
        });
    } catch (erro) {
        console.error("Erro ao conectar ao banco:", erro.message);

        res.status(500).json({
            mensagem: "Não foi possível conectar ao banco de dados."
        });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor iniciado em http://localhost:${PORT}`);
});
