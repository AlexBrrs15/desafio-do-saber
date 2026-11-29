
import jwt from "jsonwebtoken";

function autenticar(req, res, next) {
    try {
        const cabecalho = req.headers.authorization;

        if (!cabecalho || !cabecalho.startsWith("Bearer ")) {
            return res.status(401).json({
                mensagem: "Acesso não autorizado. Faça login."
            });
        }

        const token = cabecalho.split(" ")[1];

        const dadosUsuario = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.usuario = dadosUsuario;

        next();

    } catch (erro) {
        return res.status(401).json({
            mensagem: "Token inválido ou expirado. Faça login novamente."
        });
    }
}

export default autenticar;
