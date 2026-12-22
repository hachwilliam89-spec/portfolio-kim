// Le pinceau dépose plus d'encre à gauche. Quelques soies sèches
// filent en bout de geste, en dehors de la zone réservée au libellé.
export default function BrushFill() {
    return (
        <svg viewBox="0 0 200 48" preserveAspectRatio="none" focusable="false" aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full" fill="currentColor">
            <path opacity=".52" d="M5 5Q38 2 82 4L159 1L196 4L187 43L150 46L61 44L4 46Z" />
            <path d="M6 4L23 3L35 4L122 3L116 2L179 2L191 4L199 4L186 6L195 7L192 10L197 11L193 17L195 19L192 23L195 25L192 31L196 32L192 37L197 39L183 40L194 43L141 44L152 45L93 44L41 45L10 44L3 41L6 40L2 36L5 33L3 29L5 21L2 19L5 17L3 12L5 9L2 7Z" />
            <path opacity=".75" d="M17 2L73 1L44 3ZM88 3L143 0L148 1ZM149 46L192 44L180 46ZM14 46L71 45L30 47ZM197 17L198 11L199 14ZM1 17L2 28L0 22Z" />
            <path fill="#fff1d2" opacity=".34" d="M3 9L48 7L17 9ZM9 41L94 43L36 43ZM106 4L179 3L150 4ZM155 39L197 37L190 39ZM185 13L197 12L194 14Z" />
        </svg>
    );
}
