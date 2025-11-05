const Entity = require("../models/Entity");
const { errorsConstants } = require("../constants/errors.constant");

exports.createEntity = async (
  name,
  nit,
  typeEntity,
  sector,
  representative,
  contactEmail,
  contactPhone,
  address,
  city,
  country,
  website
) => {
const existing = await Entity.findOne({ nit });
  if (existing) throw new Error(errorsConstants.entityExist || "Entity already exists");
  
  const created = new Entity({
    name,
    nit,
    typeEntity,
    sector,
    representative,
    contactEmail,
    contactPhone,
    address,
    city,
    country,
    website,
  });

  return await created.save();
};

exports.getAllEntities = async (q) => {
  const filter = q
    ? {
        $or: [
          { name: { $regex: q, $options: "i" } },
          { nit: { $regex: q, $options: "i" } },
        ],
      }
    : {};

  return await Entity.find(filter).sort({ createdAt: -1 });
};

exports.toggleEntityActive = async (id) => {
  const entity = await Entity.findById(id);
  if (!entity) throw new Error(errorsConstants.entityNotFound || "Entity not found");
  entity.active = !entity.active;
  await entity.save();
  return entity;
};

exports.getAll = async () => {
  return await Entity.find();
};

exports.getEntityById = async (id) => {
  return await Entity.findById(id);
};

exports.updateEntity = async (id, data) => {
  return await Entity.findByIdAndUpdate(id, data, { new: true });
};

exports.deleteEntity = async (id) => {
  const doc = await Entity.findByIdAndDelete(id);
  if (!doc)
    throw new Error(errorsConstants.entityNotFound || "Entity not found");
  return doc;
};
