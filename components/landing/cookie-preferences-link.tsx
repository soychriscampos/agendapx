'use client'

export default function CookiePreferencesLink() {
  return <a
    href="#cookie-preferences"
    onClick={(event) => {
      event.preventDefault()
      window.dispatchEvent(new Event('hellopx:open-cookie-preferences'))
    }}
  >Cookies</a>
}
