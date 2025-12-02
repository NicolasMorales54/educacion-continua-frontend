const express = require('express');
const cors = require("cors");
const morgan = require("morgan");
const helmet = require("helmet");
const fileUpload = require("express-fileupload");
const path = require("path");

// Rutas

const userRouter = require("./routes/userRoutes.js");



const uploadRoutes = require("./routes/uploadRoutes.js");
const facultyRoutes = require("./routes/facultyRoutes.js");
const entityRoutes = require("./routes/entityRoutes.js");
const projectRoutes = require("./routes/projectRoutes.js");
const projectEntity = require("./routes/projectEntityRoutes.js");
const projectMemberRoutes = require("./routes/projectMemberRoutes");
const commentRoutes = require("./routes/commentRoutes.js");
const statisticsRoutes = require("./routes/statisticsRoutes.js");
const programRoutes = require("./routes/programRoutes.js");
// Swagger
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const swaggerDocument = YAML.load("./src/docs/swagger.yaml");

const config = require("./config/config");
const app = express();

// Middlewares
app.use(cors());
app.use(helmet());
app.use(express.json());

// 👉 habilita express-fileupload
app.use(fileUpload());

// 👉 sirve archivos de la carpeta uploads
app.use("/uploads", express.static(path.join(__dirname, "uploads")));


// Mostrar logs solo en desarrollo
if (config.NODE_ENV !== 'production') {
  app.use(morgan("dev"));
}

// Rutas de tu API
app.use('/user', userRouter);
app.use('/upload', uploadRoutes);
app.use('/faculty', facultyRoutes);
app.use('/entity', entityRoutes);
app.use('/project', projectRoutes);
app.use('/project-entity', projectEntity);
app.use("/project-members", projectMemberRoutes);
app.use("/comments", commentRoutes);
app.use("/statistics", statisticsRoutes);
app.use("/programs", programRoutes);

// Swagger
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Ruta de prueba
app.get("/", (req, res) => {
  res.status(200).send({
    message: "Bienvenido a amigos Siprex API",
    environment: config.NODE_ENV,
  });
});

// Manejo global de errores
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Algo salió mal en el servidor" });
});

module.exports = app;
