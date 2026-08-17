<template>
  <div id="register-section" class="min-vh-100 d-flex align-items-center">
    <div class="container">
      <div class="row justify-content-center">
        <div class="col-md-5">
          <div class="card p-4 border-0 brand-shadow">
            <div class="p-1">
              <div id="recaptcha-container"></div>
              <div class="text-center mb-4 mt-0">
                <h1 class="display-6 text-primary">
                  <img src="/assets/img/logo.png" alt="شعار Life Drop" height="50" />Life
                  <span class="text-secondary">Drop</span>
                </h1>
                <p class="h4 mt-0">إنشاء حساب</p>
              </div>
              <div class="d-flex justify-content-center gap-2 mb-3">
                <button
                  type="button"
                  class="btn btn-sm"
                  :class="registerMode === 'email' ? 'btn-primary' : 'btn-outline-primary text-dark'"
                  @click="setRegisterMode('email')"
                >
                  البريد الإلكتروني
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  :class="registerMode === 'phone' ? 'btn-primary' : 'btn-outline-primary text-dark'"
                  @click="setRegisterMode('phone')"
                >
                  رقم الهاتف
                </button>
              </div>

              <!-- الخطوة 1 -->
              <form v-if="step === 1" @submit.prevent="submitStep1" novalidate>
                <template v-if="!isGoogleUser">
                  <template v-if="registerMode === 'email'">
                    <div class="mb-2">
                      <input
                        type="email"
                        v-model.trim="email"
                        @input="emailServerMsg = ''; emailTouched = true"
                        placeholder="البريد الإلكتروني"
                        class="form-control"
                        :class="{ 'is-invalid': emailTouched && (!isEmailValid || !!emailServerMsg) }"
                        @blur="emailTouched = true"
                        autocomplete="username"
                        required
                      />
                      <div v-if="emailTouched && !isEmailValid" class="invalid-feedback d-block">
                        بريد غير صالح (يجب أن يكون @gmail أو @outlook أو @hotmail)
                      </div>
                      <div v-if="emailTouched && emailServerMsg" class="invalid-feedback d-block">
                        {{ emailServerMsg }}
                      </div>
                    </div>

                    <div class="mb-2">
                      <input
                        type="text"
                        v-model.trim="userName"
                        @input="userNameServerMsg = ''; userNameTouched = true"
                        placeholder="اسم المستخدم (2–15 حرفًا، مسافات مسموحة)"
                        class="form-control"
                        :class="{ 'is-invalid': userNameTouched && (!isUserNameValid || !!userNameServerMsg) }"
                        @blur="userNameTouched = true"
                        required
                      />
                      <div v-if="userNameTouched && !isUserNameValid" class="invalid-feedback d-block">
                        من 2 إلى 15 حرفًا أو رقمًا، ويمكن أن يحتوي على مسافات وشرطة أو سطر سفلي.
                      </div>
                      <div v-if="userNameTouched && userNameServerMsg" class="invalid-feedback d-block">
                        {{ userNameServerMsg }}
                      </div>
                    </div>

                    <div class="mb-2">
                      <div :class="['pwd-wrapper', { invalid: pwTouched && !isPasswordValid }]">
                        <input
                          :type="showPw ? 'text' : 'password'"
                          v-model="password"
                          placeholder="كلمة المرور (6–20 رقمًا)"
                          class="form-control pwd-input"
                          @input="pwTouched = true"
                          @blur="pwTouched = true"
                          autocomplete="new-password"
                          required
                        />
                        <i :class="['pwd-icon', showPw ? 'fas fa-eye' : 'fas fa-eye-slash']" @click="showPw = !showPw" />
                      </div>
                      <div v-if="pwTouched && !isPasswordValid" class="invalid-feedback d-block">
                        يجب أن تكون كلمة المرور من 6 إلى 20 رقمًا فقط.
                      </div>
                    </div>

                    <div class="mb-2">
                      <div :class="['pwd-wrapper', { invalid: confirmTouched && confirmInvalid }]">
                        <input
                          :type="showPw2 ? 'text' : 'password'"
                          v-model="confirm"
                          placeholder="تأكيد كلمة المرور"
                          class="form-control pwd-input"
                          @input="confirmTouched = true"
                          @blur="confirmTouched = true"
                          autocomplete="new-password"
                          required
                        />
                        <i :class="['pwd-icon', showPw2 ? 'fas fa-eye' : 'fas fa-eye-slash']" @click="showPw2 = !showPw2" />
                      </div>
                      <div v-if="confirmTouched && confirmInvalid" class="invalid-feedback d-block">
                        كلمتا المرور غير متطابقتين.
                      </div>
                    </div>
                  </template>

                  <template v-if="registerMode === 'phone'">
                    <div class="mb-2">
                      <VueTelInput
                        v-model="authPhoneDisplay"
                        class="ld-vti"
                        :class="{ 'is-invalid': authPhoneTouched && !isAuthPhoneValid }"
                        defaultCountry="YE"
                        :onlyCountries="['YE']"
                        :preferredCountries="['YE']"
                        mode="national"
                        :validCharactersOnly="true"
                        :dropdownOptions="{ showFlags: true }"
                        :inputOptions="{ placeholder: '7XXXXXXXX', autocomplete: 'tel', maxlength: 9, inputmode: 'numeric' }"
                        @focus="prefillAuthPhone"
                        @input="force05FormatAuth(); authPhoneTouched = true"
                        @validate="onAuthPhoneValidate"
                        @blur="authPhoneTouched = true"
                      />
                      <div v-if="authPhoneTouched && !isAuthPhoneValid" class="invalid-feedback d-block">
                        يجب أن يبدأ بـ <strong>7</strong> وأن يكون <strong>9 أرقام</strong> بالضبط.
                      </div>
                    </div>

                    <div class="mb-2">
                      <input
                        type="text"
                        v-model.trim="userName"
                        @input="userNameServerMsg = ''; userNameTouched = true"
                        placeholder="اسم المستخدم (2–15 حرفًا، مسافات مسموحة)"
                        class="form-control"
                        :class="{ 'is-invalid': userNameTouched && (!isUserNameValid || !!userNameServerMsg) }"
                        @blur="userNameTouched = true"
                        required
                      />
                      <div v-if="userNameTouched && !isUserNameValid" class="invalid-feedback d-block">
                        من 2 إلى 15 حرفًا أو رقمًا، ويمكن أن يحتوي على مسافات وشرطة أو سطر سفلي.
                      </div>
                      <div v-if="userNameTouched && userNameServerMsg" class="invalid-feedback d-block">
                        {{ userNameServerMsg }}
                      </div>
                    </div>

                    <div class="mb-2" v-if="smsSent">
                      <div class="pwd-wrapper">
                        <input
                          type="text"
                          v-model.trim="smsCode"
                          placeholder="رمز التحقق من الرسائل القصيرة"
                          class="form-control pwd-input"
                          @input="smsCodeTouched = true"
                          @blur="smsCodeTouched = true"
                          autocomplete="one-time-code"
                        />
                      </div>
                      <div v-if="smsCodeTouched && !smsCode.trim()" class="invalid-feedback d-block">
                        يرجى إدخال رمز التحقق.
                      </div>
                      <div v-if="authPhoneError" class="invalid-feedback d-block">
                        {{ authPhoneError }}
                      </div>
                    </div>
                  </template>

                  <div class="mb-3">
                    <select
                      v-model="role"
                      class="form-select"
                      :class="{ 'is-invalid': roleTouched && !role }"
                      @change="roleTouched = true"
                      required
                    >
                      <option value="" disabled>اختر نوع المستخدم</option>
                      <option value="donor">متبرع</option>
                      <option value="hospital">مستشفى</option>
                    </select>
                    <div v-if="roleTouched && !role" class="invalid-feedback d-block">
                      يرجى اختيار نوع المستخدم.
                    </div>
                  </div>

                  <div class="d-flex justify-content-center mb-3">
                    <button
                      class="btn btn-primary w-50 px-4 py-2 border-primary text-white"
                      :disabled="busy || !canSubmitEmailFlow"
                      :aria-busy="busy ? 'true' : 'false'"
                      type="submit"
                    >
                      <span v-if="!busy">تسجيل</span>
                      <span v-else class="d-inline-flex align-items-center gap-2" aria-live="polite">
                        <span>جارٍ المعالجة…</span>
                        <i class="fas fa-spinner fa-spin text-white" style="font-size:16px" aria-hidden="true"></i>
                      </span>
                    </button>
                  </div>
                </template>

                <div class="text-center small mt-2 align-items-center mb-3">
                  <div>
                    <span class="small text-body">لديك حساب بالفعل؟</span>
                    <RouterLink to="/login" class="small text-decoration-underline text-primary ms-1">تسجيل الدخول</RouterLink>
                  </div>
                </div>

                <hr class="my-0" />
                <p class="text-center my-1" style="font-size:.75rem; color:#000000">أو</p>
                <button
                  type="button"
                  class="btn btn-outline-primary w-100 d-flex align-items-center justify-content-center gap-2"
                  @click="googleSignup"
                  :disabled="busy || loadingGoogle"
                  :aria-busy="loadingGoogle ? 'true' : 'false'"
                >
                  <img src="/assets/img/google.png" height="18" alt="أيقونة Google" />
                  <span v-if="!loadingGoogle">التسجيل عبر Google</span>
                  <span v-else class="d-inline-flex align-items-center gap-2" aria-live="polite">
                    <span>جارٍ الاتصال…</span>
                    <i class="fas fa-spinner fa-spin" style="font-size:16px" aria-hidden="true"></i>
                  </span>
                </button>
              </form>

              <!-- الخطوة 2 -->
              <form v-else @submit.prevent="finish" novalidate>
                <div class="mb-3" v-if="isGoogleUser">
                  <input type="email" v-model="email" class="form-control" readonly aria-readonly="true" placeholder="البريد الإلكتروني" />
                </div>

                <div class="mb-3" v-if="isGoogleUser || !role">
                  <select
                    v-model="role"
                    class="form-select"
                    :class="{ 'is-invalid': roleTouched && !role }"
                    @change="roleTouched = true"
                    required
                  >
                    <option value="" disabled>اختر نوع المستخدم</option>
                    <option value="donor">متبرع</option>
                    <option value="hospital">مستشفى</option>
                  </select>
                  <div v-if="roleTouched && !role" class="invalid-feedback d-block">
                    يرجى اختيار نوع المستخدم.
                  </div>
                </div>

                <template v-if="role === 'hospital'">
                  <div class="mb-3">
                    <input
                      v-model.trim="hospitalName"
                      @input="normalizeHospitalName(); hospitalNameTouched = true"
                      @blur="hospitalNameTouched = true"
                      placeholder="اسم المستشفى"
                      class="form-control"
                      :class="{ 'is-invalid': hospitalNameTouched && !isHospitalNameValid }"
                      required
                    />
                    <div v-if="hospitalNameTouched && !isHospitalNameValid" class="invalid-feedback d-block">
                      من 3–80 حرفًا، ويمكن أرقام ومسافات و - و &amp; ( ) . , ' .
                    </div>
                  </div>

                  <div class="mb-3">
                    <input
                      v-model.trim="hospitalAddress"
                      @blur="hospitalAddressTouched = true"
                      @input="hospitalAddressTouched = true"
                      placeholder="عنوان المستشفى"
                      class="form-control"
                      :class="{ 'is-invalid': hospitalAddressTouched && !hospitalAddress.trim() }"
                      required
                    />
                    <div v-if="hospitalAddressTouched && !hospitalAddress.trim()" class="invalid-feedback d-block">
                      عنوان المستشفى مطلوب.
                    </div>
                  </div>

                  <div class="mb-3">
                    <input
                      v-model.trim="hospitalPhone"
                      @input="digitsOnlyHospitalPhone(); hospitalPhoneServerMsg = ''; hospitalPhoneTouched = true"
                      @blur="hospitalPhoneTouched = true"
                      placeholder="هاتف المستشفى"
                      class="form-control"
                      :class="{ 'is-invalid': hospitalPhoneTouched && (!isHospitalPhoneValid || !!hospitalPhoneServerMsg) }"
                      required
                    />
                    <div v-if="hospitalPhoneTouched && !isHospitalPhoneValid" class="invalid-feedback d-block">
                      استخدم رقمًا يمنيًا صحيحًا للمستشفى: <strong>7XXXXXXXX</strong>.
                    </div>
                    <div v-if="hospitalPhoneTouched && hospitalPhoneServerMsg" class="invalid-feedback d-block">
                      {{ hospitalPhoneServerMsg }}
                    </div>
                  </div>
                </template>

                <template v-else-if="role === 'donor'">
                  <div class="mb-3">
                    <VueTelInput
                      v-model="phoneDisplay"
                      class="ld-vti"
                      :class="{ 'is-invalid': phoneTouched && !isPhoneValid }"
                      defaultCountry="YE"
                      :onlyCountries="['YE']"
                      :preferredCountries="['YE']"
                      mode="national"
                      :validCharactersOnly="true"
                      :dropdownOptions="{ showFlags: true }"
                      :inputOptions="{ placeholder: '7XXXXXXXX', autocomplete: 'tel', maxlength: 9, inputmode: 'numeric' }"
                      @focus="prefill05"
                      @input="force05Format(); phoneTouched = true"
                      @validate="onPhoneValidate"
                      @blur="phoneTouched = true"
                    />
                    <div v-if="phoneTouched && !isPhoneValid" class="invalid-feedback d-block">
                      يجب أن يبدأ بـ <strong>7</strong> وأن يكون <strong>9 أرقام</strong> بالضبط.
                    </div>
                  </div>

                  <div class="mb-3">
                    <input
                      :type="dobInputType"
                      v-model="dob"
                      :min="minDob"
                      :max="maxDob"
                      class="form-control"
                      placeholder="تاريخ الميلاد"
                      title="تاريخ الميلاد"
                      :class="{ 'is-invalid': dobTouched && !isDobValid }"
                      @focus="dobInputType = 'date'"
                      @blur="onDobBlur"
                      required
                    />
                    <div v-if="dobTouched && !isDobValid" class="invalid-feedback d-block">
                      يجب أن يكون عمرك بين 15 و 60 سنة.
                    </div>
                  </div>

                  <div class="mb-3">
                    <label class="form-label small text-primary mb-1">هل لديك أي أمراض مزمنة؟</label>
                    <select
                      v-model="chronicDiseases"
                      class="form-select"
                      :class="{ 'is-invalid': chronicTouched && (!isChronicAnswered || !isChronicEligible) }"
                      @change="chronicTouched = true"
                      required
                    >
                      <option value="" disabled>اختر خيارًا</option>
                      <option value="no">لا</option>
                      <option value="yes">نعم</option>
                    </select>
                    <div v-if="chronicTouched && !isChronicAnswered" class="invalid-feedback d-block">
                      يرجى اختيار نعم أو لا.
                    </div>
                    <div v-else-if="chronicTouched && !isChronicEligible" class="invalid-feedback d-block">
                      عذرًا، لا يمكن قبول المتبرعين المصابين بأمراض مزمنة.
                    </div>
                  </div>

                  <div class="mb-3" v-if="chronicDiseases === 'yes'">
                    <label class="form-label small text-primary mb-1">اختر الأمراض المزمنة (متعدد)</label>
                    <div class="d-flex flex-wrap gap-2">
                      <div v-for="d in chronicDiseaseOptions" :key="d" class="form-check form-check-inline m-0">
                        <input
                          class="form-check-input"
                          type="checkbox"
                          :id="`disease-${d}`"
                          :value="d"
                          v-model="chronicDiseaseList"
                          @change="chronicListTouched = true"
                        />
                        <label class="form-check-label small" :for="`disease-${d}`">{{ d }}</label>
                      </div>
                    </div>

                    <div class="mt-2">
                      <input
                        v-model.trim="chronicDiseaseOther"
                        class="form-control"
                        placeholder="أخرى (اختياري) — اكتب ثم اضغط إضافة"
                        @input="chronicListTouched = true"
                      />
                      <button
                        type="button"
                        class="btn btn-outline-primary btn-sm mt-2"
                        @click="addOtherDisease"
                        :disabled="!chronicDiseaseOther.trim()"
                      >
                        إضافة
                      </button>
                    </div>

                    <div v-if="chronicListTouched && chronicDiseaseList.length === 0" class="invalid-feedback d-block">
                      يرجى اختيار مرض واحد على الأقل (أو إضافة قيمة “أخرى”).
                    </div>

                    <div v-if="chronicDiseaseList.length" class="small text-muted mt-2">
                      المحدد: {{ chronicDiseaseList.join(', ') }}
                    </div>
                  </div>

                  <div class="mb-3">
                    <input
                      type="number"
                      v-model="hemoglobin"
                      class="form-control"
                      placeholder="مستوى الهيموغلوبين (12–15)"
                      min="12"
                      max="15"
                      step="0.1"
                      inputmode="decimal"
                      :class="{ 'is-invalid': hbTouched && !isHbValid }"
                      @input="sanitizeHb(); hbTouched = true"
                      @blur="hbTouched = true"
                      required
                    />
                    <div v-if="hbTouched && !isHbValid" class="invalid-feedback d-block">
                      يجب أن يكون الهيموغلوبين بين <strong>12</strong> و <strong>15</strong>.
                    </div>
                  </div>

                  <div class="mb-3">
                    <input
                      type="number"
                      v-model="weightKg"
                      class="form-control"
                      placeholder="الوزن (كجم) 50–150"
                      min="50"
                      max="150"
                      step="0.1"
                      inputmode="decimal"
                      :class="{ 'is-invalid': weightTouched && !isWeightValid }"
                      @input="sanitizeWeight(); weightTouched = true"
                      @blur="weightTouched = true"
                      required
                    />
                    <div v-if="weightTouched && !isWeightValid" class="invalid-feedback d-block">
                      يجب أن يكون الوزن بين <strong>50</strong> و <strong>150</strong> كجم.
                    </div>
                  </div>

                  <div class="mb-3">
                    <select v-model="bloodType" class="form-select" required>
                      <option value="" disabled>اختر فصيلة الدم</option>
                      <option v-for="b in bloodTypes" :key="b">{{ b }}</option>
                    </select>
                  </div>

                  <div class="mb-3">
                    <input
                      v-model.trim="donorAddress"
                      @blur="donorAddressTouched = true"
                      @input="donorAddressTouched = true"
                      placeholder="العنوان"
                      class="form-control"
                      :class="{ 'is-invalid': donorAddressTouched && !donorAddress.trim() }"
                      required
                    />
                    <div v-if="donorAddressTouched && !donorAddress.trim()" class="invalid-feedback d-block">
                      العنوان مطلوب.
                    </div>
                  </div>
                </template>

                <div class="d-flex justify-content-center">
                  <button
                    class="btn btn-primary w-50 px-4 py-2 border-primary text-white"
                    :disabled="submitting"
                    :aria-busy="submitting ? 'true' : 'false'"
                    type="submit"
                  >
                    <span v-if="!submitting">إنهاء</span>
                    <span v-else class="d-inline-flex align-items-center gap-2" aria-live="polite">
                      <span>جارٍ الحفظ…</span>
                      <i class="fas fa-spinner fa-spin text-white" style="font-size:16px" aria-hidden="true"></i>
                    </span>
                  </button>
                </div>

                <hr class="my-2" />
                <p class="text-center my-1" style="font-size:.75rem; color:#000000">أو</p>
                <button
                  type="button"
                  class="btn btn-outline-primary w-100 d-flex align-items-center justify-content-center gap-2"
                  @click="googleSignup"
                  :disabled="busy || loadingGoogle"
                  :aria-busy="loadingGoogle ? 'true' : 'false'"
                >
                  <img src="/assets/img/google.png" height="18" alt="أيقونة Google" />
                  <span v-if="!loadingGoogle">التسجيل عبر Google</span>
                  <span v-else class="d-inline-flex align-items-center gap-2" aria-live="polite">
                    <span>جارٍ الاتصال…</span>
                    <i class="fas fa-spinner fa-spin" style="font-size:16px" aria-hidden="true"></i>
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useToast } from 'vue-toastification'
import { useRouter } from 'vue-router'
import { VueTelInput } from 'vue-tel-input'
import 'vue-tel-input/vue-tel-input.css'
import {
  auth,
  signUpWithEmailAndPassword,
  loginWithEmailAndPassword,
  sendVerification,
  signInWithGoogle,
  getSignInMethods,
  signOutUser,
} from '@/lib/firebase'
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  sendPasswordResetEmail as fbSendPasswordResetEmail,
} from 'firebase/auth'
import { ref as dbRef, update, runTransaction, get } from 'firebase/database'
import { db } from '@/firebase/config'
import { humanFirebaseError } from '@/firebase/Error'

const NET_TIMEOUT_MS = 12000
class TimeoutError extends Error { constructor(m='Network timeout'){ super(m); this.name='TimeoutError' } }
function withTimeout(p, ms=NET_TIMEOUT_MS){
  let t
  const to = new Promise((_,rej)=>{ t=setTimeout(()=>rej(new TimeoutError('يرجى التحقق من اتصال الإنترنت ثم المحاولة مرة أخرى.')), ms) })
  return Promise.race([p.finally(()=>clearTimeout(t)), to])
}

const toast = useToast()
const serverError = ref('')
function showError(e, ctx=''){
  console.error(`[Register] ${ctx}`, { code: e?.code, name: e?.name, message: e?.message, err: e })
  try { window.__LD_LAST_ERROR = e } catch {}
  const mapped = humanFirebaseError(e)
  const msg = (!e?.code && e?.message && mapped?.includes('حدث خطأ')) ? e.message : mapped || 'حدث خطأ ما، حاول مرة أخرى.'
  serverError.value = msg
  toast.error(msg)
}

function ensureOnlineOrToast(toast) {
  if (typeof navigator !== 'undefined' && navigator && navigator.onLine === false) {
    toast.error('يبدو أنك غير متصل بالإنترنت. تحقّق من الاتصال ثم حاول مرة أخرى.')
    return false
  }
  return true
}

const step = ref(1)
const busy = ref(false)
const loadingGoogle = ref(false)
const isGoogleUser = ref(false)

const registerMode = ref('email')
const email = ref('')
const authPhoneDisplay = ref('')
const authPhoneTouched = ref(false)
const smsSent = ref(false)
const smsCode = ref('')
const smsCodeTouched = ref(false)
const authPhoneError = ref('')
const confirmationResult = ref(null)
const userName = ref('')
const password = ref('')
const confirm = ref('')
const showPw = ref(false)
const showPw2 = ref(false)
const role = ref('')

const emailTouched = ref(false)
const userNameTouched = ref(false)
const pwTouched = ref(false)
const confirmTouched = ref(false)
const roleTouched = ref(false)

const emailServerMsg = ref('')
const userNameServerMsg = ref('')
const hospitalPhoneServerMsg = ref('')

const EMAIL_RE = /^[\w.-]+@(gmail|outlook|hotmail)\.com$/i
// Allow Unicode letters (including Arabic), numbers, underscore, hyphen and spaces; minimum 2 chars. Length capped by computed check.
const USER_RE  = /^[\p{L}\p{N}_\- ]{2,}$/u
// Password: 6-20 digits only.
const PW_RE    = /^\d{6,20}$/

const isEmailValid    = computed(() => EMAIL_RE.test(email.value))
const isAuthPhoneValid = computed(() => /^7\d{8}$/.test((authPhoneDisplay.value || '').replace(/\D+/g, '')))
const authPhoneE164 = computed(() => isAuthPhoneValid.value ? `+967${(authPhoneDisplay.value || '').replace(/\D+/g, '')}` : '')
const isUserNameValid = computed(() => userName.value.length <= 15 && USER_RE.test(userName.value))
const isPasswordValid = computed(() => PW_RE.test(password.value))
const confirmInvalid  = computed(() => confirm.value && confirm.value !== password.value)
const canSubmitEmailFlow = computed(() => {
  if (registerMode.value === 'phone') {
    return isAuthPhoneValid.value && isUserNameValid.value && !!role.value && (!smsSent.value || !!smsCode.value)
  }
  return isEmailValid.value && isUserNameValid.value && isPasswordValid.value && !confirmInvalid.value && !!role.value
})

const router = useRouter()
const toLower = (s='') => String(s).toLowerCase()
const encodeKey = (s='') => toLower(s).replaceAll('.', ',')
const DEFAULT_ELIGIBILITY = () => ({ status: 'Pending', ageYears: null, calculatedAt: Date.now() })

const phoneTouched = ref(false)
const phoneDisplay = ref('')
const libValid = ref(false)
function onPhoneValidate(v) { libValid.value = !!v?.isValid }
async function prefill05 (e) {
  if (!phoneDisplay.value) {
    phoneDisplay.value = '7'
    await nextTick()
    try { e?.target?.setSelectionRange?.(phoneDisplay.value.length, phoneDisplay.value.length) } catch {}
  }
}
function force05Format () {
  let digits = (phoneDisplay.value || '').replace(/\D+/g, '')
  if (digits.startsWith('00967')) digits = digits.slice(2)
  if (digits.startsWith('967')) digits = digits.slice(3)
  digits = digits.replace(/^0+/, '')
  if (digits && !digits.startsWith('7')) digits = `7${digits}`
  phoneDisplay.value = digits.slice(0, 9)
}
const phoneDigits = computed(() => (phoneDisplay.value || '').replace(/\D+/g, ''))
const isPhoneValid = computed(() => /^7\d{8}$/.test(phoneDigits.value))
const phoneE164 = computed(() => (isPhoneValid.value ? `+967${phoneDigits.value}` : ''))

function setRegisterMode(mode) {
  registerMode.value = mode
  emailTouched.value = false
  authPhoneTouched.value = false
  userNameTouched.value = false
  smsCodeTouched.value = false
  emailServerMsg.value = ''
  userNameServerMsg.value = ''
  authPhoneError.value = ''
  smsSent.value = false
  smsCode.value = ''
  confirmationResult.value = null
}

function onAuthPhoneValidate(v) {
  authPhoneTouched.value = true
  return true
}

async function prefillAuthPhone (e) {
  if (!authPhoneDisplay.value) {
    authPhoneDisplay.value = '7'
    await nextTick()
    try { e?.target?.setSelectionRange?.(authPhoneDisplay.value.length, authPhoneDisplay.value.length) } catch {}
  }
}

function force05FormatAuth () {
  let digits = (authPhoneDisplay.value || '').replace(/\D+/g, '')
  if (digits.startsWith('00967')) digits = digits.slice(2)
  if (digits.startsWith('967')) digits = digits.slice(3)
  digits = digits.replace(/^0+/, '')
  if (digits && !digits.startsWith('7')) digits = `7${digits}`
  authPhoneDisplay.value = digits.slice(0, 9)
}

const hospitalName = ref('')
const hospitalNameTouched = ref(false)
function normalizeHospitalName () { hospitalName.value = (hospitalName.value || '').replace(/\s{2,}/g, ' ') }
const isHospitalNameValid = computed(() => {
  const name = (hospitalName.value || '').trim()
  if (name.length < 3 || name.length > 80) return false
  // Hospital name: allow Unicode letters (Arabic), numbers and some punctuation. No requirement to include Latin letters.
  if (!/^[\p{L}\p{N} .,'&()\-]+$/u.test(name)) return false
  return true
})

const hospitalPhone = ref('')
const hospitalPhoneTouched = ref(false)
const HOSPITAL_PHONE_PATTERNS = [/^7\d{8}$/]
const isHospitalPhoneValid = computed(() => {
  const digits = String(hospitalPhone.value || '').replace(/\D+/g, '')
  return HOSPITAL_PHONE_PATTERNS.some(re => re.test(digits))
})
function digitsOnlyHospitalPhone () {
  hospitalPhone.value = String(hospitalPhone.value || '').replace(/\D+/g, '').slice(0, 9)
  hospitalPhoneServerMsg.value = ''
}

const dob = ref('')
const dobInputType = ref('date')
const dobTouched = ref(false)
const minDob = (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 60); return d.toISOString().split('T')[0] })()
const maxDob = (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 15); return d.toISOString().split('T')[0] })()
const isDobValid = computed(() =>
  !!dob.value &&
  new Date(dob.value) >= new Date(minDob) &&
  new Date(dob.value) <= new Date(maxDob)
)
function onDobBlur () { dobTouched.value = true; if (!dob.value) dobInputType.value = 'date' }

const chronicDiseases = ref('')
const chronicTouched = ref(false)
const isChronicAnswered = computed(() => chronicDiseases.value === 'no' || chronicDiseases.value === 'yes')
const isChronicEligible = computed(() => chronicDiseases.value === 'no')

const chronicDiseaseOptions = [
  'السكري',
  'ارتفاع ضغط الدم',
  'أمراض القلب',
  'أمراض الكلى',
  'أمراض الكبد',
  'الربو / أمراض الرئة المزمنة',
  'سرطان (حالياً أو سابقاً)',
  'اضطرابات دموية',
  'أمراض المناعة الذاتية',
  'أمراض الغدة الدرقية',
  'الصرع',
  'الإيدز / التهاب الكبد',
  'أخرى'
]
const chronicDiseaseList = ref([])
const chronicDiseaseOther = ref('')
const chronicListTouched = ref(false)
function addOtherDisease(){
  const v = String(chronicDiseaseOther.value || '').trim()
  if (!v) return
  const exists = chronicDiseaseList.value.some(x => String(x).toLowerCase() === v.toLowerCase())
  if (!exists) chronicDiseaseList.value.push(v)
  chronicDiseaseOther.value = ''
  chronicListTouched.value = true
}

const hemoglobin = ref('')
const hbTouched = ref(false)
function sanitizeHb () {
  const s = String(hemoglobin.value ?? '')
  const cleaned = s.replace(/[^\d.]/g, '')
  const parts = cleaned.split('.')
  hemoglobin.value = parts.length <= 1 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`
}
const hbNum = computed(() => {
  const n = parseFloat(String(hemoglobin.value || '').trim())
  return Number.isFinite(n) ? n : NaN
})
const isHbValid = computed(() => Number.isFinite(hbNum.value) && hbNum.value >= 12 && hbNum.value <= 15)

const weightKg = ref('')
const weightTouched = ref(false)
function sanitizeWeight () {
  const s = String(weightKg.value ?? '')
  const cleaned = s.replace(/[^\d.]/g, '')
  const parts = cleaned.split('.')
  weightKg.value = parts.length <= 1 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`
}
const weightKgNum = computed(() => {
  const n = parseFloat(String(weightKg.value || '').trim())
  return Number.isFinite(n) ? n : NaN
})
const isWeightValid = computed(() => Number.isFinite(weightKgNum.value) && weightKgNum.value >= 50 && weightKgNum.value <= 150)

const bloodType = ref('')
const donorAddress = ref('')
const donorAddressTouched = ref(false)
const hospitalAddress = ref('')
const hospitalAddressTouched = ref(false)
const bloodTypes = ['A+','A-','B+','B-','AB+','AB-','O+','O-']

function ageInYears(d) {
  const dt = new Date(d)
  const now = new Date()
  let y = now.getFullYear() - dt.getFullYear()
  const m = now.getMonth() - dt.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < dt.getDate())) y--
  return y
}

function computeEligibility({ dob, weightKg, hemoglobin, hasChronicDisease }) {
  const yrs = ageInYears(dob)
  if (yrs > 60) return { status: 'OverAge', ageYears: yrs, calculatedAt: Date.now() }
  if (yrs < 15) return { status: 'UnderAge', ageYears: yrs, calculatedAt: Date.now() }
  if (hasChronicDisease) return { status: 'ChronicDisease', ageYears: yrs, calculatedAt: Date.now() }
  if (!(hemoglobin >= 12 && hemoglobin <= 15)) return { status: 'HbOutOfRange', ageYears: yrs, calculatedAt: Date.now() }
  if (!(weightKg >= 50 && weightKg <= 150)) return { status: 'WeightOutOfRange', ageYears: yrs, calculatedAt: Date.now() }
  if (yrs < 18) return { status: 'ConsentRequired', ageYears: yrs, calculatedAt: Date.now() }
  return { status: 'Ready', ageYears: yrs, calculatedAt: Date.now() }
}

async function isUsernameTaken(userNameExact) {
  const snap = await withTimeout(get(dbRef(db, `lookups/username/${userNameExact}`)), NET_TIMEOUT_MS)
  return snap.exists()
}

function providerPolicyMessage(methods, trying) {
  const hasPwd = methods.includes('password')
  const hasGoogle = methods.includes('google.com')
  if (trying === 'password' && (hasGoogle || methods.length)) {
    return hasGoogle
      ? 'هذا البريد مسجل عبر Google مسبقًا. رجاءً سجّل الدخول عبر Google.'
      : 'هذا البريد مسجل مسبقًا. رجاءً سجّل الدخول.'
  }
  if (trying === 'google' && (hasPwd || (methods.length && !hasGoogle))) {
    return hasPwd
      ? 'هذا البريد مسجل عبر البريد وكلمة المرور. رجاءً سجّل الدخول بهذه الطريقة.'
      : 'هذا البريد مسجل بطريقة أخرى. رجاءً سجّل الدخول.'
  }
  return ''
}
function asUser(x) { return x?.user ?? x ?? null }

async function submitStep1 () {
  serverError.value = ''
  if (!canSubmitEmailFlow.value) {
    emailTouched.value = true
    authPhoneTouched.value = true
    userNameTouched.value = true
    pwTouched.value = true
    confirmTouched.value = true
    roleTouched.value = true
    return
  }
  if (!ensureOnlineOrToast(toast)) return
  busy.value = true
  try {
    const normName = (userName.value || '').trim()
    if (await isUsernameTaken(normName)) {
      userNameServerMsg.value = 'اسم المستخدم مستخدم بالفعل.'
      userNameTouched.value = true
      busy.value = false
      return
    }

    if (registerMode.value === 'phone') {
      authPhoneError.value = ''
      if (!smsSent.value) {
        const phone = authPhoneE164.value
        const [existingUser, existingHospital] = await Promise.all([
          get(dbRef(db, `lookups/userByPhone/${phone}`)),
          get(dbRef(db, `lookups/hospitalByPhone/${phone.slice(4)}`)),
        ])
        if (existingUser.exists() || existingHospital.exists()) {
          authPhoneError.value = 'رقم الجوال مسجل بالفعل.'
          authPhoneTouched.value = true
          busy.value = false
          return
        }

        const verifier = new RecaptchaVerifier('recaptcha-container', { size: 'invisible' }, auth)
        const result = await withTimeout(signInWithPhoneNumber(auth, phone, verifier), NET_TIMEOUT_MS)
        confirmationResult.value = result
        smsSent.value = true
        toast.success('أرسلنا رمز التحقق إلى رقم الهاتف. أدخله لإكمال التسجيل.')
        busy.value = false
        return
      }

      if (!smsCode.value.trim()) {
        smsCodeTouched.value = true
        busy.value = false
        return
      }

      const confirmResult = confirmationResult.value
      if (!confirmResult) {
        authPhoneError.value = 'حدث خطأ في إرسال رمز التحقق. حاول مرة أخرى.'
        busy.value = false
        return
      }

      const authCred = await withTimeout(confirmResult.confirm(smsCode.value.trim()), NET_TIMEOUT_MS)
      const u = asUser(authCred.user)
      if (!u) throw new Error('تعذر العثور على بيانات المستخدم بعد التحقق.')
      toast.success('تم التحقق من رقم الهاتف. أكمل بياناتك لإتمام التسجيل.')
      step.value = 2
      busy.value = false
      return
    }

    const normEmail = (email.value || '').trim().toLowerCase()
    const methods = await withTimeout(getSignInMethods(normEmail), NET_TIMEOUT_MS)

    if (methods.includes('password')) {
      try {
        const cred = await withTimeout(loginWithEmailAndPassword(normEmail, password.value), NET_TIMEOUT_MS)
        const u = asUser(cred)
        if (!u) throw new Error('تعذر العثور على بيانات المستخدم بعد تسجيل الدخول.')
        if (!u.emailVerified) {
          await withTimeout(sendVerification(u), NET_TIMEOUT_MS)
          toast.success('تم العثور على حسابك وإعادة إرسال رسالة التفعيل. افحص بريدك ثم أكمل بعد التفعيل.')
          step.value = 2
          busy.value = false
          return
        } else {
          toast.info('هذا البريد مسجل مسبقًا. رجاءً سجّل الدخول.')
          await signOutUser().catch(()=>{})
          router.push({ path: '/login', query: { email: normEmail } })
          busy.value = false
          return
        }
      } catch (e) {
        try { await withTimeout(fbSendPasswordResetEmail(auth, normEmail), NET_TIMEOUT_MS) } catch {}
        toast.info('هذا البريد مسجل مسبقًا. أرسلنا رابط إعادة تعيين كلمة المرور لمساعدتك.')
        emailTouched.value = true
        emailServerMsg.value = ''
        busy.value = false
        return
      }
    }

    if (methods.length && !methods.includes('password')) {
      emailServerMsg.value = providerPolicyMessage(methods, 'password') || 'هذا البريد مسجل مسبقًا. رجاءً سجّل الدخول.'
      emailTouched.value = true
      busy.value = false
      return
    }

    const reg = await withTimeout(signUpWithEmailAndPassword(normEmail, password.value), NET_TIMEOUT_MS)
    const u = asUser(reg)
    if (!u) throw new Error('تعذر العثور على بيانات المستخدم بعد التسجيل.')
    await withTimeout(sendVerification(u), NET_TIMEOUT_MS)
    toast.success('تم إرسال رسالة التفعيل. افحص بريدك ثم أكمل بعد التفعيل.')
    step.value = 2
  } catch (e) {
    showError(e, 'submitStep1')
  } finally {
    busy.value = false
  }
}

async function googleSignup () {
  serverError.value = ''
  if (!ensureOnlineOrToast(toast)) return
  loadingGoogle.value = true
  try {
    const gc = await withTimeout(signInWithGoogle(), NET_TIMEOUT_MS)
    const gUser = asUser(gc)
    if (!gUser) throw new Error('تعذر العثور على بيانات المستخدم بعد تسجيل الدخول عبر Google.')

    const emailLc = (gUser.email || '').toLowerCase()
    const methods = await withTimeout(getSignInMethods(emailLc), NET_TIMEOUT_MS)
    const msg = providerPolicyMessage(methods, 'google')

    if (msg && !methods.includes('google.com')) {
      await signOutUser().catch(() => {})
      step.value = 1
      isGoogleUser.value = false
      email.value = emailLc
      emailTouched.value = true
      emailServerMsg.value = msg
      return
    }

    email.value    = emailLc
    userName.value = (gUser.displayName || '').trim().replace(/\s+/g, '_') || `g_${Date.now()}`
    isGoogleUser.value = true
    role.value = ''
    toast.success('تم ربط Google. أكمل بياناتك لإتمام التسجيل.')
    step.value = 2
  } catch (e) {
    if (e?.code === 'auth/account-exists-with-different-credential' || e?.code === 'auth/credential-already-in-use') {
      step.value = 1
      emailTouched.value = true
      emailServerMsg.value = 'هذا البريد مسجل بطريقة أخرى. رجاءً سجّل الدخول بالطريقة المسجلة.'
      await signOutUser().catch(() => {})
      loadingGoogle.value = false
      return
    }
    showError(e, 'googleSignup')
    await signOutUser().catch(() => {})
  } finally {
    loadingGoogle.value = false
  }
}

const submitting = ref(false)
async function finish () {
  if (submitting.value) return
  roleTouched.value = true

  if (role.value === 'hospital') {
    hospitalNameTouched.value = true
    hospitalAddressTouched.value = true
    hospitalPhoneTouched.value = true
    if (!isHospitalNameValid.value || !hospitalAddress.value.trim() || !isHospitalPhoneValid.value) return
  } else if (role.value === 'donor') {
    phoneTouched.value = true
    dobTouched.value = true
    donorAddressTouched.value = true
    chronicTouched.value = true
    hbTouched.value = true
    weightTouched.value = true
    chronicListTouched.value = true

    if (!isPhoneValid.value) return
    if (!isDobValid.value) return
    if (!donorAddress.value.trim()) return
    if (!isChronicAnswered.value) return
    if (!isChronicEligible.value) return
    if (chronicDiseases.value === 'yes' && chronicDiseaseList.value.length === 0) return
    if (!isHbValid.value) return
    if (!isWeightValid.value) return
    if (!bloodType.value) return
  } else {
    return
  }

  if (!ensureOnlineOrToast(toast)) return
  submitting.value = true
  try {
    const cur = auth.currentUser
    if (!cur) { step.value = 1; submitting.value = false; return }
    await withTimeout(cur.reload(), NET_TIMEOUT_MS)

    const u = auth.currentUser
    if (!u?.email) throw new Error('البريد الإلكتروني للمستخدم الحالي غير متاح بعد التحديث.')
    if (!u.emailVerified && !isGoogleUser.value) {
      toast.error('يرجى تفعيل البريد الإلكتروني قبل الإنهاء. افحص بريدك ثم اضغط إنهاء مرة أخرى.')
      submitting.value = false
      step.value = 2
      return
    }

    const userNameRaw = (userName.value || '').trim()
    if (!userNameRaw) throw new Error('اسم المستخدم مطلوب.')

    const unameRef = dbRef(db, `lookups/username/${userNameRaw}`)
    const tx = await withTimeout(runTransaction(unameRef, curVal => (curVal == null ? u.uid : curVal)), NET_TIMEOUT_MS)
    if (tx.snapshot.val() !== u.uid) {
      userNameServerMsg.value = 'اسم المستخدم مستخدم بالفعل.'
      userNameTouched.value = true
      submitting.value = false
      return
    }

    const lowerEmail = (email.value || '').toLowerCase()
    const createdAt = Date.now()
    const emailLookup = lowerEmail ? { [`lookups/userByEmail/${encodeKey(lowerEmail)}`]: u.uid } : {}

    let updates = {
      ...emailLookup,
      [`lookups/userDocKeyByUid/${u.uid}`]: u.uid,
      [`indexes/usersByRole/${role.value === 'hospital' ? 'HOSPITAL' : 'DONOR'}/${u.uid}`]: true
    }

    if (role.value === 'hospital') {
      const phoneDigits = String(hospitalPhone.value || '').replace(/\D+/g, '')
      const phoneRef = dbRef(db, `lookups/hospitalByPhone/${phoneDigits}`)
      const phoneTx = await withTimeout(runTransaction(phoneRef, curVal => (curVal == null ? u.uid : curVal)), NET_TIMEOUT_MS)
      if (phoneTx.snapshot.val() !== u.uid) {
        hospitalPhoneServerMsg.value = 'رقم هاتف المستشفى مسجل بالفعل.'
        hospitalPhoneTouched.value = true
        submitting.value = false
        return
      }

      const userDoc = { email: lowerEmail, userName: userNameRaw, role: 'HOSPITAL', createdAt }
      const hospitalDoc = {
        userUid: u.uid,
        hospitalName: hospitalName.value.trim(),
        address: hospitalAddress.value.trim(),
        phone: phoneDigits
      }

      updates = {
        ...updates,
        [`users/${u.uid}`]: userDoc,
        [`hospitals/${u.uid}`]: hospitalDoc,
        [`indexes/hospitalsByUser/${u.uid}/${u.uid}`]: true,
        [`lookups/hospitalByPhone/${phoneDigits}`]: u.uid
      }
    } else {
      const donorPhoneRef = dbRef(db, `lookups/userByPhone/${phoneE164.value}`)
      const donorPhoneTx = await withTimeout(runTransaction(donorPhoneRef, curVal => (curVal == null ? u.uid : curVal)), NET_TIMEOUT_MS)
      if (donorPhoneTx.snapshot.val() !== u.uid) {
        toast.error('رقم الجوال مسجل بالفعل لحساب آخر.')
        submitting.value = false
        return
      }

      const hasChronicDisease = chronicDiseases.value === 'yes'
      const eligComputed = computeEligibility({
        dob: dob.value,
        weightKg: weightKgNum.value,
        hemoglobin: hbNum.value,
        hasChronicDisease
      })
      const elig = eligComputed?.status ? eligComputed : DEFAULT_ELIGIBILITY()

      const userDoc = { email: lowerEmail, userName: userNameRaw, role: 'DONOR', createdAt }
      const donorDoc = {
        userUid: u.uid,
        phone: phoneE164.value,
        dateOfBirth: dob.value,
        bloodType: bloodType.value,
        address: donorAddress.value.trim(),
        weightKg: weightKgNum.value,
        hemoglobin: hbNum.value,
        hasChronicDisease,
        chronicDiseases: chronicDiseaseList.value,
        eligibility: elig
      }

      updates = {
        ...updates,
        [`users/${u.uid}`]: userDoc,
        [`donors/${u.uid}`]: donorDoc,
        [`indexes/donorsByUser/${u.uid}/${u.uid}`]: true,
        [`indexes/donorsByBlood/${bloodType.value}/${u.uid}`]: true,
        [`lookups/userByPhone/${phoneE164.value}`]: u.uid
      }
    }

    await withTimeout(update(dbRef(db), updates), NET_TIMEOUT_MS)
    await signOutUser().catch(() => {})
    toast.success('تم إنشاء الحساب بنجاح! الرجاء تسجيل الدخول.')
    router.push({ path: '/login', query: { email: (email.value || '').toLowerCase() } })
  } catch (e) {
    showError(e, 'finish')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.col-md-5 { max-width: 450px; width: 100%; }
.card { border: 0 !important; }
.brand-shadow { box-shadow: 0 1rem 2rem rgba(161, 13, 0, 0.28), 0 0.25rem 0.75rem rgba(161, 13, 0, 0.35); }
.small.text-decoration-underline { text-decoration: underline !important; font-size: 0.75rem; font-family: 'inter', sans-serif!important; }
.small.text-body { font-size: 0.75rem; font-family: 'inter', sans-serif!important; }

.pwd-wrapper { position: relative; background: #fff; border: 1px solid #ced4da; border-radius: 10px; }
.pwd-wrapper.invalid { border-color: #dc3545; }

/* RTL: مسافة للأيقونة على اليسار */
.pwd-input {
  border: none;
  box-shadow: none;
  width: 100%;
  padding-inline-start: 2.5rem;
  padding-inline-end: 0.75rem;
  border-radius: 10px;
  background: transparent;
}
.pwd-input:focus { outline: none; }

/* RTL: الأيقونة يسار */
.pwd-icon {
  position: absolute;
  top: 50%;
  inset-inline-start: 0.75rem;
  inset-inline-end: auto;
  transform: translateY(-50%);
  font-size:1rem;
  color:#a10d00;
}

:deep(.vue-tel-input.ld-vti) {
  display: flex; align-items: center; width: 100%;
  background: #fff; border: 1px solid #ced4da; border-radius: 10px;
  min-height: calc(1.5em + .75rem + 2px); overflow: hidden;
  transition: border-color .15s ease-in-out, box-shadow .15s ease-in-out;
}
:deep(.vue-tel-input.ld-vti:focus-within) { border-color: #ffa4c0; box-shadow: 0 0 0 .25rem rgba(255, 72, 128, 0.25); }
:deep(.vue-tel-input.ld-vti.is-invalid) { border-color: #dc3545 !important; }
:deep(.vue-tel-input.ld-vti.is-invalid:focus-within) { box-shadow: 0 0 0 .25rem rgba(220,53,69,.25); }

/* في RTL الأفضل يكون الفاصل على اليسار بدل border-right */
:deep(.vue-tel-input.ld-vti .vti__dropdown) {
  pointer-events: none;
  user-select: none;
  border-right: none;
  border-left: 1px solid #ced4da;
  padding: 0 .5rem;
  height: calc(1.5em + .75rem + 2px);
}
:deep(.vue-tel-input.ld-vti .vti__dropdown .vti__dropdown-arrow) { display: none !important; }
:deep(.vue-tel-input.ld-vti .vti__input) {
  width: 100%; height: calc(1.5em + .75rem + 2px);
  padding: .375rem .75rem !important; font-size: 1rem; line-height: 1.5;
  color: #212529; background: transparent; border: none !important; outline: none !important; box-shadow: none !important;
}
.form-control.is-invalid { background-image: none !important; padding-right: .75rem; margin-bottom: 0.1rem; }
.invalid-feedback { margin: .25rem 0 .6rem; font-size: .75rem; }
</style>
