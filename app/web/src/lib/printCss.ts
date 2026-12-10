// Print rules for the whole page (the sheet size and margins, what to hide) that belong to one view only. A view's
// <style> stays loaded after leaving it, so rules like "#app { display: none }" or "@page { margin: 0 }" would carry
// over to the next page printed (a blank minutes print after visiting a letter). This adds them as a print-only
// <style> while the view is shown and takes them away when it is left.
import { onBeforeUnmount, onMounted } from 'vue'

export function usePrintCss(css: string) {
  let el: HTMLStyleElement | null = null
  onMounted(() => {
    el = document.createElement('style')
    el.media = 'print'
    el.textContent = css
    document.head.appendChild(el)
  })
  onBeforeUnmount(() => {
    el?.remove()
    el = null
  })
}
