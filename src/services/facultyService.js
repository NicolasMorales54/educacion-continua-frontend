const Faculty = require("../models/Faculty");
const { errorsConstants } = require("../constants/errors.constant");

exports.createFaculty = async (data) => {
  try {
    const existing = await Faculty.findOne({ code: data.code });
    if (existing) return errorsConstants.facultyExist;

    const faculty = new Faculty(data);
    const created = await faculty.save();
    return created;
  } catch (error) {
    throw new Error(error);
  }
};

exports.getAllFaculties = async () => {
  return await Faculty.find({ deleted: false })
    .sort({ createdAt: -1 })
    .populate({
      path: "decano",
      select: "name email", // <--- propiedad correcta
    });
};

exports.getFacultyById = async (id) => {
  return await Faculty.findById(id);
};

exports.updateFaculty = async (id, data) => {
  const updated = await Faculty.findByIdAndUpdate(id, data, { new: true });
  if (!updated) throw new Error(errorsConstants.facultyNotFound);
  return updated;
};

exports.toggleFacultyActive = async (id) => {
  const faculty = await Faculty.findById(id);
  if (!faculty) return errorsConstants.facultyNotFound;
  faculty.active = !faculty.active;
  await faculty.save();
  return faculty;
};

exports.deleteFaculty = async (id) => {
  const removed = await Faculty.findByIdAndUpdate(id, { deleted: true }, { new: true });
  if (!removed) throw new Error(errorsConstants.facultyNotFound);
  return removed;
};
