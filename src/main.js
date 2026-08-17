// src/main.js
import { createApp, nextTick } from 'vue'
import App from './App.vue'
import router from './router'

import Toast, { POSITION } from 'vue-toastification'
import 'vue-toastification/dist/index.css'
import { attachRouter, patchFetch } from '@/lib/spinner'
import { useLanguage } from '@/composables/useLanguage'
import { auth } from '@/lib/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { supabase } from '@/lib/supabaseClient'

const app = createApp(App)
useLanguage()

// ----- Plugins -----
app.use(router)
app.use(Toast, {
  position: POSITION.TOP_RIGHT,
  timeout: 5000,
  closeOnClick: true,
  pauseOnFocusLoss: true,
  pauseOnHover: true,
  draggable: true,
  draggablePercent: 0.6,
  showCloseButtonOnHover: false,
  hideProgressBar: false,
  closeButton: 'button',
  icon: true,
  rtl: true
})

// ----- Back-to-top visibility per-route -----
function applyBackToTopVisibility(to) {
  const hide = to.matched.some(r => r.meta && r.meta.hideBackToTop)
  document.body.classList.toggle('no-back-to-top', hide)
}
router.afterEach((to) => applyBackToTopVisibility(to))

// ----- Spinner fetch patch & router attach -----
attachRouter(router)
patchFetch({
  ignore: [
    /\.(png|jpe?g|gif|svg|webp|avif)(\?.*)?$/i,
    /\.(css|js)(\?.*)?$/i,
    /fonts\.(googleapis|gstatic)\.com/i,
    /\/assets\/lib\//i
  ]
})

// ----- Keep Supabase logged out when Firebase logs out (nice-to-have) -----
onAuthStateChanged(auth, (u) => {
  if (!u) {
    // If user signs out from Firebase, also clear Supabase session
    supabase.auth.signOut().catch(() => {})
  }
})

// ----- Bootstrap after router is ready -----
async function bootstrap() {
  await router.isReady()

  // Apply initial back-to-top state for the first route
  applyBackToTopVisibility(router.currentRoute.value)

  app.mount('#app')

  // Hide initial boot spinner
  const boot = document.getElementById('spinner')
  if (boot) setTimeout(() => boot.classList.remove('show'), 300)

  await nextTick()

  // ----- UI helpers (jQuery if present; safe-guards included) -----
  if (window.jQuery) {
    (function ($) {
      'use strict'

      // WOW animations (if loaded)
      if (window.WOW) new window.WOW().init()

      // Back to top (jQuery version)
      $(window).on('scroll', function () {
        if (document.body.classList.contains('no-back-to-top')) {
          $('.back-to-top').hide()
          return
        }
        if ($(this).scrollTop() > 300) {
          $('.back-to-top').fadeIn('slow')
        } else {
          $('.back-to-top').fadeOut('slow')
        }
      })
      $('.back-to-top').on('click', function (e) {
        e.preventDefault()
        window.scrollTo({ top: 0, behavior: 'smooth' })
      })

      // Owl carousel (if loaded)
      if ($.fn.owlCarousel) {
        $('.testimonial-carousel').owlCarousel({
          autoplay: true,
          smartSpeed: 1500,
          center: true,
          dots: true,
          loop: true,
          margin: 50,
          responsiveClass: true,
          responsive: {
            0:    { items: 1 },
            576:  { items: 1 },
            768:  { items: 2 },
            992:  { items: 2 },
            1200: { items: 3 }
          }
        })
      }

      // Video modal
      let videoSrc = ''
      $('.btn-play').on('click', function () {
        videoSrc = $(this).data('src') || ''
      })
      $('#videoModal').on('shown.bs.modal', () => {
        if (videoSrc) {
          $('#video').attr('src', `${videoSrc}?autoplay=1&modestbranding=1&showinfo=0`)
        }
      })
      $('#videoModal').on('hide.bs.modal', () => {
        $('#video').attr('src', videoSrc || '')
      })
    })(window.jQuery)
  } else {
    // Vanilla fallback for back-to-top if jQuery isn't present
    const btn = document.querySelector('.back-to-top')
    if (btn) {
      const onScroll = () => {
        if (document.body.classList.contains('no-back-to-top')) {
          btn.style.display = 'none'
          return
        }
        if (window.scrollY > 300) btn.style.display = 'block'
        else btn.style.display = 'none'
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      btn.addEventListener('click', (e) => {
        e.preventDefault()
        window.scrollTo({ top: 0, behavior: 'smooth' })
      })
      onScroll()
    }
  }
}

bootstrap()
