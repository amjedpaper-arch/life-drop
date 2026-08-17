// error-messages.js
const ERROR_MESSAGES = {
  /* ── Email/password signup & login ── */
  'auth/email-already-in-use'        : 'هذا البريد الإلكتروني مسجل مسبقًا.',
  'auth/invalid-email'               : 'يرجى إدخال بريد إلكتروني صالح.',
  'auth/missing-email'               : 'يرجى إدخال بريدك الإلكتروني.',
  'auth/weak-password'               : 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
  'auth/missing-password'            : 'كلمة المرور مطلوبة.',
  'auth/wrong-password'              : 'كلمة المرور غير صحيحة، حاول مرة أخرى.',
  'auth/invalid-password'            : 'كلمة المرور غير صحيحة، حاول مرة أخرى.',
  'auth/invalid-login-credentials'   : 'البريد الإلكتروني أو كلمة المرور غير صحيحين.',
  'auth/invalid-credential'          : 'بيانات تسجيل الدخول غير صالحة أو منتهية. حاول مرة أخرى.',
  'auth/user-not-found'              : 'الحساب غير موجود، يرجى التسجيل أولًا.',
  'auth/user-disabled'               : 'تم تعطيل هذا الحساب. تواصل مع الدعم.',
  'auth/operation-not-allowed'       : 'طريقة تسجيل الدخول هذه غير مفعلة لهذا المشروع.',
  'auth/requires-recent-login'       : 'يرجى تسجيل الدخول مرة أخرى للمتابعة.',
  'auth/too-many-requests'           : 'محاولات كثيرة جدًا، حاول مرة أخرى بعد دقيقة.',
  'auth/network-request-failed'      : 'خطأ في الشبكة، تحقق من الاتصال.',
  'auth/internal-error'              : 'حدث خطأ داخلي، حاول مرة أخرى.',

  /* ── Email verification / action links ── */
  'auth/email-not-verified'          : 'يرجى تفعيل بريدك الإلكتروني قبل المتابعة.',
  'auth/expired-action-code'         : 'انتهت صلاحية هذا الرابط. اطلب رابطًا جديدًا.',
  'auth/invalid-action-code'         : 'هذا الرابط غير صالح. اطلب رابطًا جديدًا.',

  /* ── OAuth (Google, etc.) ── */
  'auth/popup-blocked'               : 'منع المتصفح نافذة تسجيل الدخول.',
  'auth/popup-closed-by-user'        : 'تم إغلاق نافذة تسجيل الدخول قبل الإكمال.',
  'auth/cancelled-popup-request'     : 'توجد عملية تسجيل دخول أخرى قيد التنفيذ.',
  'auth/account-exists-with-different-credential':
                                       'هذا البريد الإلكتروني مرتبط بطريقة تسجيل دخول أخرى.',
  'auth/credential-already-in-use'   : 'بيانات الاعتماد هذه مرتبطة بحساب آخر.',

  /* ── Phone / OTP (in case you add it later) ── */
  'auth/invalid-phone-number'        : 'أدخل رقم هاتف صالحًا.',
  'auth/quota-exceeded'              : 'تم تجاوز حد رسائل SMS. حاول لاحقًا.',
  'auth/invalid-verification-code'   : 'رمز التحقق غير صالح.',
  'auth/invalid-verification-id'     : 'معرّف التحقق غير صالح.',

  /* ── Realtime Database ── */
  'database/permission-denied'       : 'ليست لديك صلاحية لتنفيذ هذا الإجراء.',
  'database/network-error'           : 'خطأ في الشبكة، تحقق من الاتصال.',
  'database/expired-token'           : 'انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى.',

  /* ── Catch-all ── */
  default                            : 'حدث خطأ ما، يرجى المحاولة مرة أخرى.'
};

/**
 * Turns a raw FirebaseError (or anything) into a friendly text.
 * Accepts either an Error-like object with `.code` or a string code.
 * @param {any} err
 * @returns {string}
 */
export function humanFirebaseError (err) {
  if (!err) return ERROR_MESSAGES.default;
  const code = typeof err === 'string' ? err : err.code;
  return (code && ERROR_MESSAGES[code]) || ERROR_MESSAGES.default;
}

/* Optional: custom Error you can `throw` */
export class FriendlyFirebaseError extends Error {
  /**
   * @param {any} firebaseErr
   */
  constructor (firebaseErr) {
    super(humanFirebaseError(firebaseErr));
    this.name = 'FriendlyFirebaseError';
    this.raw  = firebaseErr; // keep original for logging
    // expose code for consumers if provided
    this.code = typeof firebaseErr === 'string' ? firebaseErr : firebaseErr?.code;
  }
}

export { ERROR_MESSAGES };
