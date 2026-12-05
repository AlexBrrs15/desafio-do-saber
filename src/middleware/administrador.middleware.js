function administrador(req, res, next) {
    if (req.usuario.perfil !== "administrador") {
        return res.status(403).json({
            mensagem: "Acesso permitido somente para administradores."
        });
    }

    next();
}

export default administrador;