<template>
  <div class="bp-root" :data-theme="theme" :data-pane="pane" dir="rtl">
    <!-- ===== LEFT: CONVERSATIONS ===== -->
    <aside class="bp-sidebar" :class="{ 'bp-hidden': isNarrow && pane !== 'list' }" aria-label="المحادثات">
      <header class="bp-side-header">
        <div class="bp-brand">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2c2.9 0 5 2.3 5 5 0 4.1-5 8.9-5 8.9S7 11.1 7 7c0-2.7 2.1-5 5-5z"
            />
          </svg>
          <span>رسائل لايف دروب</span>
        </div>
        <div class="bp-actions">
          <button class="bp-icon-btn" @click="openNewChat" aria-label="محادثة جديدة">
            <i class="bi bi-person-plus"></i>
          </button>
          <button class="bp-icon-btn" @click="toggleTheme" aria-label="تبديل المظهر">
            <i v-if="theme === 'light'" class="bi bi-brightness-high"></i>
            <i v-else class="bi bi-moon-stars"></i>
          </button>
        </div>
      </header>

      <!-- Search -->
      <div class="bp-search">
        <i class="bi bi-search" aria-hidden="true"></i>
        <input
          v-model.trim="query"
          type="text"
          :placeholder="`ابحث في ${filterLabel} أو ابدأ محادثة`"
          @keydown.enter.prevent="startFromSuggestion"
          @focus="sendTypingPing()"
          aria-label="بحث"
        />
        <button v-if="query" class="bp-clear" @click="query = ''">✕</button>
      </div>

      <!-- Filters -->
      <nav class="bp-filters" role="tablist" aria-label="تصفية المحادثات">
        <button :class="pillClass('ALL')" @click="setFilter('ALL')" role="tab" :aria-selected="filter === 'ALL'">الكل</button>
        <button
          :class="pillClass('HOSPITAL')"
          @click="setFilter('HOSPITAL')"
          role="tab"
          :aria-selected="filter === 'HOSPITAL'"
        >
          المستشفيات
        </button>
        <button :class="pillClass('DONOR')" @click="setFilter('DONOR')" role="tab" :aria-selected="filter === 'DONOR'">المتبرعون</button>
        <button :class="pillClass('UNREAD')" @click="setFilter('UNREAD')" role="tab" :aria-selected="filter === 'UNREAD'">غير المقروءة</button>
        <button :class="pillClass('PINNED')" @click="setFilter('PINNED')" role="tab" :aria-selected="filter === 'PINNED'">المثبتة</button>
      </nav>

      <!-- Suggestion -->
      <button
        v-if="firstSuggestion"
        class="bp-suggestion"
        @click="beginChat(firstSuggestion.uid)"
        aria-label="بدء محادثة مع الاقتراح"
      >
        <i class="bi bi-plus-circle"></i>
        ابدأ محادثة مع <strong>{{ displayName(firstSuggestion) }}</strong>
      </button>

      <!-- Conversation list -->
      <div class="bp-list" role="list">
        <button
          v-for="c in visibleConversations"
          :key="c.id"
          class="bp-item"
          :class="{ 'is-active': c.id === activeId }"
          role="listitem"
          @click="openConversation(c.id)"
        >
          <div class="bp-avatar-wrap">
            <img :src="avatarOf(c.otherUid)" alt="" class="bp-avatar" @error="onAvatarError" />
            <span class="bp-presence" :class="{ 'is-online': isOnline(c.otherUid) }" aria-hidden="true"></span>
          </div>
          <div class="bp-item-main">
            <div class="bp-item-row">
              <span class="bp-name">{{ nameOf(c.otherUid) }}</span>
              <time class="bp-time" :title="formatFull(c.updatedAt)">{{ formatShort(c.updatedAt) }}</time>
            </div>
            <div class="bp-item-row">
              <span class="bp-last">
                <template v-if="c.lastMessage?.senderUid === me">أنت: </template>
                {{ lastPreview(c.lastMessage) }}
              </span>
              <span class="bp-badges">
                <span v-if="c.pinned" class="bp-pin" title="مثبتة"><i class="bi bi-pin-angle-fill"></i></span>
                <span v-if="c.unreadCount > 0" class="bp-unread" :aria-label="`${c.unreadCount} غير مقروءة`">{{ c.unreadCount }}</span>
              </span>
            </div>
          </div>
        </button>

        <div v-if="!visibleConversations.length" class="bp-empty">
          لا توجد محادثات بعد.
          <button class="bp-cta" @click="openNewChat">ابدأ محادثة</button>
        </div>
      </div>
    </aside>

    <!-- ===== RIGHT: CHAT ===== -->
    <section class="bp-chat" :class="{ 'bp-hidden': isNarrow && pane !== 'chat' }" aria-label="المحادثة">
      <!-- Header -->
      <header class="bp-chat-header">
        <div v-if="otherUid" class="bp-peer">
          <button v-if="isNarrow" class="bp-icon-btn" @click="pane = 'list'" aria-label="العودة إلى القائمة">
            <i class="bi bi-arrow-right"></i>
          </button>

          <div class="bp-avatar-wrap lg">
            <img :src="avatarOf(otherUid)" alt="" class="bp-avatar lg" @error="onAvatarError" />
            <span class="bp-presence is-lg" :class="{ 'is-online': isOnline(otherUid) }" aria-hidden="true"></span>
          </div>

          <div class="bp-peer-meta">
            <div class="bp-peer-name">{{ nameOf(otherUid) }}</div>
            <div class="bp-peer-sub">
              <span v-if="isTyping">يكتب الآن...</span>
              <span v-else>
                <b v-if="isOnline(otherUid)" class="bp-online">متصل</b>
                <span v-else>آخر ظهور {{ lastSeenText(otherUid) }}</span>
              </span>
            </div>
          </div>
        </div>

        <div class="bp-header-actions" v-if="activeId">
          <button class="bp-icon-btn" @click="togglePin" :aria-pressed="isPinned" aria-label="تثبيت المحادثة">
            <i class="bi bi-bookmark-heart"></i>
          </button>
          <div class="bp-menu">
            <button class="bp-icon-btn" @click="menuOpen = !menuOpen" :aria-expanded="menuOpen" aria-label="المزيد">
              <i class="bi bi-three-dots"></i>
            </button>
            <div v-if="menuOpen" class="bp-menu-list" @mouseleave="menuOpen = false" role="menu">
              <button role="menuitem" @click="scrollToEnd">الانتقال للأسفل</button>
              <button v-if="!iBlocked" role="menuitem" class="bp-danger" @click="blockPeer">حظر المستخدم</button>
              <button v-else role="menuitem" class="bp-success" @click="unblockPeer">إلغاء الحظر</button>
              <button role="menuitem" @click="clearForMe">مسح المحادثة لدي</button>
              <button role="menuitem" @click="archiveChat">أرشفة المحادثة</button>
            </div>
          </div>
        </div>
        <div v-else class="bp-blank">اختر محادثة</div>
      </header>

      <!-- Block banner -->
      <div v-if="activeId && (iBlocked || blockedMe)" class="bp-block">
        <i class="bi bi-shield-x"></i>
        <span v-if="iBlocked">لقد حظرت هذا المستخدم. ألغِ الحظر للمتابعة.</span>
        <span v-else>المراسلة غير متاحة لأن هذا المستخدم حظرك.</span>
      </div>

      <!-- Thread (fills available height; composer stays visible) -->
      <div ref="scroller" class="bp-thread" :class="{ 'with-wall': !activeId }">
        <template v-if="activeId && groups.length">
          <div v-for="g in groups" :key="g.key" class="bp-day">
            <div class="bp-day-sep"><span>{{ g.label }}</span></div>

            <div v-for="m in g.items" :key="m.key" class="bp-row" :class="{ 'is-me': m.senderUid === me }">
              <div class="bp-bubble" :class="bubbleClass(m)" :title="formatFull(m.sentAt)">
                <!-- Deleted -->
                <template v-if="m.deletedForAll">
                  <div class="bp-tomb"><i class="bi bi-trash"></i> تم حذف الرسالة</div>
                </template>

                <!-- Normal message -->
                <template v-else>
                  <div class="bp-content">
                    <!-- Media/Text -->
                    <img
                      v-if="m.type === 'image'"
                      :src="m.media?.url || m.media?.dataUrl"
                      class="bp-img"
                      :alt="m.media?.name || 'صورة'"
                      @load="onMediaLoad"
                    />
                    <a v-else-if="m.type === 'file'" :href="m.media?.url" target="_blank" rel="noopener" class="bp-file">
                      <i class="bi bi-paperclip"></i>
                      <span class="bp-file-name">{{ m.media?.name || 'مرفق' }}</span>
                      <small class="bp-file-meta">{{ prettySize(m.media?.size) }}</small>
                    </a>
                    <div v-else-if="m.type === 'audio'" class="bp-audio">
                      <i class="bi bi-soundwave"></i>
                      <audio :src="m.media?.url" controls preload="none"></audio>
                      <small v-if="m.media?.durationSec">{{ clock(m.media.durationSec) }}</small>
                    </div>
                    <div v-else class="bp-text" v-html="renderSafe(m.content || m.text)"></div>

                    <!-- Collapsed actions -->
                    <div class="bp-msg-more">
                      <button
                        class="bp-icon-ghost"
                        :aria-label="`إجراءات الرسالة في ${timeOnly(m.sentAt)}`"
                        aria-haspopup="menu"
                        :aria-expanded="msgMenuKey === m.key"
                        @click.stop="toggleMsgMenu(m)"
                      >
                        <i class="bi bi-three-dots-vertical"></i>
                      </button>

                      <!-- Menu -->
                      <div v-if="msgMenuKey === m.key" class="bp-msg-menu" role="menu" @click.stop>
                        <div class="bp-menu-actions">
                          <button role="menuitem" @click="startReply(m)">
                            <i class="bi bi-reply"></i><span>رد</span>
                          </button>
                          <button v-if="m.senderUid === me" role="menuitem" @click="startEdit(m)">
                            <i class="bi bi-pencil"></i><span>تعديل</span>
                          </button>
                          <button role="menuitem" @click="copyMsg(m)">
                            <i class="bi bi-clipboard"></i><span>نسخ</span>
                          </button>
                          <button
                            v-if="m.senderUid === me && !m.deletedForAll"
                            role="menuitem"
                            class="bp-danger"
                            @click="deleteForAll(m)"
                          >
                            <i class="bi bi-trash"></i><span>حذف للجميع</span>
                          </button>
                          <button role="menuitem" class="bp-danger" @click="deleteForMe(m)">
                            <i class="bi bi-trash2"></i><span>حذف لدي</span>
                          </button>
                        </div>
                        <div class="bp-reaction-line">
                          <span class="bp-dim">تفاعل</span>
                          <div class="bp-reaction-row">
                            <button v-for="e in quickRx" :key="e" class="bp-emoji" @click="react(m, e)">{{ e }}</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Inline editor -->
                  <div v-if="editingKey === m.key" class="bp-editor">
                    <textarea v-model="editDraft" rows="2"></textarea>
                    <div class="bp-editor-actions">
                      <button class="bp-primary" @click="applyEdit(m)">حفظ</button>
                      <button class="bp-ghost" @click="cancelEdit">إلغاء</button>
                    </div>
                  </div>

                  <!-- Reactions + meta -->
                  <div class="bp-meta">
                    <div v-if="reactionsOf(m).length" class="bp-reacts">
                      <span v-for="r in reactionsOf(m)" :key="r.emoji" class="bp-react-pill">{{ r.emoji }} <small>{{ r.count }}</small></span>
                    </div>
                    <div class="bp-meta-right">
                      <time class="bp-stamp">{{ timeOnly(m.sentAt) }}</time>
                      <span v-if="m.senderUid === me && !m.deletedForAll" class="bp-ticks" :title="tickTitle(m)">
                        <i v-if="isRead(m)" class="bi bi-check2-all"></i>
                        <i v-else-if="isDelivered(m)" class="bi bi-check2"></i>
                        <i v-else class="bi bi-check"></i>
                      </span>
                    </div>
                  </div>
                </template>
              </div>
            </div>

            <!-- Seen footer for day -->
            <div
              v-if="g.items.length && lastSeenAt && g.items[g.items.length - 1].senderUid === me && isRead(g.items[g.items.length - 1])"
              class="bp-seen"
            >
              <i class="bi bi-check2-all"></i>
              تمت القراءة {{ timeOnly(lastSeenAt) }}
            </div>
          </div>
        </template>

        <div v-else-if="activeId" class="bp-empty-chat">لا توجد رسائل بعد. ابدأ بالتحية.</div>

        <!-- Clean empty wall -->
        <div v-else class="bp-wall">
          <div class="bp-wall-inner">
            <h2>الرسائل</h2>
            <p>اختر محادثة أو ابدأ محادثة جديدة.</p>
          </div>
        </div>
      </div>

      <!-- Composer (ALWAYS visible, pinned to bottom) -->
      <footer v-if="activeId" class="bp-composer" @click="sendTypingPing()">
        <!-- Reply bar -->
        <div v-if="replyRef" class="bp-reply">
          <i class="bi bi-reply"></i>
          <div class="bp-reply-body">
            <div class="bp-reply-name">{{ nameOf(replyRef.senderUid) }}</div>
            <div class="bp-reply-text">{{ replyRef.excerpt }}</div>
          </div>
          <button class="bp-icon-btn" @click="replyRef = null" aria-label="إلغاء الرد"><i class="bi bi-x-lg"></i></button>
        </div>

        <!-- Recorder bar -->
        <div v-if="rec.active || rec.blob" class="bp-rec">
          <i class="bi bi-record-fill"></i>
          <span v-if="rec.active">جارٍ التسجيل... {{ clock(rec.seconds) }}</span>
          <span v-else>التسجيل جاهز ({{ prettySize(rec.blob?.size) }})</span>
          <div class="bp-spacer"></div>
          <button class="bp-ghost" @click="cancelVoice">إلغاء</button>
          <button class="bp-primary" :disabled="rec.active" @click="sendVoice">إرسال</button>
        </div>

        <div class="bp-bar">
          <button class="bp-icon-btn" :disabled="!canSend" @click="toggleEmoji" aria-label="الرموز التعبيرية">
            <i class="bi bi-emoji-smile"></i>
          </button>
          <button class="bp-icon-btn" :disabled="!canSend" @click="triggerFiles" aria-label="إرفاق ملفات">
            <i class="bi bi-paperclip"></i>
          </button>
          <input ref="fileEl" type="file" class="bp-hidden" multiple @change="onFiles" />

          <button
            class="bp-icon-btn"
            :disabled="!canSend || rec.lock"
            @click="toggleRecord"
            :class="{ 'is-rec': rec.active }"
            aria-label="تسجيل صوت"
          >
            <i v-if="!rec.active" class="bi bi-mic"></i>
            <i v-else class="bi bi-stop-fill"></i>
          </button>

          <textarea
            v-model="draft"
            rows="1"
            :placeholder="blockedMe ? 'لا يمكنك مراسلة هذا المستخدم' : (iBlocked ? 'ألغِ الحظر لإرسال رسالة' : 'اكتب رسالة')"
            :disabled="!canSend || sending"
            @keydown.enter.exact.prevent="submit"
            @keydown.enter.shift.exact.stop
            @input="autoGrow"
            @focus="sendTypingPing()"
            aria-label="مربع الرسالة"
          ></textarea>

          <button class="bp-send" :disabled="sending || !canSend || !draft.trim()" @click="submit">
            <i class="fas fa-paper-plane" aria-hidden="true"></i>
            <span v-if="!sending">إرسال</span>
            <span v-else>جارٍ الإرسال...</span>
          </button>
        </div>

        <!-- Emoji sheet -->
        <div v-if="showEmoji" class="bp-emoji" @mousedown.prevent>
          <div class="bp-emoji-grid">
            <button v-for="e in EMOJI" :key="e" @click="pickEmoji(e)" class="bp-emoji-btn" :title="e">{{ e }}</button>
          </div>
          <div class="bp-emoji-end">
            <button class="bp-ghost" @click="showEmoji = false">إغلاق</button>
          </div>
        </div>

        <!-- Quick replies -->
        <div class="bp-quick">
          <button v-for="q in quickReplies" :key="q" class="bp-quick-btn" @click="appendQuick(q)">{{ q }}</button>
        </div>
      </footer>
    </section>

    <!-- ===== NEW CHAT SHEET (modal) ===== -->
    <div v-if="sheetOpen" class="bp-sheet" @click.self="sheetOpen = false">
      <div class="bp-sheet-card" role="dialog" aria-modal="true" aria-label="بدء محادثة جديدة">
        <div class="bp-sheet-head">
          <strong>بدء محادثة جديدة</strong>
          <button class="bp-icon-ghost" @click="sheetOpen = false" aria-label="إغلاق"><i class="bi bi-x-lg"></i></button>
        </div>

        <div class="bp-sheet-body">
          <div class="bp-input">
            <i class="bi bi-search"></i>
            <input v-model.trim="newQuery" type="text" placeholder="ابحث عن المستخدمين..." @keydown.enter.prevent />
          </div>

          <div class="bp-role-tabs">
            <button :class="tabClass('ALL')" @click="newRole = 'ALL'">الكل</button>
            <button :class="tabClass('HOSPITAL')" @click="newRole = 'HOSPITAL'">المستشفيات</button>
            <button :class="tabClass('DONOR')" @click="newRole = 'DONOR'">المتبرعون</button>
          </div>

          <div class="bp-userlist">
            <button v-for="u in newResults" :key="u.uid" class="bp-userrow" @click="beginChat(u.uid)">
              <img :src="avatarOf(u.uid)" alt="" class="bp-avatar" @error="onAvatarError" />
              <div class="bp-user-main">
                <div class="bp-user-top">
                  <div class="bp-ellipsis">{{ displayName(u) }}</div>
                  <span v-if="u.role" class="bp-tag">{{ roleName(u.role) }}</span>
                </div>
                <div class="bp-dim bp-ellipsis">{{ u.email }}</div>
              </div>
            </button>

            <div v-if="!newResults.length" class="bp-empty">لا يوجد مستخدمون مطابقون.</div>
          </div>
        </div>

        <div class="bp-sheet-foot">
          <button class="bp-ghost" @click="sheetOpen = false">إغلاق</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import DOMPurify from 'dompurify'
import linkifyHtml from 'linkify-html'

import { auth, db } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { ref as r, get, set, update, push, onValue, off, onDisconnect, onChildAdded, onChildChanged } from 'firebase/database'

import { createClient } from '@supabase/supabase-js'

/* ===== ENV ===== */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const BUCKET_ATTACH = import.meta.env.VITE_SUPABASE_BUCKET_ATTACH || 'attachments'
const BUCKET_VOICE = import.meta.env.VITE_SUPABASE_BUCKET_VOICE || BUCKET_ATTACH

const supabase =
  SUPABASE_URL && SUPABASE_KEY
    ? (window.__supabase ||= createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false, storageKey: 'life-drop-auth' }
      }))
    : null

/* ===== Responsive panes ===== */
const isNarrow = ref(false)
const pane = ref('list')
const theme = ref('light')
const MOBILE_BREAKPOINT = 1024

function handleResize() {
  const mobile = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`).matches
  isNarrow.value = mobile

  if (!mobile && pane.value === 'list' && activeId.value) {
    pane.value = 'chat'
  }
}

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}

/* ===== Auth ===== */
const me = ref('')
const route = useRoute()

onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
  document.addEventListener('click', onGlobalClick)
  document.addEventListener('keydown', onGlobalKey)

  onAuthStateChanged(auth, async (u) => {
    if (!u) return
    me.value = u.uid
    beginPresence(u.uid)
    await Promise.all([fetchUsers(), subscribeConversations(u.uid)])
    const withUid = String(route.query.with || '')
    if (withUid) await openByUid(withUid)
  })
})
onBeforeUnmount(() => {
  stopPresenceAll()
  stopTypingWatch()
  stopConvWatch()
  stopMsgWatch()
  window.removeEventListener('resize', handleResize)
  document.removeEventListener('click', onGlobalClick)
  document.removeEventListener('keydown', onGlobalKey)
})

watch(
  () => route.query.with,
  async (w) => {
    if (w && me.value) await openByUid(String(w))
  }
)

/* ===== Emoji & quick replies ===== */
const EMOJI = ['😀', '😁', '😂', '🤣', '😊', '😉', '😍', '🥰', '😘', '😎', '😕', '😭', '😠', '🤯', '🥳', '👍', '👎', '👏', '🙏', '💪', '👋', '❤️', '💔', '🔥', '✨', '💯', '🎉', '⚡', '⭐', '🌈', '❗', '❓']
const quickRx = ['👍', '❤️', '😂', '🎉', '🙏', '😮']
const quickReplies = ['أنا في الطريق', 'شكرًا لك', 'هل يمكننا التحدث لاحقًا؟', 'أستطيع التبرع', 'أرسل الموقع من فضلك']

/* ===== Users & presence ===== */
const users = ref({})
async function fetchUsers() {
  try {
    const s = await get(r(db, 'users'))
    users.value = s.val() || {}
  } catch {
    users.value = {}
  }
}
function displayName(u) {
  return u?.userName || u?.email || 'مستخدم'
}
function nameOf(uid) {
  const row = users.value?.[uid] || {}
  return row.userName || row.email || 'مستخدم'
}
function roleName(role = '') {
  const labels = {
    DONOR: 'متبرع',
    HOSPITAL: 'مستشفى',
    ADMIN: 'مدير',
    SUPERADMIN: 'مدير عام'
  }
  return labels[String(role).toUpperCase()] || role
}
const DEFAULT_AVATAR = '/userdefult.png'
function normalizeAvatarUrl(value) {
  if (!value || typeof value !== 'string') return ''
  const cleaned = value.trim()
  if (!cleaned) return ''
  if (/^(https?:|\/|data:)/i.test(cleaned)) return cleaned
  return ''
}
function avatarOf(uid) {
  const row = users.value?.[uid] || {}
  const candidates = [
    row.avatarUrl,
    row.photoURL,
    row.avatar,
    row.image,
    row.profileImage,
    row.picture,
    row.photo,
    row.avatarPath,
    row.profilePhoto
  ]
  const url = candidates.map(normalizeAvatarUrl).find(Boolean) || DEFAULT_AVATAR
  return url
}
function onAvatarError(event) {
  const el = event?.target
  if (!el || el.src.endsWith(DEFAULT_AVATAR)) return
  el.src = DEFAULT_AVATAR
}

const statusMap = reactive({})
const unsubsPresence = new Map()
function beginPresence(uid) {
  const sRef = r(db, `status/${uid}`)
  const cRef = r(db, '.info/connected')
  const now = () => Date.now()
  const cb = onValue(cRef, async (snap) => {
    if (snap.val() !== true) return
    await onDisconnect(sRef).set({ state: 'offline', last_changed: now() })
    await set(sRef, { state: 'online', last_changed: now() })
  })
  unsubsPresence.set('__me__', () => off(cRef, 'value', cb))
}
function watchPresence(uid) {
  if (!uid || unsubsPresence.has(uid)) return
  const pRef = r(db, `status/${uid}`)
  const cb = onValue(pRef, (s) => {
    statusMap[uid] = s.val() || { state: 'offline', last_changed: 0 }
  })
  unsubsPresence.set(uid, () => off(pRef, 'value', cb))
}
function stopPresenceAll() {
  for (const [, fn] of unsubsPresence) try { fn() } catch {}
  unsubsPresence.clear()
}
function isOnline(uid) {
  return (statusMap[uid]?.state || '').toLowerCase() === 'online'
}
function lastSeenText(uid) {
  const t = statusMap[uid]?.last_changed || 0
  if (!t) return 'منذ فترة'
  const diff = Date.now() - t
  const s = Math.floor(diff / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  const d = Math.floor(h / 24)
  if (s < 60) return 'الآن'
  if (m < 60) return `منذ ${m} دقيقة`
  if (h < 24) return `منذ ${h} ساعة`
  if (d === 1) return 'أمس'
  return new Date(t).toLocaleDateString('ar', { year: 'numeric', month: 'short', day: 'numeric' })
}

/* ===== Typing ===== */
const typingMap = ref({})
let unTyping = null
const otherUid = ref('')
const isTyping = computed(() => {
  const t = typingMap.value?.[otherUid.value]
  return t && Date.now() - t < 3500
})
function watchTyping(convId) {
  stopTypingWatch()
  const tr = r(db, `typing/${convId}`)
  const cb = onValue(tr, (s) => (typingMap.value = s.val() || {}))
  unTyping = () => off(tr, 'value', cb)
}
function stopTypingWatch() {
  try { unTyping?.() } catch {}
  unTyping = null
  typingMap.value = {}
}
function sendTypingPing() {
  if (!activeId.value || !me.value) return
  set(r(db, `typing/${activeId.value}/${me.value}`), Date.now()).catch(() => {})
}

/* ===== Blocking ===== */
const iBlocked = ref(false),
  blockedMe = ref(false)
let unBlockA = null,
  unBlockB = null
function watchBlocks() {
  unBlockA?.()
  unBlockB?.()
  if (!otherUid.value || !me.value) return
  const a = r(db, `blocks/${me.value}/${otherUid.value}`),
    b = r(db, `blocks/${otherUid.value}/${me.value}`)
  const cbA = onValue(a, (s) => (iBlocked.value = !!s.val())),
    cbB = onValue(b, (s) => (blockedMe.value = !!s.val()))
  unBlockA = () => off(a, 'value', cbA)
  unBlockB = () => off(b, 'value', cbB)
}
function blockPeer() {
  if (!otherUid.value) return
  set(r(db, `blocks/${me.value}/${otherUid.value}`), true)
}
function unblockPeer() {
  if (!otherUid.value) return
  set(r(db, `blocks/${me.value}/${otherUid.value}`), null)
}
const canSend = computed(() => !iBlocked.value && !blockedMe.value)

/* ===== Conversations ===== */
const conversations = ref([])
const activeId = ref('')
let unConv = null
function stopConvWatch() {
  try { unConv?.() } catch {}
  unConv = null
}
async function subscribeConversations(uid) {
  stopConvWatch()
  const base = r(db, `userConversations/${uid}`)
  const cb = onValue(base, (s) => {
    const v = s.val() || {}
    const list = Object.keys(v)
      .map((id) => ({ id, pinned: false, ...v[id] }))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    conversations.value = list
    list.forEach((c) => watchPresence(c.otherUid))
    if (!activeId.value && list.length) openConversation(list[0].id)
  })
  unConv = () => off(base, 'value', cb)
}

function setFilter(val) {
  filter.value = val
}
const filter = ref('ALL')
const filterLabel = computed(() => ({ ALL: 'الكل', HOSPITAL: 'المستشفيات', DONOR: 'المتبرعين', UNREAD: 'غير المقروءة', PINNED: 'المثبتة' }[filter.value] || 'الكل'))
const query = ref('')
const qLower = computed(() => (query.value || '').toLowerCase())
const usersArray = computed(() => Object.keys(users.value || {}).map((uid) => ({ uid, ...users.value[uid] })))
function pillClass(x) {
  return ['bp-pill', filter.value === x ? 'is-on' : ''].join(' ')
}
function tabClass(x) {
  return ['bp-tab', newRole.value === x ? 'is-on' : ''].join(' ')
}

const firstSuggestion = computed(() => {
  const meUid = String(me.value || '')
  if (!qLower.value) return null
  return (
    usersArray.value
      .filter((u) => String(u.uid) !== meUid)
      .find((u) => (u.userName || '').toLowerCase().includes(qLower.value) || (u.email || '').toLowerCase().includes(qLower.value)) || null
  )
})
function startFromSuggestion() {
  if (firstSuggestion.value) beginChat(firstSuggestion.value.uid)
}

const visibleConversations = computed(() => {
  let list = conversations.value || []
  if (filter.value === 'HOSPITAL' || filter.value === 'DONOR') {
    const want = filter.value
    list = list.filter((c) => (users.value?.[c.otherUid]?.role || '').toUpperCase() === want)
  } else if (filter.value === 'UNREAD') {
    list = list.filter((c) => (c.unreadCount || 0) > 0)
  } else if (filter.value === 'PINNED') {
    list = list.filter((c) => c.pinned)
  }
  if (qLower.value) {
    list = list.filter((c) => (nameOf(c.otherUid) || '').toLowerCase().includes(qLower.value))
  }
  return list
})

/* ===== Open conversation ===== */
const otherIdFromConv = (id) => {
  const [a, b] = String(id).split('__')
  return a === me.value ? b : a
}
async function openConversation(id) {
  if (!id) return
  activeId.value = id
  otherUid.value = otherIdFromConv(id)
  watchPresence(otherUid.value)
  await subscribeMessages(id)
  await markThreadRead(id)
  watchTyping(id)
  watchBlocks()
  if (isNarrow.value) pane.value = 'chat'
  await nextTick()
  scrollToEnd()
}
function convIdFor(a, b) {
  return [String(a), String(b)].sort().join('__')
}
async function ensureConvHeader(id, other) {
  try {
    const refU = r(db, `userConversations/${me.value}/${id}`)
    const s = await get(refU)
    if (s.exists()) return
    await upsertConversation(id, other, null)
  } catch {}
}
async function openByUid(uid) {
  const id = convIdFor(me.value, uid)
  await ensureConvHeader(id, uid)
  await openConversation(id)
}

/* ===== Messages ===== */
const messages = ref([])
let unMsgAdd = null,
  unMsgCh = null
function stopMsgWatch() {
  try { unMsgAdd?.(); unMsgCh?.() } catch {}
  unMsgAdd = unMsgCh = null
  messages.value = []
  seenKeys.clear()
}
const seenKeys = new Set()

function mapMessage(m) {
  return { ...m, type: m.type || (m.media ? 'file' : 'text'), sentAt: m.sentAt || m.createdAt || 0 }
}
function enrich(m) {
  const rb = m.readBy || {}
  const dbm = m.deliveredBy || {}
  return { ...m, _read: !!rb[otherUid.value], _delivered: !!(dbm[otherUid.value] || rb[otherUid.value]) }
}

async function subscribeMessages(id) {
  stopMsgWatch()
  const base = r(db, `conversationMessages/${id}`)
  const initial = await get(base)
  const v = initial.val() || {}
  const list = Object.keys(v)
    .map((k) => mapMessage({ key: k, ...v[k] }))
    .sort((a, b) => (a.sentAt || 0) - (b.sentAt || 0))
  list.forEach((m) => seenKeys.add(m.key))
  messages.value = list.map(enrich).filter(hideForMe)
  await markIncomingDelivered(id)
  await markIncomingRead(id)

  const cbAdd = (snap) => {
    const m = enrich(mapMessage({ key: snap.key, ...snap.val() }))
    if (seenKeys.has(m.key)) return
    seenKeys.add(m.key)
    messages.value = [...messages.value, m].filter(hideForMe)
    if (m.senderUid !== me.value) ring()
    markIncomingDelivered(id)
    markIncomingRead(id)
    nextTick(() => scrollToEnd())
  }
  const cbCh = (snap) => {
    const m = enrich(mapMessage({ key: snap.key, ...snap.val() }))
    const ix = messages.value.findIndex((x) => x.key === m.key)
    if (ix >= 0) {
      const copy = messages.value.slice()
      copy[ix] = m
      messages.value = copy.filter(hideForMe)
    }
  }

  onChildAdded(base, cbAdd)
  onChildChanged(base, cbCh)
  unMsgAdd = () => off(base, 'child_added', cbAdd)
  unMsgCh = () => off(base, 'child_changed', cbCh)
}
function hideForMe(m) {
  const df = m.deletedFor || {}
  return df[me.value] !== true
}
function isDelivered(m) {
  return !!m._delivered || isRead(m)
}
function isRead(m) {
  return !!m._read
}

async function markIncomingDelivered(id) {
  const ops = []
  for (const m of messages.value) {
    if (m.receiverUid === me.value && !(m.deliveredBy || {})[me.value]) {
      ops.push(set(r(db, `conversationMessages/${id}/${m.key}/deliveredBy/${me.value}`), true))
    }
  }
  if (ops.length) await Promise.allSettled(ops)
}
async function markIncomingRead(id) {
  const ops = []
  for (const m of messages.value) {
    if (m.receiverUid === me.value && !(m.readBy || {})[me.value]) {
      ops.push(set(r(db, `conversationMessages/${id}/${m.key}/readBy/${me.value}`), true))
    }
  }
  if (ops.length) await Promise.allSettled(ops)
}
async function markThreadRead(id) {
  try {
    await update(r(db, `userConversations/${me.value}/${id}`), { unreadCount: 0 })
  } catch {}
}

const groups = computed(() => {
  const arr = messages.value || []
  const out = []
  let bucket = null
  for (const m of arr) {
    const label = dayLabel(m.sentAt)
    if (!bucket || bucket.label !== label) {
      bucket = { key: label + String(m.sentAt), label, items: [] }
      out.push(bucket)
    }
    bucket.items.push(m)
  }
  return out
})
function dayLabel(ts) {
  if (!ts) return ''
  const d = new Date(ts),
    t = new Date()
  t.setHours(0, 0, 0, 0)
  const x = new Date(ts)
  x.setHours(0, 0, 0, 0)
  const diff = Math.round((t - x) / (24 * 3600 * 1000))
  if (diff === 0) return 'اليوم'
  if (diff === 1) return 'أمس'
  return d.toLocaleDateString('ar', { weekday: 'long', month: 'short', day: 'numeric' })
}
const lastSeenAt = computed(() => {
  const mine = messages.value.filter((m) => m.senderUid === me.value && (m.readBy || {})[otherUid.value])
  if (!mine.length) return 0
  return Math.max(...mine.map((m) => m.sentAt || 0))
})

/* ===== Send & edit ===== */
const draft = ref(''),
  sending = ref(false),
  replyRef = ref(null)
function lastPreview(lm) {
  if (!lm) return '(لا يوجد نص)'
  if (lm.type === 'image') return '📷 صورة'
  if (lm.type === 'file') return `📎 ${lm.content || lm.name || 'مرفق'}`
  if (lm.type === 'audio') return `🎤 صوت${lm.durationSec ? ` · ${clock(lm.durationSec)}` : ''}`
  return lm.content || lm.text || '(لا يوجد نص)'
}
function upshotFor(kind, media, text) {
  if (kind === 'image') return { content: '📷 صورة', type: 'image', senderUid: me.value, sentAt: Date.now() }
  if (kind === 'audio') return { content: '🎤 صوت', type: 'audio', senderUid: me.value, sentAt: Date.now(), durationSec: media?.durationSec || 0 }
  return { content: `📎 ${text || media?.name || 'مرفق'}`, type: 'file', senderUid: me.value, sentAt: Date.now() }
}
async function submit() {
  const text = draft.value.trim()
  if (!text || !activeId.value || sending.value || !canSend.value) return
  sending.value = true
  try {
    const msgRef = push(r(db, `conversationMessages/${activeId.value}`))
    const now = Date.now()
    const payload = {
      key: msgRef.key,
      senderUid: me.value,
      receiverUid: otherUid.value,
      type: 'text',
      content: text,
      sentAt: now,
      deliveredBy: { [me.value]: true },
      readBy: { [me.value]: true },
      ...(replyRef.value ? { replyTo: replyRef.value } : {})
    }
    await set(msgRef, payload)
    await upsertConversation(activeId.value, otherUid.value, { content: text, type: 'text', senderUid: me.value, sentAt: now })
    draft.value = ''
    replyRef.value = null
    nextTick(() => scrollToEnd())
  } catch {
  } finally {
    sending.value = false
  }
}

async function sendMedia(kind, media, label) {
  if (!activeId.value || !canSend.value) return
  const msgRef = push(r(db, `conversationMessages/${activeId.value}`))
  const now = Date.now()
  const payload = {
    key: msgRef.key,
    senderUid: me.value,
    receiverUid: otherUid.value,
    type: kind,
    media,
    content: kind === 'image' ? '' : label || media.name || 'مرفق',
    sentAt: now,
    deliveredBy: { [me.value]: true },
    readBy: { [me.value]: true },
    ...(replyRef.value ? { replyTo: replyRef.value } : {})
  }
  await set(msgRef, payload)
  await upsertConversation(activeId.value, otherUid.value, upshotFor(kind, media, label))
  replyRef.value = null
}
async function upsertConversation(convId, peerUid, preview) {
  const convRef = r(db, `conversations/${convId}`)
  const now = Date.now()
  const base = { participants: { [me.value]: true, [peerUid]: true }, updatedAt: now, lastMessage: preview || null }
  const rs = await get(convRef)
  if (rs.exists()) await update(convRef, base)
  else await set(convRef, base)

  const updates = {}
  updates[`userConversations/${me.value}/${convId}`] = { id: convId, otherUid: peerUid, updatedAt: now, unreadCount: 0, lastMessage: preview || null }
  updates[`userConversations/${peerUid}/${convId}`] = {
    id: convId,
    otherUid: me.value,
    updatedAt: now,
    lastMessage: preview || null,
    unreadCount: preview
      ? (rs.exists()
          ? (rs.val()?.lastTo || '') === peerUid
            ? rs.val()?.unreadMap?.[peerUid] || 0
            : 0
          : 0) + 1
      : rs.val()?.unreadMap?.[peerUid] || 0
  }
  updates[`conversations/${convId}/lastTo`] = peerUid
  updates[`conversations/${convId}/unreadMap/${peerUid}`] = preview ? (rs.val()?.unreadMap?.[peerUid] || 0) + 1 : rs.val()?.unreadMap?.[peerUid] || 0
  await update(r(db), updates).catch(() => {})
}

/* ===== Reactions & per-message menu ===== */
function reactionsOf(m) {
  const rx = m.reactions || {}
  const out = []
  for (const emoji of Object.keys(rx)) {
    const users = rx[emoji] || {}
    const count = Object.keys(users).length
    if (count > 0) out.push({ emoji, count })
  }
  return out
}
async function react(m, e) {
  try {
    await set(r(db, `conversationMessages/${activeId.value}/${m.key}/reactions/${e}/${me.value}`), true)
    msgMenuKey.value = ''
  } catch {}
}
function startReply(m) {
  const text =
    m.content ||
    m.text ||
    (m.type === 'image' ? '📷 صورة' : m.type === 'file' ? m.media?.name || 'مرفق' : m.type === 'audio' ? '🎤 رسالة صوتية' : '')
  replyRef.value = { senderUid: m.senderUid, excerpt: text }
  msgMenuKey.value = ''
}
async function deleteForAll(m) {
  try { await set(r(db, `conversationMessages/${activeId.value}/${m.key}/deletedForAll`), true) } catch {}
  msgMenuKey.value = ''
}
async function deleteForMe(m) {
  try { await set(r(db, `conversationMessages/${activeId.value}/${m.key}/deletedFor/${me.value}`), true) } catch {}
  msgMenuKey.value = ''
}
function tickTitle(m) {
  return isRead(m) ? 'مقروءة' : isDelivered(m) ? 'تم التسليم' : 'مرسلة'
}

const editingKey = ref(''),
  editDraft = ref('')
function startEdit(m) {
  editingKey.value = m.key
  editDraft.value = m.content || m.text || ''
  msgMenuKey.value = ''
}
function cancelEdit() {
  editingKey.value = ''
  editDraft.value = ''
}
async function applyEdit(m) {
  const content = (editDraft.value || '').trim()
  if (!content) return
  try {
    await update(r(db, `conversationMessages/${activeId.value}/${m.key}`), { content, editedAt: Date.now() })
    cancelEdit()
  } catch {}
}

/* ===== Uploads ===== */
const fileEl = ref(null)
function triggerFiles() {
  fileEl.value?.click()
}
async function onFiles(e) {
  const files = [...(e.target.files || [])]
  e.target.value = ''
  for (const f of files) {
    try { await handleUpload(f) } catch (err) { console.error(err) }
  }
}
function isImage(file) {
  return file.type?.startsWith?.('image/')
}
const UPLOAD_MODE = (import.meta.env.VITE_UPLOAD_MODE || 'INLINE').toUpperCase()
const INLINE_MAX_KB = Number(import.meta.env.VITE_INLINE_MAX_KB || 300)
const FILEIO_EXPIRES = import.meta.env.VITE_FILEIO_EXPIRES || '1w'
function safeName(n) {
  return (n || 'file').replace(/[^\w.\-]+/g, '_')
}
function yyyymm() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

async function supaUpload(bucket, path, blob, ctype) {
  if (!supabase) throw new Error('Supabase غير مهيأ.')
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: ctype || blob.type || 'application/octet-stream', upsert: false })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}
async function uploadInlineImage(file) {
  const bmp = await file.arrayBuffer()
  const base64 = btoa(String.fromCharCode(...new Uint8Array(bmp)))
  const dataUrl = `data:${file.type};base64,${base64}`
  const kb = Math.ceil((dataUrl.length * 3) / 4 / 1024)
  if (kb > INLINE_MAX_KB) throw new Error(`الصورة كبيرة جدًا للإرسال المباشر (${kb}KB > ${INLINE_MAX_KB}KB)`)
  return { url: '', dataUrl, size: file.size, name: file.name, mime: file.type }
}
async function uploadFileIO(blob, name) {
  const form = new FormData()
  form.append('file', blob, name)
  form.append('expires', FILEIO_EXPIRES)
  const res = await fetch('https://file.io/', { method: 'POST', body: form })
  const json = await res.json()
  if (!json?.success) throw new Error('تعذر رفع الملف عبر file.io')
  return { url: json.link, dataUrl: '', size: blob.size, name, mime: blob.type || 'application/octet-stream' }
}
async function handleUpload(file) {
  let media
  try {
    if (supabase) {
      const path = `uploads/${yyyymm()}/${Date.now()}-${safeName(file.name)}`
      const url = await supaUpload(BUCKET_ATTACH, path, file, file.type || 'application/octet-stream')
      media = { url, dataUrl: '', size: file.size, name: file.name, mime: file.type }
    } else if (UPLOAD_MODE === 'INLINE' && isImage(file)) {
      media = await uploadInlineImage(file)
    } else {
      media = await uploadFileIO(file, file.name || `file-${Date.now()}`)
    }
  } catch {
    if (UPLOAD_MODE === 'INLINE' && isImage(file)) {
      try { media = await uploadInlineImage(file) } catch { media = await uploadFileIO(file, file.name || `file-${Date.now()}`) }
    } else {
      media = await uploadFileIO(file, file.name || `file-${Date.now()}`)
    }
  }
  await sendMedia(isImage(file) ? 'image' : 'file', media, media.name || file.name)
}

/* ===== Voice recorder ===== */
const rec = reactive({ active: false, lock: false, seconds: 0, timer: null, mr: null, chunks: [], blob: null })
function clock(s) {
  s = Math.max(0, Math.floor(s || 0))
  const m = Math.floor(s / 60),
    ss = String(s % 60).padStart(2, '0')
  return `${m}:${ss}`
}
async function toggleRecord() {
  if (rec.active) await stopRecord()
  else await startRecord()
}
async function startRecord() {
  if (!canSend.value || rec.active || rec.lock) return
  try {
    rec.lock = true
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : undefined
    const mr = new MediaRecorder(stream, { mimeType: mime })
    rec.mr = mr
    rec.chunks = []
    rec.blob = null
    rec.seconds = 0
    mr.ondataavailable = (e) => { if (e.data && e.data.size) rec.chunks.push(e.data) }
    mr.onstop = () => { try { stream.getTracks().forEach((t) => t.stop()) } catch {} }
    mr.start()
    rec.active = true
    rec.timer = setInterval(() => { rec.seconds += 1 }, 1000)
  } catch (e) {
    console.error(e)
  } finally {
    rec.lock = false
  }
}
async function stopRecord() {
  if (!rec.active || rec.lock) return
  rec.lock = true
  try {
    rec.mr?.stop?.()
    clearInterval(rec.timer)
    rec.timer = null
    rec.active = false
    await new Promise((r) => setTimeout(r, 60))
    rec.blob = new Blob(rec.chunks, { type: 'audio/webm' })
  } catch (e) {
    console.error(e)
  } finally {
    rec.lock = false
  }
}
function cancelVoice() {
  try { rec.mr?.stop?.() } catch {}
  clearInterval(rec.timer)
  rec.timer = null
  rec.active = false
  rec.chunks = []
  rec.blob = null
  rec.seconds = 0
}
async function sendVoice() {
  if (!rec.blob || !canSend.value) return
  try {
    let media
    if (supabase) {
      try {
        const path = `uploads/${yyyymm()}/${Date.now()}-voice.webm`
        const url = await supaUpload(BUCKET_VOICE, path, rec.blob, 'audio/webm')
        media = { url, dataUrl: '', size: rec.blob.size, name: `voice-${Date.now()}.webm`, mime: 'audio/webm', durationSec: rec.seconds }
      } catch {
        const f = await uploadFileIO(rec.blob, `voice-${Date.now()}.webm`)
        media = { ...f, durationSec: rec.seconds }
      }
    } else {
      const f = await uploadFileIO(rec.blob, `voice-${Date.now()}.webm`)
      media = { ...f, durationSec: rec.seconds }
    }
    await sendMedia('audio', media, media.name)
    cancelVoice()
  } catch (e) {
    console.error(e)
  }
}

/* ===== New chat sheet ===== */
const sheetOpen = ref(false)
const newQuery = ref('')
const newRole = ref('ALL')
function openNewChat() {
  sheetOpen.value = true
  newQuery.value = ''
  newRole.value = 'ALL'
}
const newResults = computed(() => {
  const meUid = String(me.value || '')
  const q = (newQuery.value || '').toLowerCase(),
    role = (newRole.value || 'ALL').toUpperCase()
  return usersArray.value
    .filter((u) => String(u.uid) !== meUid)
    .filter((u) => (role === 'ALL' ? true : String(u.role || '').toUpperCase() === role))
    .filter((u) => !q || (u.userName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q))
    .slice(0, 80)
})
async function beginChat(uid) {
  if (!uid || !me.value) return
  const id = convIdFor(me.value, uid)
  await upsertConversation(id, uid, null)
  sheetOpen.value = false
  await openConversation(id)
}

/* ===== Header helpers ===== */
const menuOpen = ref(false)
const isPinned = computed(() => conversations.value.find((c) => c.id === activeId.value)?.pinned || false)
function togglePin() {
  const ix = conversations.value.findIndex((c) => c.id === activeId.value)
  if (ix < 0) return
  const curr = conversations.value[ix]
  conversations.value.splice(ix, 1, { ...curr, pinned: !curr.pinned })
}
function archiveChat() { menuOpen.value = false /* hook up a flag if you add archive in DB */ }
function clearForMe() { menuOpen.value = false /* hook up per-user purge if you add it in DB */ }

/* ===== UI utils ===== */
function autoGrow(e) {
  const ta = e?.target
  if (!ta) return
  ta.style.height = 'auto'
  ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'
}
const scroller = ref(null)
function scrollToEnd() {
  const el = scroller.value
  if (!el) return
  requestAnimationFrame(() => {
    el.scrollTop = el.scrollHeight + 999
  })
}
function onMediaLoad() {
  nextTick(() => scrollToEnd())
}
function bubbleClass(m) {
  return [
    m.type === 'image' || m.type === 'audio' || m.type === 'file' ? 'has-media' : '',
    m.senderUid === me.value ? 'is-me-bubble' : 'is-you-bubble',
    m.deletedForAll ? 'is-deleted' : ''
  ].join(' ')
}
function copyMsg(m) {
  const t = m.content || m.text || ''
  if (!t) return
  navigator.clipboard.writeText(t).catch(() => {})
}

function timeOnly(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })
}
function formatShort(ts) {
  if (!ts) return ''
  const d = new Date(ts),
    now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  return sameDay ? d.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('ar', { month: 'short', day: 'numeric' })
}
function formatFull(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleString('ar')
}
function renderSafe(text) {
  const linked = linkifyHtml(String(text || ''), {
    defaultProtocol: 'https',
    target: { url: '_blank' },
    rel: 'nofollow noopener noreferrer'
  }).replace(/\n/g, '<br>')
  return DOMPurify.sanitize(linked, { ALLOWED_TAGS: ['a', 'br'], ALLOWED_ATTR: ['href', 'rel', 'target'] })
}
function prettySize(bytes) {
  if (bytes === 0) return '0 B'
  if (!bytes && bytes !== 0) return ''
  const u = ['B', 'KB', 'MB', 'GB']
  let i = 0,
    n = bytes
  while (n >= 1024 && i < u.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${u[i]}`
}

/* ===== Sounds ===== */
let ding = { armed: false, ping() { try { new Audio('/ping.mp3').play() } catch {} } }
function ring() { ding.ping?.() }

/* ===== Per-message action menu state ===== */
const msgMenuKey = ref('')
function toggleMsgMenu(m) {
  msgMenuKey.value = msgMenuKey.value === m.key ? '' : m.key
}
function onGlobalClick(ev) {
  const el = ev.target
  if (!(el.closest && (el.closest('.bp-msg-menu') || el.closest('.bp-msg-more')))) msgMenuKey.value = ''
  if (!(el.closest && (el.closest('.bp-menu') || el.closest('.bp-icon-btn')))) menuOpen.value = false
}
function onGlobalKey(ev) {
  if (ev.key === 'Escape') {
    msgMenuKey.value = ''
    menuOpen.value = false
    showEmoji.value = false
  }
}
const showEmoji = ref(false)
function toggleEmoji() { showEmoji.value = !showEmoji.value }
function pickEmoji(e) { draft.value += e; showEmoji.value = false; nextTick(() => scrollToEnd()) }
function appendQuick(s) { draft.value = (draft.value ? draft.value + ' ' : '') + s }

watch(activeId, () => { if (isNarrow.value && activeId.value) pane.value = 'chat' })
</script>

<style scoped src="@/chat.css"></style>

<!-- Layout guard: parent dashboard owns the viewport height -->
<style scoped>
.bp-root {
  height: 100%;
  min-height: 0;
  max-height: 100%;
}

.bp-sidebar {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.bp-list {
  flex: 1 1 auto;
  overflow: auto;
}

.bp-chat {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.bp-thread {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding-bottom: 12px;
  overscroll-behavior: contain;
}

.bp-composer {
  flex: 0 0 auto;
  position: relative;
  bottom: auto;
  z-index: 5;
}
.bp-content{
  padding-inline-start: 34px !important;
  padding-inline-end: 0 !important;
}

/* A bit more space on media bubbles (optional) */
.bp-bubble.has-media .bp-content{
  padding-inline-start: 42px !important;
  padding-inline-end: 0 !important;
}
</style>
