import {
  MAX_PAGE_SIZE,
  MIN_PAGE,
  MIN_PAGE_SIZE,
} from './pagination.constant.js';
import {
  ROLE_CODE_MAX_LENGTH,
  ROLE_NAME_MAX_LENGTH,
} from './rbac.constant.js';
import {
  DATE_OF_BIRTH_MIN_YEAR,
  DESCRIPTION_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_BYTES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PHONE_MAX_LENGTH,
} from './user.constant.js';

export const VALIDATION_MESSAGE = {
  UUID_INVALID: 'Định dạng mã định danh (UUID) không hợp lệ',
  EMAIL_INVALID: 'Email không đúng định dạng',
  EMAIL_MAX_LENGTH: `Email tối đa ${EMAIL_MAX_LENGTH} ký tự`,
  NAME_STRING: 'Họ và tên phải là chuỗi ký tự',
  NAME_REQUIRED: 'Vui lòng nhập họ và tên',
  NAME_MAX_LENGTH: `Họ và tên tối đa ${NAME_MAX_LENGTH} ký tự`,
  PASSWORD_STRING: 'Mật khẩu phải là chuỗi ký tự',
  PASSWORD_REQUIRED: 'Vui lòng nhập mật khẩu',
  PASSWORD_MAX_LENGTH: `Mật khẩu tối đa ${PASSWORD_MAX_LENGTH} ký tự`,
  PASSWORD_STRENGTH: `Mật khẩu phải từ ${PASSWORD_MIN_LENGTH} ký tự đến ${PASSWORD_MAX_BYTES} bytes UTF-8, gồm chữ hoa, chữ thường, chữ số và không có khoảng trắng đầu/cuối`,
  CURRENT_PASSWORD_REQUIRED: 'Vui lòng nhập mật khẩu hiện tại',
  NEW_PASSWORD_STRING: 'Mật khẩu mới phải là chuỗi ký tự',
  DESCRIPTION_STRING: 'Mô tả phải là chuỗi ký tự',
  DESCRIPTION_MAX_LENGTH: `Mô tả tối đa ${DESCRIPTION_MAX_LENGTH} ký tự`,
  GENDER_INVALID:
    'Giới tính không hợp lệ (chỉ chấp nhận male, female hoặc other)',
  PHONE_STRING: 'Số điện thoại phải là chuỗi ký tự',
  PHONE_MAX_LENGTH: `Số điện thoại tối đa ${PHONE_MAX_LENGTH} ký tự`,
  DATE_OF_BIRTH_STRING: 'Ngày sinh phải là chuỗi ký tự',
  DATE_OF_BIRTH_INVALID: 'Ngày sinh không hợp lệ (định dạng YYYY-MM-DD)',
  DATE_OF_BIRTH_MIN: `Ngày sinh phải từ năm ${DATE_OF_BIRTH_MIN_YEAR} trở đi`,
  DATE_OF_BIRTH_FUTURE: 'Ngày sinh không được lớn hơn ngày hiện tại',
  IS_ACTIVE_BOOLEAN: 'Trạng thái hoạt động phải là kiểu boolean',
  ROLE_CODES_ARRAY: 'Danh sách mã vai trò phải là một mảng',
  ROLE_CODES_MIN_SIZE: 'Phải chọn ít nhất 1 vai trò',
  ROLE_CODES_UNIQUE: 'Danh sách mã vai trò không được chứa giá trị trùng lặp',
  ROLE_CODES_ITEM_STRING: 'Mỗi mã vai trò phải là chuỗi ký tự',
  SEARCH_STRING: 'Từ khóa tìm kiếm phải là chuỗi ký tự',
  SEARCH_MAX_LENGTH: `Từ khóa tìm kiếm tối đa ${EMAIL_MAX_LENGTH} ký tự`,
  ROLE_FILTER_STRING: 'Mã vai trò lọc phải là chuỗi ký tự',
  ROLE_FILTER_MAX_LENGTH: `Mã vai trò lọc tối đa ${ROLE_CODE_MAX_LENGTH} ký tự`,
  ROLE_CODE_STRING: 'Mã vai trò phải là chuỗi ký tự',
  ROLE_CODE_REQUIRED: 'Vui lòng nhập mã vai trò',
  ROLE_CODE_MAX_LENGTH: `Mã vai trò tối đa ${ROLE_CODE_MAX_LENGTH} ký tự`,
  ROLE_CODE_INVALID:
    'Mã vai trò phải bắt đầu bằng chữ cái thường và chỉ gồm chữ thường, chữ số, dấu gạch dưới hoặc gạch ngang',
  ROLE_NAME_STRING: 'Tên vai trò phải là chuỗi ký tự',
  ROLE_NAME_REQUIRED: 'Vui lòng nhập tên vai trò',
  ROLE_NAME_MAX_LENGTH: `Tên vai trò tối đa ${ROLE_NAME_MAX_LENGTH} ký tự`,
  PERMISSION_CODES_ARRAY: 'Danh sách mã quyền phải là một mảng',
  PERMISSION_CODES_UNIQUE:
    'Danh sách mã quyền không được chứa giá trị trùng lặp',
  PERMISSION_CODES_ITEM_STRING: 'Mỗi mã quyền phải là chuỗi ký tự',
  PAGE_INT: 'Số trang phải là số nguyên',
  PAGE_MIN: `Số trang tối thiểu là ${MIN_PAGE}`,
  PAGE_SIZE_INT: 'Số phần tử mỗi trang phải là số nguyên',
  PAGE_SIZE_MIN: `Số phần tử mỗi trang tối thiểu là ${MIN_PAGE_SIZE}`,
  PAGE_SIZE_MAX: `Số phần tử mỗi trang tối đa là ${MAX_PAGE_SIZE}`,
} as const;

export function buildNonWhitelistedPropertyMessage(
  propertyPath: string,
): string {
  return `Trường "${propertyPath}" không được phép gửi lên`;
}
