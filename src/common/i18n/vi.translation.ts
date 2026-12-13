import type { TranslationKey } from './i18n.type.js';

export const VI_TRANSLATIONS = {
  // General errors
  'error.internalServerError': 'Lỗi hệ thống, vui lòng thử lại sau',
  'error.badRequest': 'Yêu cầu không hợp lệ',
  'error.unauthorized': 'Bạn cần đăng nhập để thực hiện thao tác này',
  'error.resourceForbidden': 'Bạn không có quyền thực hiện thao tác này',
  'error.resourceNotFound': 'Không tìm thấy tài nguyên yêu cầu',
  'error.tooManyRequests':
    'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút',
  'error.serviceUnavailable':
    'Dịch vụ tạm thời không khả dụng, vui lòng thử lại sau',
  'error.requestPayloadValidationError':
    'Dữ liệu gửi lên chưa hợp lệ, vui lòng kiểm tra lại',
  'error.csrfValidationFailed':
    'Yêu cầu bị từ chối vì lý do bảo mật, vui lòng tải lại trang và thử lại',

  // Auth & User errors
  'error.invalidCredentials': 'Email hoặc mật khẩu không chính xác',
  'error.invalidCurrentPassword': 'Mật khẩu hiện tại không chính xác',
  'error.passwordUnchanged': 'Mật khẩu mới phải khác mật khẩu hiện tại',
  'error.passwordNotSet':
    'Tài khoản của bạn chưa có mật khẩu. Vui lòng thiết lập mật khẩu trước',
  'error.passwordAlreadySet':
    'Tài khoản đã có mật khẩu. Vui lòng sử dụng chức năng đổi mật khẩu',
  'error.invalidRefreshToken':
    'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
  'error.oauthUnsupportedProvider':
    'Nhà cung cấp đăng nhập không được hỗ trợ',
  'error.oauthAccessDenied': 'Bạn đã hủy đăng nhập hoặc từ chối cấp quyền',
  'error.oauthInvalidState':
    'Phiên xác thực đã hết hạn hoặc không hợp lệ. Vui lòng thử lại',
  'error.oauthEmailNotVerified':
    'Email tài khoản chưa được nhà cung cấp xác minh',
  'error.oauthCannotUnlinkLastMethod':
    'Không thể hủy liên kết phương thức đăng nhập duy nhất. Vui lòng thiết lập mật khẩu hoặc liên kết tài khoản khác trước',
  'error.invalidOAuthExchangeCode':
    'Mã xác thực đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng thử lại',
  'error.oauthAccountNotLinked':
    'Tài khoản của bạn chưa liên kết với nhà cung cấp này',
  'error.oauthEmailAlreadyRegistered':
    'Email này đã được đăng ký bằng mật khẩu. Vui lòng đăng nhập bằng mật khẩu rồi liên kết tài khoản này trong phần Cài đặt tài khoản',
  'error.oauthAccountAlreadyLinked':
    'Tài khoản này đã được liên kết với một người dùng khác',
  'error.oauthProviderAlreadyLinked':
    'Tài khoản của bạn đã liên kết nhà cung cấp này trước đó',
  'error.oauthProviderError':
    'Không thể hoàn tất xác thực với nhà cung cấp bên ngoài. Vui lòng thử lại',
  'error.oauthProviderNotConfigured':
    'Phương thức đăng nhập này chưa được cấu hình trên máy chủ',
  'error.userNotFound': 'Không tìm thấy thông tin tài khoản',
  'error.userAlreadyExists': 'Email này đã được sử dụng',
  'error.userDeactivated': 'Tài khoản của bạn đã bị vô hiệu hóa',
  'error.cannotDeleteSelf': 'Bạn không thể tự xóa tài khoản của chính mình',

  // Roles & Permissions errors
  'error.roleNotFound': 'Không tìm thấy vai trò',
  'error.roleAlreadyExists': 'Mã vai trò đã tồn tại',
  'error.systemRoleProtected':
    'Không thể chỉnh sửa hoặc xóa vai trò mặc định của hệ thống',
  'error.permissionNotFound': 'Không tìm thấy một hoặc nhiều quyền được chọn',

  // Success responses
  'response.defaultSuccess': 'Yêu cầu thành công',
  'response.authRegisterSuccess': 'Đăng ký tài khoản thành công',
  'response.authLoginSuccess': 'Đăng nhập thành công',
  'response.authRefreshSuccess': 'Làm mới phiên đăng nhập thành công',
  'response.authUpdateProfileSuccess': 'Cập nhật thông tin cá nhân thành công',
  'response.authSetPasswordSuccess': 'Thiết lập mật khẩu thành công',
  'response.oauthLinkInitSuccess': 'Khởi tạo liên kết tài khoản thành công',
  'response.userCreateSuccess': 'Tạo người dùng thành công',
  'response.userUpdateSuccess': 'Cập nhật người dùng thành công',
  'response.roleCreateSuccess': 'Tạo vai trò thành công',
  'response.roleUpdateSuccess': 'Cập nhật vai trò thành công',

  // Validation messages
  'validation.uuidInvalid': 'Định dạng mã định danh (UUID) không hợp lệ',
  'validation.emailInvalid': 'Email không đúng định dạng',
  'validation.emailMaxLength': 'Email tối đa {max} ký tự',
  'validation.nameString': 'Họ và tên phải là chuỗi ký tự',
  'validation.nameRequired': 'Vui lòng nhập họ và tên',
  'validation.nameMaxLength': 'Họ và tên tối đa {max} ký tự',
  'validation.passwordString': 'Mật khẩu phải là chuỗi ký tự',
  'validation.passwordRequired': 'Vui lòng nhập mật khẩu',
  'validation.passwordMaxLength': 'Mật khẩu tối đa {max} ký tự',
  'validation.passwordStrength':
    'Mật khẩu phải từ {min} ký tự đến {maxBytes} bytes UTF-8, gồm chữ hoa, chữ thường, chữ số và không có khoảng trắng đầu/cuối',
  'validation.currentPasswordRequired': 'Vui lòng nhập mật khẩu hiện tại',
  'validation.newPasswordString': 'Mật khẩu mới phải là chuỗi ký tự',
  'validation.oauthCodeString': 'Mã xác thực đăng nhập phải là chuỗi ký tự',
  'validation.oauthCodeRequired': 'Vui lòng cung cấp mã xác thực đăng nhập',
  'validation.oauthCodeMaxLength':
    'Mã xác thực đăng nhập tối đa {max} ký tự',
  'validation.descriptionString': 'Mô tả phải là chuỗi ký tự',
  'validation.descriptionMaxLength': 'Mô tả tối đa {max} ký tự',
  'validation.genderInvalid':
    'Giới tính không hợp lệ (chỉ chấp nhận male, female hoặc other)',
  'validation.phoneString': 'Số điện thoại phải là chuỗi ký tự',
  'validation.phoneMaxLength': 'Số điện thoại tối đa {max} ký tự',
  'validation.phoneInvalid':
    'Số điện thoại không hợp lệ (7–20 chữ số, có thể bắt đầu bằng +)',
  'validation.dateOfBirthString': 'Ngày sinh phải là chuỗi ký tự',
  'validation.dateOfBirthInvalid':
    'Ngày sinh không hợp lệ (định dạng YYYY-MM-DD)',
  'validation.dateOfBirthMin': 'Ngày sinh phải từ năm {minYear} trở đi',
  'validation.dateOfBirthFuture': 'Ngày sinh không được lớn hơn ngày hiện tại',
  'validation.isActiveBoolean': 'Trạng thái hoạt động phải là kiểu boolean',
  'validation.roleCodesArray': 'Danh sách mã vai trò phải là một mảng',
  'validation.roleCodesMinSize': 'Phải chọn ít nhất 1 vai trò',
  'validation.roleCodesUnique':
    'Danh sách mã vai trò không được chứa giá trị trùng lặp',
  'validation.roleCodesItemString': 'Mỗi mã vai trò phải là chuỗi ký tự',
  'validation.searchString': 'Từ khóa tìm kiếm phải là chuỗi ký tự',
  'validation.searchMaxLength': 'Từ khóa tìm kiếm tối đa {max} ký tự',
  'validation.roleFilterString': 'Mã vai trò lọc phải là chuỗi ký tự',
  'validation.roleFilterMaxLength': 'Mã vai trò lọc tối đa {max} ký tự',
  'validation.roleCodeString': 'Mã vai trò phải là chuỗi ký tự',
  'validation.roleCodeRequired': 'Vui lòng nhập mã vai trò',
  'validation.roleCodeMaxLength': 'Mã vai trò tối đa {max} ký tự',
  'validation.roleCodeInvalid':
    'Mã vai trò phải bắt đầu bằng chữ cái thường và chỉ gồm chữ thường, chữ số, dấu gạch dưới hoặc gạch ngang',
  'validation.roleNameString': 'Tên vai trò phải là chuỗi ký tự',
  'validation.roleNameRequired': 'Vui lòng nhập tên vai trò',
  'validation.roleNameMaxLength': 'Tên vai trò tối đa {max} ký tự',
  'validation.permissionCodesArray': 'Danh sách mã quyền phải là một mảng',
  'validation.permissionCodesUnique':
    'Danh sách mã quyền không được chứa giá trị trùng lặp',
  'validation.permissionCodesItemString': 'Mỗi mã quyền phải là chuỗi ký tự',
  'validation.pageInt': 'Số trang phải là số nguyên',
  'validation.pageMin': 'Số trang tối thiểu là {min}',
  'validation.pageSizeInt': 'Số phần tử mỗi trang phải là số nguyên',
  'validation.pageSizeMin': 'Số phần tử mỗi trang tối thiểu là {min}',
  'validation.pageSizeMax': 'Số phần tử mỗi trang tối đa là {max}',
  'validation.nonWhitelistedProperty':
    'Trường "{property}" không được phép gửi lên',

  // Health messages
  'health.databaseNotInitialized':
    'Kết nối cơ sở dữ liệu chưa được khởi tạo',
  'health.databaseHealthCheckFailed':
    'Kiểm tra kết nối cơ sở dữ liệu thất bại',
} as const satisfies Record<TranslationKey, string>;
