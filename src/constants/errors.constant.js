const errorsConstants = {
  inputIdRequired: 'errors.input_Id_required',
  inputRequired: 'errors.input_required',
  invalidDate: 'errors.coaching.invalid_date',
  invalidNumber: 'errors.user.invalid_number',
  serverError: 'errors.server_error',
  unauthorized: 'errors.unauthorized',
  userNotFound: 'errors.user_not_found',
  tokenSucces: 'Inicio de sesión exitoso',
  expiredToken: 'errors.expired_token',
  haventToken: 'errors.havent_token',
  invalidToken: 'errors.invalid_token',
  tokenRequired: 'errors.token_required',
  userNotCreate: 'errors.user_not_create',
  userExist: 'errors.user_exist',
  projectDeleted: 'Project.deleted.successfully',
  projectNotDelete: 'Project.cannot_delete',
  userUpdated: 'User.updated.successfully',
  userDisabled: 'User.disabled.successfully',
  shortPassword: 'password_is_short',

  passwordIncorrect: 'errors.password_incorrect',
  

  userNotEnabled: 'errors.user_not_enabled',

  notFound: 'errors.not_found',

  fileRequired: 'errors.file_required',
  fileNotFound: 'errors.file_not_found',
  
  facultyNotFound: 'Faculty.not_found',
  facultyNotCreate: 'Faculty.not_create',
  facultyExist: 'Faculty.already.exists',
  facultyUpdated: 'Faculty.updated.successfully',
  facultyDeleted: 'Faculty.deleted.successfully',
};

module.exports = {
  errorsConstants,
};
