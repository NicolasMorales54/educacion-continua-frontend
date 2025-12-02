const userService = require("../services/userService");
const { handlerError } = require("../handlers/errors.handlers");
const { errorsConstants } = require("../constants/errors.constant");
const JwtService = require("../services/jwt");
const XLSX = require("xlsx");
const { hasRole } = require("../utils/roles");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");
const { uploader } = require("cloudinary").v2;

/* ============================================================
   📌 REGISTER
============================================================ */
const register = async (req, res) => {
  try {
    const data = req.body;

    const required = [
      "codigo",
      "tipo_documento",
      "dni",
      "firstName",
      "firstLastName",
      "email",
      "password",
      "roles",
    ];

    for (const f of required) {
      if (!data[f]) {
        return handlerError(res, 400, `El campo ${f} es obligatorio`);
      }
    }

    if (!Array.isArray(data.roles)) {
      return handlerError(res, 400, "roles debe ser un arreglo de strings");
    }

    if (data.roles.some((r) => ["estudiante", "docente"].includes(r))) {
      if (!data.academic_program) {
        return handlerError(
          res,
          400,
          "academic_program es obligatorio para este rol"
        );
      }
    }

    const nameParts = [
      data.firstName,
      data.secondName,
      data.firstLastName,
      data.secondLastName,
    ];

    data.name = nameParts.filter(Boolean).join(" ");

    const created = await userService.registerUser(data);

    if (!created || typeof created === "string") {
      return handlerError(res, 400, created || errorsConstants.userNotCreate);
    }

    return res.status(201).send(created);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 LOGIN
============================================================ */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return handlerError(res, 400, errorsConstants.inputRequired);

    const result = await userService.loginUser(email, password);

    if (!result) return handlerError(res, 401, errorsConstants.unauthorized);

    res.status(200).send(result);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 LOGIN GOOGLE
============================================================ */
const googleLogin = async (req, res) => {
  try {
    const { token } = req.body;

    const result = await userService.googleLogin(token);

    return res.status(200).send(result);
  } catch (err) {
    return handlerError(res, 401, err.message);
  }
};

/* ============================================================
   📌 GET ALL (búsqueda general)
============================================================ */
const getAll = async (req, res) => {
  try {
    const { q } = req.query;
    const users = await userService.getAll(q);
    res.status(200).send(users);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};
const getDirectorsProgram = async (req, res) => {
  try {
    console.log('llega');
    const users = await userService.getDirectorsProgram();
    return res.status(200).send(users);
  } catch (error) {
    return handlerError(res, 500, error.message);
  }
};

/* ============================================================
   📌 GET DEANS
============================================================ */
const getDeans = async (req, res) => {
  try {
    const list = await userService.getDeans();
    res.status(200).send(list);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 GET ALL USERS (solo admin/fries)
============================================================ */
const getAllUsers = async (req, res) => {
  try {
    if (!hasRole(req.user, ["administrador", "fries"])) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const users = await userService.getAllUsers();
    res.status(200).send(users);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 GET USER BY ID
============================================================ */
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (hasRole(req.user, ["estudiante"]) && req.user.id !== id) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const user = await userService.getUserById(id);
    if (!user) return handlerError(res, 404, errorsConstants.userNotFound);

    res.status(200).send(user);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 UPDATE USER
============================================================ */
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (hasRole(req.user, ["estudiante"]) && req.user.id !== id) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const updated = await userService.updateUser(id, req.body);

    if (!updated) return handlerError(res, 404, errorsConstants.userNotFound);

    res.status(200).send(updated);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 DISABLE USER (solo admin)
============================================================ */
const disableUser = async (req, res) => {
  try {
    if (!hasRole(req.user, ["administrador"])) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const { userId } = req.params;
    const { enable } = req.body;

    const result = await userService.disableUser(userId, enable);

    if (!result) return handlerError(res, 404, errorsConstants.userNotFound);

    res.status(200).send({
      success: true,
      message: `Usuario ${
        enable ? "habilitado" : "deshabilitado"
      } correctamente.`,
    });
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 DELETE USER (admin)
============================================================ */
const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!hasRole(req.user, ["administrador"])) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    if (req.user.id === userId) {
      return handlerError(res, 400, "No puedes eliminarte a ti mismo.");
    }

    const deleted = await userService.deleteUser(userId);

    if (!deleted) return handlerError(res, 404, errorsConstants.userNotFound);

    res.status(200).send({
      success: true,
      message: "Usuario eliminado correctamente.",
    });
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 FORGOT PASSWORD
============================================================ */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) return handlerError(res, 400, errorsConstants.inputRequired);

    const result = await userService.forgotPassword(email);

    return res.status(200).send(result);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 RECOVERY PASSWORD
============================================================ */
const recoveryPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8) {
      return handlerError(res, 400, errorsConstants.shortPassword);
    }

    const jwt = new JwtService();
    const decoded = jwt.verifyToken(token);

    const userId = decoded.payload.id;

    const response = await userService.recoveryPassword(userId, password);

    res.status(200).send(response);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 SEND WELCOME EMAIL
============================================================ */
const sendWelcomeEmail = async (req, res) => {
  try {
    const { userId } = req.body;

    const result = await userService.sendWelcomeEmail(userId);

    res.status(200).send(result);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 UPDATE PROFILE IMAGE
============================================================ */
const updateProfileImage = async (req, res) => {
  try {
    const { id } = req.params;
    const file = req.files?.image;

    if (!file) {
      return handlerError(res, 400, "Debe enviar una imagen");
    }

    const allowed = ["jpg", "jpeg", "png", "webp"];
    const ext = file.name.split(".").pop().toLowerCase();

    if (!allowed.includes(ext)) {
      return handlerError(res, 400, "Formato de imagen no permitido");
    }

    const result = await userService.updateUserProfileImage(id, file);

    res.status(200).send({
      success: true,
      message: "Imagen actualizada",
      data: result,
    });
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};

/* ============================================================
   📌 UPDATE USER FILES (pdf, imágenes)
============================================================ */
const updateUserFiles = async (req, res) => {
  try {
    const { userId } = req.params;

    const updated = await userService.updateUserFile(userId, req.files);

    if (!updated) return handlerError(res, 404, errorsConstants.userNotFound);

    return res.status(200).send(updated);
  } catch (err) {
    return handlerError(res, 500, errorsConstants.serverError);
  }
};
const importUsersFromFile = async (req, res) => {
  try {
    // 🔐 Validación con roles múltiples
    if (!hasRole(req.user, ["administrador", "fries"])) {
      return handlerError(res, 403, errorsConstants.unauthorized);
    }

    const file = req.files?.file;
    if (!file) {
      return handlerError(res, 400, "No se ha proporcionado ningún archivo.");
    }

    // 📌 Validación de extensión
    const allowedExts = ["xlsx", "xls", "csv"];
    const ext = file.name.split(".").pop().toLowerCase();

    if (!allowedExts.includes(ext)) {
      return handlerError(res, 400, "Extensión de archivo no permitida.");
    }

    // 📄 Leer archivo
    const workbook = XLSX.read(file.data, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    // 🧩 Registrar usuarios en masa
    const result = await userService.bulkRegisterUsers(rows);

    return res.status(200).send(result);

  } catch (error) {
    console.error("Error en importUsersFromFile:", error);
    return handlerError(
      res,
      500,
      error.message || errorsConstants.serverError
    );
  }
};


module.exports = {
  register,
  login,
  googleLogin,
  getAllUsers,
  getAll,
  getUserById,
  updateUser,
  disableUser,
  sendWelcomeEmail,
  forgotPassword,
  recoveryPassword,
  deleteUser,
  importUsersFromFile,
  updateProfileImage,
  updateUserFiles,
  getDeans,
  getDirectorsProgram
};
