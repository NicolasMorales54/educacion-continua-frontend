// src/constants/userEnums.js
const normalizeRow = (row) => ({
  codigo: row["Código"] || row["codigo"] || row["Codigo"],
  tipo_documento: row["Tipo Documento"] || row["tipo_documento"],
  dni: row["DNI"] || row["dni"],
  firstName: row["Primer Nombre"] || row["firstName"],
  secondName: row["Segundo Nombre"] || row["secondName"],
  firstLastName: row["Primer Apellido"] || row["firstLastName"],
  secondLastName: row["Segundo Apellido"] || row["secondLastName"],
  celular: row["Celular"] || row["celular"],
  email: row["Correo"] || row["email"],
  password: row["Contraseña"] || row["password"] || "123456",
  roles: String(row["Rol"] || row["role"] || "docente")
    .split(",")
    .map((r) => r.trim()),
  academic_program: row["Programa Académico"] || row["academic_program"],
  faculty: row["Facultad"] || row["faculty"],
  grupo_investigacion: row["Grupo Investigación"] || row["grupo_investigacion"],
  institucion:
    row["Institución"] ||
    row["institucion"] ||
    "Universidad Francisco de Paula Santander",
  dateofBirth: row["Fecha Nacimiento"] || row["dateofBirth"],
  dateofExpedition: row["Fecha Expedición"] || row["dateofExpedition"],
  placeofExpedition: row["Lugar Expedición"] || row["placeofExpedition"],
  civilStatus: row["Estado Civil"] || row["civilStatus"],
  direction: row["Dirección"] || row["direction"],
});

module.exports = {
  normalizeRow
};
