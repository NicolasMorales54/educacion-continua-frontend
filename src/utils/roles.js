exports.hasRole = (user, allowedRoles = []) => {
  if (!user || !Array.isArray(user.roles)) return false;
  return user.roles.some(r => allowedRoles.includes(r));
};
