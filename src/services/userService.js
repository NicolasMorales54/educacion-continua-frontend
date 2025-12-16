const User = require("../models/User");
const Profesor = require("../models/Profesor");
const bcrypt = require("bcryptjs");
const JwtService = require("./jwt");
const welcomeTemplate = require("../emails/welcome_user");
const EmailService = require("../config/emailConfig");
const { errorsConstants } = require("../constants/errors.constant");
const { normalizeRow } = require("../constants/userEnums");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");
const { uploader } = require("cloudinary").v2;
const { OAuth2Client } = require("google-auth-library");
const Program = require("../models/Program");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/* ============================================================
   📌 REGISTER USER
============================================================ */
exports.registerUser = async (data) => {
  try {
    const { email, codigo, dni, password } = data;
    console.log('llega al service')
    const existingUser = await User.findOne({
      delete: false,
      $or: [{ email }, { codigo }, { dni }],
    });

    if (existingUser) {
      return errorsConstants.userExist;
    }

    const hashed = await bcrypt.hash(password, 10);

    const newUser = new User({
      ...data,
      password: hashed,
      roles: data.roles, // 🔥 roles múltiples
    });

    return await newUser.save();
  } catch (err) {
    throw new Error(err);
  }
};

/* ============================================================
   📌 LOGIN NORMAL
============================================================ */
exports.loginUser = async (email, password) => {
  const user = await User.findOne({ email }).select("+password");

  if (!user || !user.enable) return null;

  const match = await bcrypt.compare(password, user.password);
  if (!match) return null;

  const jwtService = new JwtService();

  const token = jwtService.generateToken({
    id: user._id,
    roles: user.roles,   // 🔥 roles múltiples
    name: user.name,
  });

  const userObj = user.toObject();
  delete userObj.password;

  return { user: userObj, token };
};

/* ============================================================
   📌 LOGIN GOOGLE
============================================================ */
exports.googleLogin = async (googleToken) => {
  const ticket = await googleClient.verifyIdToken({
    idToken: googleToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  const { email, name, picture } = payload;

  let user = await User.findOne({ email });

  // ¿es profesor?
  const profesor = await Profesor.findOne({ email });

  if (!user) {
    user = new User({
      email,
      name,
      profileImage: picture,
      authProvider: "google",
      roles: profesor ? ["formulador"] : ["estudiante"], // 🔥 reglas
    });

    await user.save();
  }

  const jwtService = new JwtService();

  const token = jwtService.generateToken({
    id: user._id,
    roles: user.roles,
    name: user.name,
  });

  return {
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      profileImage: user.profileImage,
    },
    token,
  };
};

/* ============================================================
   📌 LIST USERS (GET ALL USERS)
============================================================ */
exports.getAllUsers = async () => {
  return await User.find({ delete: false }).select("-password");
};

/* ============================================================
   📌 GET DEANS
============================================================ */
exports.getDeans = async () => {
  return await User.find({ roles: "decano" })
    .select("_id name email")
    .sort({ name: 1 });
};

/* ============================================================
   📌 FILTER USERS (search)
============================================================ */
exports.getAll = async (q) => {
  const filter = q
    ? {
        $or: [
          { firstName: { $regex: q, $options: "i" } },
          { firstLastName: { $regex: q, $options: "i" } },
          { email: { $regex: q, $options: "i" } },
        ],
      }
    : {};

  return await User.find(filter)
    .select("firstName firstLastName email roles")
    .sort({ createdAt: -1 });
};

/* ============================================================
   📌 GET USER BY ID
============================================================ */
exports.getUserById = async (id) => {
  return await User.findById(id)
    .populate("faculty", "name")
    .select("-password");
};

/* ============================================================
   📌 DELETE USER
============================================================ */
exports.deleteUser = async (id) => {
  return await User.findByIdAndUpdate(id, { delete: true }, { new: true });
};

/* ============================================================
   📌 UPDATE USER FILES (PDF, IMAGE, ETC)
============================================================ */
exports.updateUserFile = async (userId, updateData) => {
  return await User.findByIdAndUpdate(userId, updateData, { new: true });
};

/* ============================================================
   📌 UPDATE USER
============================================================ */
exports.updateUser = async (id, data) => {
  if (data.password) {
    data.password = await bcrypt.hash(data.password, 10);
  }

  return await User.findByIdAndUpdate(id, data, { new: true }).select(
    "-password"
  );
};

/* ============================================================
   📌 DISABLE USER
============================================================ */
exports.disableUser = async (id, enable) => {
  return await User.findByIdAndUpdate(id, { enable }, { new: true });
};

/* ============================================================
   📌 SEND WELCOME EMAIL
============================================================ */
exports.sendWelcomeEmail = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user) throw new Error("Usuario no encontrado");

    const subject = "Bienvenido a la Plataforma de Asesorías";
    const text = `Hola ${user.name}, bienvenido.`;
    const html = welcomeTemplate(user);

    await EmailService.sendEmail(user.email, subject, text, html);

    return { message: "Correo enviado" };
  } catch (error) {
    return { message: "error: " + error };
  }
};

/* ============================================================
   📌 FORGOT PASSWORD
============================================================ */
exports.forgotPassword = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) return { success: false, message: "Usuario no encontrado" };

  const jwt = new JwtService();
  const hash = jwt.generateToken({
    id: user._id,
    roles: user.roles,
  });

  await EmailService.forgotPassword(user, hash);

  return { success: true, message: "Correo enviado" };
};

/* ============================================================
   📌 RECOVERY PASSWORD
============================================================ */
exports.recoveryPassword = async (userId, newPassword) => {
  const hashed = await bcrypt.hash(newPassword, 10);

  const updated = await User.findByIdAndUpdate(
    userId,
    { password: hashed },
    { new: true }
  );

  if (!updated) throw new Error("Usuario no encontrado");

  return { success: true, message: "Contraseña actualizada" };
};

/* ============================================================
   📌 BULK IMPORT USERS
============================================================ */
exports.getDirectorsProgram = async () => {
  // usuarios con rol director_programa
  const directors = await User.find({ roles: "director_programa" })
    .select("firstName firstLastName email roles")
    .lean();

  // Buscar qué programa tiene director asignado
  const programs = await Program.find()
    .select("director _id")
    .lean();

  // crear mapa de director → programa
  const assignmentMap = {};
  programs.forEach((p) => {
    if (p.director) {
      assignmentMap[p.director.toString()] = p._id.toString();
    }
  });
  // Agregar campo assignedProgram
  return directors.map((d) => ({
    ...d,
    assignedProgram: assignmentMap[d._id] || null,
  }));
};
exports.bulkRegisterUsers = async (rows) => {
  let created = 0;
  let skipped = 0;
  const errors = [];

  for (const raw of rows) {
    try {
      const row = normalizeRow(raw);

      const required = ["codigo", "dni", "email", "password", "roles"];
      const missing = required.filter(
        (f) => !row[f] || String(row[f]).trim() === ""
      );

      if (missing.length > 0) {
        skipped++;
        errors.push({ row, error: `Faltan: ${missing.join(", ")}` });
        continue;
      }

      const exists = await User.findOne({
        delete: false,
        $or: [{ email: row.email }, { codigo: row.codigo }, { dni: row.dni }],
      });

      if (exists) {
        skipped++;
        errors.push({
          row,
          error: "Duplicado (email/código/DNI ya existe)",
        });
        continue;
      }

      const nameParts = [
        row.firstName,
        row.secondName,
        row.firstLastName,
        row.secondLastName,
      ];
      const name = nameParts.filter(Boolean).join(" ");

      const hashed = await bcrypt.hash(row.password, 10);

      const newUser = new User({
        ...row,
        name,
        password: hashed,
        roles: row.roles, // 🔥 roles múltiples importados
      });

      await newUser.save();
      created++;
    } catch (err) {
      skipped++;
      errors.push({ row: raw, error: err.message });
    }
  }

  return { created, skipped, errors };
};

/* ============================================================
   📌 UPDATE USER PROFILE IMAGE
============================================================ */
exports.updateUserProfileImage = async (userId, file) => {
  const user = await User.findById(userId);

  if (!user) throw new Error("Usuario no encontrado");

  if (user.imagePublicId) {
    await cloudinary.uploader.destroy(user.imagePublicId);
  }

  const uploadResult = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "profile_images",
        resource_type: "image",
      },
      (error, result) => {
        if (result) resolve(result);
        else reject(error);
      }
    );
    streamifier.createReadStream(file.data).pipe(stream);
  });

  user.profileImage = uploadResult.secure_url;
  user.imagePublicId = uploadResult.public_id;
  await user.save();

  return {
    profileImage: user.profileImage,
    imagePublicId: user.imagePublicId,
  };
};
