export const LEVEL_LABELS = {
  Low: "Cơ bản",
  Mid: "Trung bình",
  High: "Cao",
  Great: "Nâng cao",
  EASY: "Cơ bản",
  MEDIUM: "Trung bình",
  HARD: "Nâng cao",
};

export const LEVEL_OPTIONS = [
  { value: "Low", label: "Cơ bản" },
  { value: "Mid", label: "Trung bình" },
  { value: "High", label: "Cao" },
  { value: "Great", label: "Nâng cao" },
];

export const VOCAB_TYPE_LABELS = {
  NOUN: "Danh từ",
  VERB: "Động từ",
  ADJECTIVE: "Tính từ",
  ADVERB: "Trạng từ",
  PHRASE: "Cụm từ",
  IDIOM: "Thành ngữ",
  PREPOSITION: "Giới từ",
  CONJUNCTION: "Liên từ",
};

export const VOCAB_TYPE_OPTIONS = Object.entries(VOCAB_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export const SKILL_LABELS = {
  READING: "Reading",
  LISTENING: "Listening",
  WRITING: "Writing",
  SPEAKING: "Speaking",
};

export const ROLE_LABELS = {
  ADMIN: "Quản trị viên",
  GIAOVIEN: "Giáo viên",
  USER: "Học viên",
  SYSTEM: "Hệ thống",
};

export const AUDIT_ACTION_OPTIONS = [
  { value: "MODERATION_POLICY_UPDATE", label: "Cập nhật chính sách kiểm duyệt" },
  { value: "COMMISSION_UPDATE", label: "Cập nhật mức hoa hồng" },
  { value: "STUDY_PLANNER_CONFIG_UPDATE", label: "Cập nhật lộ trình học" },
  { value: "FORUM_POST_REVIEW", label: "Kiểm duyệt bài diễn đàn" },
  { value: "USER_ROLE_UPDATE", label: "Thay đổi vai trò người dùng" },
];

export const AUDIT_TARGET_TYPE_OPTIONS = [
  { value: "SystemConfig", label: "Cấu hình hệ thống" },
  { value: "ForumPost", label: "Bài viết diễn đàn" },
  { value: "User", label: "Tài khoản người dùng" },
  { value: "TeacherReview", label: "Chấm bài giáo viên" },
  { value: "Subscription", label: "Gói đăng ký" },
];

export const AUDIT_ACTION_LABELS = Object.fromEntries(
  AUDIT_ACTION_OPTIONS.map((o) => [o.value, o.label]),
);

export const AUDIT_TARGET_TYPE_LABELS = Object.fromEntries(
  AUDIT_TARGET_TYPE_OPTIONS.map((o) => [o.value, o.label]),
);

export const AUDIT_TARGET_ID_LABELS = {
  moderation_policy: "Chính sách kiểm duyệt",
  teacher_review_commission: "Hoa hồng chấm bài",
  study_planner_config: "Cấu hình lộ trình học",
};

export const formatLevel = (level) => {
  if (!level) return "—";
  return LEVEL_LABELS[level] || LEVEL_LABELS[String(level).toUpperCase()] || level;
};

export const formatVocabType = (type) => {
  if (!type) return "—";
  return VOCAB_TYPE_LABELS[String(type).toUpperCase()] || type;
};

export const formatSkill = (skill) => {
  if (!skill) return "—";
  return SKILL_LABELS[String(skill).toUpperCase()] || skill;
};

export const formatRole = (role) => {
  if (!role) return "Hệ thống";
  return ROLE_LABELS[String(role).toUpperCase()] || role;
};

export const formatAuditAction = (action) => AUDIT_ACTION_LABELS[action] || action || "—";

export const formatAuditTargetType = (targetType) =>
  AUDIT_TARGET_TYPE_LABELS[targetType] || targetType || "—";

export const formatAuditTargetId = (targetId) => {
  if (!targetId) return "";
  return AUDIT_TARGET_ID_LABELS[targetId] || targetId;
};
