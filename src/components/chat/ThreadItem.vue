<template>
  <button
    class="list-group-item list-group-item-action chat-thread hover-lift ring-focus w-100 text-start"
    :class="{ active }"
    type="button"
    @click="$emit('select', thread.id)"
    :aria-current="active ? 'true' : undefined"
  >
    <div class="d-flex align-items-center w-100">
      <!-- Avatar + presence -->
      <div class="avatar-wrap me-2 position-relative">
        <img :src="avatarUrl" class="avatar" alt="avatar" />
        <span class="presence-dot" :class="{ online }" aria-hidden="true"></span>
      </div>

      <!-- Texts -->
      <div class="flex-grow-1 min-w-0">
        <div class="d-flex align-items-center justify-content-between">
          <strong class="text-truncate">{{ displayName }}</strong>
          <small class="text-muted ms-2">{{ timeLabel }}</small>
        </div>

        <div class="small text-dim text-truncate">
          <template v-if="typing">
            <span class="typing-dots" aria-live="polite">يكتب الآن...</span>
          </template>
          <template v-else>
            <span v-if="isMine" class="me-1">أنت:</span>
            {{ preview }}
          </template>
        </div>
      </div>

      <!-- Unread -->
      <span
        v-if="unreadCount > 0"
        class="badge bg-brand-subtle text-brand ms-2"
        :aria-label="`${unreadCount} رسالة غير مقروءة`"
      >
        {{ unreadCount }}
      </span>
    </div>
  </button>
</template>

<script setup>
import { computed } from "vue";

/**
 * Props
 * -----
 * thread: {
 *   id, otherUid, updatedAt, unreadCount,
 *   lastMessage: { senderUid, type, content, text }
 * }
 * usersMap: { [uid]: { userName, email, avatarUrl, photoURL, role? } }
 * myUid: string
 * online: boolean        // presence for other user
 * typing: boolean        // typing indicator for other user
 * active: boolean        // selected row state
 */
const props = defineProps({
  thread: { type: Object, required: true },
  usersMap: { type: Object, default: () => ({}) },
  myUid: { type: String, required: true },
  online: { type: Boolean, default: false },
  typing: { type: Boolean, default: false },
  active: { type: Boolean, default: false },
  // Optional overrides if you already computed name/avatar upstream
  name: { type: String, default: "" },
  avatar: { type: String, default: "" },
  // Optional: override unread count (e.g., live)
  unread: { type: Number, default: null },
});

const DEFAULT_AVATAR = "/userdefult.png";

const otherUid = computed(() => String(props.thread?.otherUid || ""));
const userRow  = computed(() => (props.usersMap?.[otherUid.value] || {}));

const displayName = computed(() =>
  props.name ||
  userRow.value.userName ||
  userRow.value.email ||
  "مستخدم"
);

const avatarUrl = computed(() =>
  props.avatar ||
  userRow.value.avatarUrl ||
  userRow.value.photoURL ||
  DEFAULT_AVATAR
);

const timeLabel = computed(() => {
  const ts = props.thread?.updatedAt || 0;
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" });
});

const isMine = computed(
  () => String(props.thread?.lastMessage?.senderUid || "") === String(props.myUid || "")
);

function previewText(lm) {
  if (!lm) return "(لا يوجد نص)";
  const t = lm.type || (lm.media ? "file" : "text");
  if (t === "image") return "📷 صورة";
  if (t === "file")  return `📎 ${lm.content || lm.name || "مرفق"}`;
  return lm.content || lm.text || "(لا يوجد نص)";
}

const preview = computed(() => previewText(props.thread?.lastMessage || null));
const unreadCount = computed(() =>
  props.unread == null ? Number(props.thread?.unreadCount || 0) : Number(props.unread || 0)
);
</script>

<style scoped>
/* Matches your brand-scope system */
.chat-thread {
  padding: .75rem 1rem;
  border-right: 3px solid transparent;
  border-left: 0;
  border-bottom: 1px solid rgba(0,0,0,.07);
  background: transparent;
  color: var(--ld-ink, #211C1B);
  direction: rtl;
  text-align: right !important;
  transition: background .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.chat-thread:hover { background: rgba(0,0,0,.04); }
.chat-thread.active {
  background: linear-gradient(270deg, rgba(var(--ld-brand-rgb,161,13,0), .08) 0%, rgba(var(--ld-brand-rgb,161,13,0), .12) 100%);
  border-right-color: var(--ld-brand, #A10D00);
  box-shadow: inset 0 0 0 1px rgba(var(--ld-brand-rgb,161,13,0), .14);
}
.chat-thread .badge { min-width: 24px; }

/* Avatar + presence (same sizes as your chat page) */
.avatar { width:40px; height:40px; border-radius:50%; object-fit:cover;
  border:2px solid var(--ld-panel-strong, #E7DAD6); box-shadow: 0 0 0 1px rgba(0,0,0,.08);
}
.avatar-wrap { position: relative; }
.presence-dot {
  position:absolute; left:-1px; bottom:-1px;
  width:10px; height:10px; border-radius:50%;
  background:#9b9b9b; border:2px solid var(--ld-panel-strong, #E7DAD6);
}
.presence-dot.online { background:#22c55e; }

/* Subtle typing animation */
.typing-dots {
  position: relative;
  padding-left: 14px;
}
.typing-dots:after {
  content:"•••";
  letter-spacing: 2px;
  position:absolute; left:0; top:-1px;
  animation: ld-typing 1.2s infinite ease-in-out;
  color: var(--ld-dim, rgba(33,28,27,.65));
}
@keyframes ld-typing {
  0%   { opacity: .2 }
  20%  { opacity: 1 }
  40%  { opacity: .2 }
  60%  { opacity: 1 }
  80%  { opacity: .2 }
  100% { opacity: .2 }
}

/* Focus ring util (works with your brand) */
.ring-focus:focus{
  outline: 2px solid var(--ld-ring, rgba(161,13,0,.30));
  outline-offset: 2px;
  box-shadow: 0 0 0 3px var(--ld-ring, rgba(161,13,0,.30));
}
</style>
