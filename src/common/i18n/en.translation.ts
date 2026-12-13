export const EN_TRANSLATIONS = {
  // General errors
  'error.internalServerError': 'Internal server error, please try again later',
  'error.badRequest': 'Invalid request',
  'error.unauthorized': 'Authentication is required to perform this action',
  'error.resourceForbidden': 'You do not have permission to perform this action',
  'error.resourceNotFound': 'Requested resource not found',
  'error.tooManyRequests':
    'Too many requests, please try again in a few minutes',
  'error.serviceUnavailable':
    'Service is temporarily unavailable, please try again later',
  'error.requestPayloadValidationError':
    'Invalid request payload, please check your input',
  'error.csrfValidationFailed':
    'Request rejected for security reasons, please reload the page and try again',

  // Auth & User errors
  'error.invalidCredentials': 'Invalid email or password',
  'error.invalidCurrentPassword': 'Current password is incorrect',
  'error.passwordUnchanged':
    'New password must be different from the current password',
  'error.passwordNotSet':
    'Your account does not have a password yet. Please set a password first',
  'error.passwordAlreadySet':
    'Password is already set for this account. Please use change password instead',
  'error.invalidRefreshToken': 'Your session has expired, please sign in again',
  'error.oauthUnsupportedProvider': 'Unsupported OAuth provider',
  'error.oauthAccessDenied': 'Sign-in was canceled or permission was denied',
  'error.oauthInvalidState':
    'OAuth session is invalid or has expired. Please try again',
  'error.oauthEmailNotVerified':
    'Your account email is not verified by the provider',
  'error.oauthCannotUnlinkLastMethod':
    'Cannot unlink your only sign-in method. Please set a password or link another account first',
  'error.invalidOAuthExchangeCode':
    'OAuth sign-in code is invalid or has expired. Please try again',
  'error.oauthAccountNotLinked':
    'This provider is not linked to your account',
  'error.oauthEmailAlreadyRegistered':
    'This email is already registered with a password. Sign in with your password, then link this account in Account Settings',
  'error.oauthAccountAlreadyLinked':
    'This external account is already linked to another user',
  'error.oauthProviderAlreadyLinked':
    'This provider is already linked to your account',
  'error.oauthProviderError':
    'Unable to complete authentication with the external provider. Please try again',
  'error.oauthProviderNotConfigured':
    'This sign-in provider is not configured on the server',
  'error.userNotFound': 'Account not found',
  'error.userAlreadyExists': 'This email address is already in use',
  'error.userDeactivated': 'Your account has been deactivated',
  'error.cannotDeleteSelf': 'You cannot delete your own account',

  // Roles & Permissions errors
  'error.roleNotFound': 'Role not found',
  'error.roleAlreadyExists': 'Role code already exists',
  'error.systemRoleProtected':
    'Default system roles cannot be modified or deleted',
  'error.permissionNotFound':
    'One or more selected permissions were not found',

  // Success responses
  'response.defaultSuccess': 'Request succeeded',
  'response.authRegisterSuccess': 'Account registered successfully',
  'response.authLoginSuccess': 'Signed in successfully',
  'response.authRefreshSuccess': 'Session refreshed successfully',
  'response.authUpdateProfileSuccess': 'Profile updated successfully',
  'response.authSetPasswordSuccess': 'Password set successfully',
  'response.oauthLinkInitSuccess': 'OAuth link request initialized',
  'response.userCreateSuccess': 'User created successfully',
  'response.userUpdateSuccess': 'User updated successfully',
  'response.roleCreateSuccess': 'Role created successfully',
  'response.roleUpdateSuccess': 'Role updated successfully',

  // Validation messages
  'validation.uuidInvalid': 'Invalid UUID format',
  'validation.emailInvalid': 'Invalid email address',
  'validation.emailMaxLength': 'Email must be at most {max} characters',
  'validation.nameString': 'Full name must be a string',
  'validation.nameRequired': 'Please enter your full name',
  'validation.nameMaxLength': 'Full name must be at most {max} characters',
  'validation.passwordString': 'Password must be a string',
  'validation.passwordRequired': 'Please enter a password',
  'validation.passwordMaxLength': 'Password must be at most {max} characters',
  'validation.passwordStrength':
    'Password must be between {min} characters and {maxBytes} UTF-8 bytes, include uppercase, lowercase, and numbers, with no leading or trailing spaces',
  'validation.currentPasswordRequired': 'Please enter your current password',
  'validation.newPasswordString': 'New password must be a string',
  'validation.oauthCodeString': 'OAuth exchange code must be a string',
  'validation.oauthCodeRequired': 'OAuth exchange code is required',
  'validation.oauthCodeMaxLength':
    'OAuth exchange code must be at most {max} characters',
  'validation.descriptionString': 'Description must be a string',
  'validation.descriptionMaxLength':
    'Description must be at most {max} characters',
  'validation.genderInvalid':
    'Invalid gender (only male, female, or other is accepted)',
  'validation.phoneString': 'Phone number must be a string',
  'validation.phoneMaxLength': 'Phone number must be at most {max} characters',
  'validation.phoneInvalid':
    'Invalid phone number (7–20 digits, optional leading +)',
  'validation.dateOfBirthString': 'Date of birth must be a string',
  'validation.dateOfBirthInvalid':
    'Invalid date of birth (expected YYYY-MM-DD format)',
  'validation.dateOfBirthMin':
    'Date of birth must be from year {minYear} onward',
  'validation.dateOfBirthFuture': 'Date of birth cannot be in the future',
  'validation.isActiveBoolean': 'Active status must be a boolean',
  'validation.roleCodesArray': 'Role codes must be an array',
  'validation.roleCodesMinSize': 'At least 1 role must be selected',
  'validation.roleCodesUnique': 'Role codes must not contain duplicates',
  'validation.roleCodesItemString': 'Each role code must be a string',
  'validation.searchString': 'Search keyword must be a string',
  'validation.searchMaxLength':
    'Search keyword must be at most {max} characters',
  'validation.roleFilterString': 'Role filter code must be a string',
  'validation.roleFilterMaxLength':
    'Role filter code must be at most {max} characters',
  'validation.roleCodeString': 'Role code must be a string',
  'validation.roleCodeRequired': 'Please enter a role code',
  'validation.roleCodeMaxLength': 'Role code must be at most {max} characters',
  'validation.roleCodeInvalid':
    'Role code must start with a lowercase letter and contain only lowercase letters, numbers, underscores, or hyphens',
  'validation.roleNameString': 'Role name must be a string',
  'validation.roleNameRequired': 'Please enter a role name',
  'validation.roleNameMaxLength': 'Role name must be at most {max} characters',
  'validation.permissionCodesArray': 'Permission codes must be an array',
  'validation.permissionCodesUnique':
    'Permission codes must not contain duplicates',
  'validation.permissionCodesItemString':
    'Each permission code must be a string',
  'validation.pageInt': 'Page number must be an integer',
  'validation.pageMin': 'Page number must be at least {min}',
  'validation.pageSizeInt': 'Page size must be an integer',
  'validation.pageSizeMin': 'Page size must be at least {min}',
  'validation.pageSizeMax': 'Page size must be at most {max}',
  'validation.nonWhitelistedProperty': 'Field "{property}" is not allowed',

  // Health messages
  'health.databaseNotInitialized': 'Database connection is not initialized',
  'health.databaseHealthCheckFailed':
    'Database connection health check failed',
} as const;
