const User = require("../models/User");
const bcrypt = require("bcryptjs");
const JwtService = require("./jwt");
const welcomeTemplate = require("../emails/welcome_user");
const EmailService = require("../config/emailConfig");
const { errorsConstants } = require("../constants/errors.constant");
const { normalizeRow } = require("../constants/userEnums");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");
const { uploader } = require("cloudinary").v2;

exports.registerUser = async (data) => {
  try {
    const { codigo,
      dni, password, email} = data
    const existingUser = await User.findOne({
  $and: [
    { delete: false },
    { $or: [{ email }, { codigo }, { dni }] }
  ]
});

    if (existingUser) {
      return errorsConstants.userExist;
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const newUser = new User({
      name: data.name,
      codigo: data.codigo,
      tipo_documento: data.tipo_documento,
      dni: data.dni,
      firstName: data.firstName,
      secondName: data.secondName,
      firstLastName: data.firstLastName,
      secondLastName: data.secondLastName,
      celular: data.celular,
      email: data.email,
      dateofBirth: data.dateofBirth,
      dateofExpedition: data.dateofExpedition,
      placeofExpedition: data.placeofExpedition,
      civilStatus: data.civilStatus,
      direction: data.direction,
      academic_program: data.academic_program,
      faculty: data.faculty,
      grupo_investigacion: data.grupo_investigacion,
      institucion: data.institucion,
      password:hashedPassword,
      role: data.role,
    });
    
    return createUser = await newUser.save();
/*     if(newUser.role !=='studendt'|| newUser.role !=='docente'){
      const userId = String(createUser._id);
      await exports.sendWelcomeEmail(userId);
    } */


  } catch (error) {
    throw new Error(error);
  }
};

exports.loginUser = async (email, password) => {
  // Buscar el usuario incluyendo la contraseña para poder compararla
  const user = await User.findOne({ email }).select('+password');

  if (!user || !user.enable) {
    return;
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return null;
  }

  // Generar token
  const jwtService = new JwtService();
  const token = jwtService.generateToken({ id: user._id, role: user.role, name: user.name });

  // Devolver usuario sin la contraseña (clonar y eliminar el campo)
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete userObj.password;

  return { user: userObj, token };
};

exports.bulkRegisterUsers = async (rows) => {
  let created = 0;
  let skipped = 0;
  const errors = [];

  for (const rawRow of rows) {
    try {
      // Normaliza las columnas del Excel
      const row = normalizeRow(rawRow);

      // ✅ Validar campos obligatorios
      const requiredFields = [
        "codigo",
        "tipo_documento",
        "dni",
        "firstName",
        "firstLastName",
        "celular",
        "email",
        "password",
        "role",
      ];

      const missing = requiredFields.filter(
        (f) => !row[f] || String(row[f]).trim() === ""
      );

      if (missing.length > 0) {
        skipped++;
        errors.push({ row, error: `Faltan los campos: ${missing.join(", ")}` });
        continue;
      }

      // 🔍 Validar duplicados (email, codigo o dni)
      const existingUser = await User.findOne({
        delete: false,
        $or: [{ email: row.email }, { codigo: row.codigo }, { dni: row.dni }],
      });

      if (existingUser) {
        skipped++;
        errors.push({
          row,
          error: "Usuario duplicado (email, código o DNI ya registrados).",
        });
        continue;
      }

      // 🧩 Crear nombre completo
      const nameParts = [
        row.firstName,
        row.secondName,
        row.firstLastName,
        row.secondLastName,
      ];
      const name = nameParts.filter((p) => p && String(p).trim() !== "").join(" ");

      // 🔒 Encriptar contraseña
      const hashedPassword = await bcrypt.hash(row.password, 10);

      // 🧠 Crear usuario
      const newUser = new User({
        codigo: row.codigo,
        tipo_documento: row.tipo_documento,
        dni: row.dni,
        name,
        firstName: row.firstName,
        secondName: row.secondName,
        firstLastName: row.firstLastName,
        secondLastName: row.secondLastName,
        celular: row.celular,
        email: row.email,
        dateofBirth: row.dateofBirth || null,
        dateofExpedition: row.dateofExpedition || null,
        placeofExpedition: row.placeofExpedition || "",
        civilStatus: row.civilStatus || "",
        direction: row.direction || "",
        academic_program: row.academic_program || "",
        faculty: row.faculty || null,
        grupo_investigacion: row.grupo_investigacion || "",
        institucion: row.institucion,
        password: hashedPassword,
        role: row.role,
      });

      await newUser.save();
      created++;
    } catch (err) {
      skipped++;
      errors.push({
        row: rawRow,
        error: err.message || "Error desconocido al registrar usuario",
      });
    }
  }

  return {
    success: true,
    total: rows.length,
    created,
    skipped,
    errors,
  };
};
exports.getAllUsers = async () => {
  return await User.find({ delete: false })
    .select("-password");
};
exports.getDeans = async () => {
  return await User.find({ role: "decano" })
    .select("_id name email") // lo que necesitas para el select
    .sort({ name: 1 }); // orden alfabético
};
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
    .select("firstName firstLastName email role")
    .sort({ createdAt: -1 });
};

exports.getUserById = async (id) => {
  return await User.findById(id)
  .populate("faculty", "name")
    .select("-password");
  ;
};
exports.deleteUser = async (id) => {
  const user = await User.findByIdAndUpdate(
    id,
    { delete: true },
    { new: true }
  );
  if (!user) {
    throw new Error(errorsConstants.userNotFound);
  }
  return user;
};
exports.updateUserFile = async (userId, updateData) => {
  return await User.findByIdAndUpdate(userId, updateData, { new: true });
};
exports.updateUser = async (id, data) => {
  // Si viene la contraseña, la codificamos
  if (data.password) {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    data.password = hashedPassword;
  }
  return await User.findByIdAndUpdate(id, data, { new: true }).select(
    "-password"
  );
};

exports.disableUser = async (id, enable) => {
  return await User.findByIdAndUpdate(id, { enable }, { new: true });
};

exports.sendWelcomeEmail = async (userId) => {
  try {
    if (!userId) {
      throw new Error(errorsConstants.inputIdRequired);
    }
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("Usuario no encontrado");
    }

    const subject = "Bienvenido a la Plataforma de Asesorías";
    const text = `Hola ${user.name}, bienvenido a nuestra plataforma.`;
    const html = welcomeTemplate(user);

    const Succesmail = await EmailService.sendEmail(
      user.email,
      subject,
      text,
      html
    );
    return { message: "Correo enviado" };
  } catch (error) {
    return { message: "error: " + error };
  }
};

exports.forgotPassword = async (email) => {
  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return { success: false, message: "Usuario no encontrado" };
    const jwtService = new JwtService();
    const hash = jwtService.generateToken({ id: user._id, role: user.role }); // Genera un token de recuperación
    await EmailService.forgotPassword(user, hash); // Envía el email

    return { success: true, message: "Correo de recuperación enviado" };
  } catch (error) {
    return { success: false, message: "Error al procesar la solicitud", error };
  }
};

exports.recoveryPassword = async (userId, newPassword) => {
  try {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { password: hashedPassword },
      { new: true } // Retorna el usuario actualizado
    );

    if (!updatedUser) {
      throw new Error("Usuario no encontrado");
    }

    return { success: true, message: "Contraseña actualizada exitosamente" };
  } catch (error) {
    throw new Error(error.message || "Error al actualizar la contraseña");
  }
};

exports.getSchedulesByStudent = async (studentId) => {
  return await Schedule.find({ studentId }) // Filtra las asesorías del estudiante
    .populate("AdvisoryId") // Relación con la asesoría
    .populate({
      path: "AdvisoryId",
      populate: { path: "advisorId", select: "name email" }, // Info del asesor
    })
    .populate("studentId", "name email") // Info del estudiante
    .sort({ createdAt: -1 }); // Ordena por fecha de creación (más recientes primero)
};
exports.findByStudentCode = (codigo) => {
  return User.findOne({ codigo }).select("-password"); // Excluye la contraseña
};

exports.updateUserProfileImage = async (userId, file) => {
  const user = await User.findById(userId);

  if (!user) throw new Error("Usuario no encontrado");

  // Si ya tiene una imagen previa → eliminarla
  if (user.imagePublicId) {
    await cloudinary.uploader.destroy(user.imagePublicId);
  }

  // Subir nueva imagen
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

  // Actualizar usuario
  user.profileImage = uploadResult.secure_url;
  user.imagePublicId = uploadResult.public_id;

  await user.save();

  return {
    profileImage: user.profileImage,
    imagePublicId: user.imagePublicId,
  };
};
